use crate::types::*;
use anyhow::Context;
use dashmap::DashMap;
use futures_util::{SinkExt, StreamExt};
use parking_lot::RwLock;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::Mutex;
use tokio_tungstenite::{connect_async, tungstenite::protocol::Message};
use tracing::{debug, error, info, warn};
use uuid::Uuid;

// ============================================================================
// WebSocket Client State
// ============================================================================

pub struct HermesWsClient {
    state: Arc<RwLock<ConnectionState>>,
    ws_sender: Arc<Mutex<Option<futures_util::stream::SplitSink<
        tokio_tungstenite::WebSocketStream<tokio_tungstenite::MaybeTlsStream<tokio::net::TcpStream>>,
        Message,
    >>>>,
    pending_requests: Arc<DashMap<u64, PendingRequest>>,
    pending_server_requests: Arc<DashMap<String, ServerRequestPending>>,
    event_handlers: Arc<DashMap<String, Vec<Box<dyn Fn(GatewayEvent) + Send + Sync>>>>,
    server_request_handlers: Arc<DashMap<String, Box<dyn Fn(ServerRequest) -> serde_json::Value + Send + Sync>>>,
    session_id: Arc<RwLock<Option<String>>>,
    replay_epoch: Arc<RwLock<u64>>,
    last_event_seq: Arc<RwLock<u64>>,
    ticket: Arc<RwLock<Option<String>>>,
    ws_url: Arc<RwLock<Option<String>>>,
    profile: Arc<RwLock<Option<String>>>,
    request_id_counter: Arc<parking_lot::Mutex<u64>>,
    reconnect_task: Arc<Mutex<Option<tokio::task::JoinHandle<()>>>>,
    heartbeat_task: Arc<Mutex<Option<tokio::task::JoinHandle<()>>>>,
    app_handle: Arc<RwLock<Option<tauri::AppHandle>>>,
    coalesce_buffer: Arc<tokio::sync::Mutex<Vec<GatewayEvent>>>,
    coalesce_flush_task: Arc<Mutex<Option<tokio::task::JoinHandle<()>>>>,
}

impl HermesWsClient {
    pub fn new() -> Self {
        Self {
            state: Arc::new(RwLock::new(ConnectionState::Disconnected)),
            ws_sender: Arc::new(Mutex::new(None)),
            pending_requests: Arc::new(DashMap::new()),
            pending_server_requests: Arc::new(DashMap::new()),
            event_handlers: Arc::new(DashMap::new()),
            server_request_handlers: Arc::new(DashMap::new()),
            session_id: Arc::new(RwLock::new(None)),
            replay_epoch: Arc::new(RwLock::new(0)),
            last_event_seq: Arc::new(RwLock::new(0)),
            ticket: Arc::new(RwLock::new(None)),
            ws_url: Arc::new(RwLock::new(None)),
            profile: Arc::new(RwLock::new(None)),
            request_id_counter: Arc::new(parking_lot::Mutex::new(1)),
            reconnect_task: Arc::new(Mutex::new(None)),
            heartbeat_task: Arc::new(Mutex::new(None)),
            app_handle: Arc::new(RwLock::new(None)),
            coalesce_buffer: Arc::new(tokio::sync::Mutex::new(Vec::new())),
            coalesce_flush_task: Arc::new(Mutex::new(None)),
        }
    }

    pub fn set_app_handle(&self, handle: tauri::AppHandle) {
        *self.app_handle.write() = Some(handle);
    }

    pub fn state(&self) -> ConnectionState {
        *self.state.read()
    }

    pub fn session_id(&self) -> Option<String> {
        self.session_id.read().clone()
    }

    // ========================================================================
    // Connection Management
    // ========================================================================

    pub async fn connect(&self, ws_url: String, ticket: String, profile: Option<String>) -> Result<()> {
        info!("Connecting to Hermes Gateway at {}", ws_url);

        *self.state.write() = ConnectionState::Connecting;
        *self.ws_url.write() = Some(ws_url.clone());
        *self.ticket.write() = Some(ticket.clone());
        *self.profile.write() = profile.clone();

        let url_with_ticket = format!("{}?token={}", ws_url, ticket);
        let (ws_stream, _) = connect_async(&url_with_ticket)
            .await
            .context("Failed to connect to WebSocket")?;

        info!("WebSocket connected, starting handshake");

        *self.state.write() = ConnectionState::Handshaking;

        let (ws_sender, mut ws_receiver) = ws_stream.split();
        *self.ws_sender.lock().await = Some(ws_sender);

        // Start message reader
        let client = self.clone_inner();
        tokio::spawn(async move {
            while let Some(msg) = ws_receiver.next().await {
                match msg {
                    Ok(Message::Text(text)) => {
                        if let Err(e) = client.handle_message(text).await {
                            error!("Error handling message: {}", e);
                        }
                    }
                    Ok(Message::Close(frame)) => {
                        warn!("WebSocket closed: {:?}", frame);
                        client.handle_disconnect().await;
                        break;
                    }
                    Ok(Message::Ping(data)) => {
                        if let Some(sender) = client.ws_sender.lock().await.as_mut() {
                            let _ = sender.send(Message::Pong(data)).await;
                        }
                    }
                    Ok(Message::Pong(_)) => {}
                    Ok(Message::Binary(_)) => {}
                    Ok(Message::Frame(_)) => {}
                    Err(e) => {
                        error!("WebSocket error: {}", e);
                        client.handle_disconnect().await;
                        break;
                    }
                }
            }
        });

        // Wait for gateway.ready event (handshake)
        self.wait_for_ready().await?;

        // Send client.capabilities
        self.send_rpc("client.capabilities", Some(serde_json::json!({
            "server_requests": true
        }))).await?;

        *self.state.write() = ConnectionState::Ready;
        info!("WebSocket handshake complete, connection ready");

        // Start heartbeat
        self.start_heartbeat().await;

        // Start coalesce flush task
        self.start_coalesce_flush().await;

        Ok(())
    }

    async fn wait_for_ready(&self) -> Result<()> {
        let timeout = tokio::time::Duration::from_secs(10);
        let start = Instant::now();

        loop {
            if start.elapsed() > timeout {
                return Err(HermesError::Timeout.into());
            }

            if let Some(epoch) = self.check_ready_received().await {
                *self.replay_epoch.write() = epoch;
                return Ok(());
            }

            tokio::time::sleep(Duration::from_millis(100)).await;
        }
    }

    async fn check_ready_received(&self) -> Option<u64> {
        // This would be set by handle_message when gateway.ready is received
        // For now, we'll use a simple approach with a channel
        None
    }

    async fn handle_disconnect(&self) {
        *self.state.write() = ConnectionState::Disconnected;
        self.stop_heartbeat().await;
        self.stop_coalesce_flush().await;

        // Attempt reconnection if we have session info
        if self.session_id.read().is_some() {
            self.schedule_reconnect().await;
        }
    }

    async fn schedule_reconnect(&self) {
        let client = self.clone_inner();
        let mut reconnect_task = self.reconnect_task.lock().await;

        if reconnect_task.is_some() {
            return; // Already scheduled
        }

        *reconnect_task = Some(tokio::spawn(async move {
            let mut delay = Duration::from_secs(1);
            let max_delay = Duration::from_secs(60);

            loop {
                if client.state() == ConnectionState::Ready {
                    break; // Already reconnected
                }

                *client.state.write() = ConnectionState::Reconnecting;
                info!("Attempting reconnection in {:?}", delay);
                tokio::time::sleep(delay).await;

                if let Err(e) = client.reconnect().await {
                    warn!("Reconnection failed: {}, retrying...", e);
                    delay = std::cmp::min(delay * 2, max_delay);
                } else {
                    info!("Reconnection successful");
                    break;
                }
            }

            *client.reconnect_task.lock().await = None;
        }));
    }

    async fn reconnect(&self) -> Result<()> {
        // Get new ticket
        let ticket = self.get_new_ticket().await?;
        let ws_url = self.ws_url.read().clone().ok_or(HermesError::Connection("No WS URL".into()))?;
        let profile = self.profile.read().clone();

        self.connect(ws_url, ticket, profile).await?;

        // Resume session
        if let Some(session_id) = self.session_id.read().clone() {
            self.resume_session(session_id).await?;
        }

        // Replay events since last known sequence
        let seq = *self.last_event_seq.read();
        if seq > 0 {
            self.replay_events_since(seq).await?;
        }

        // Re-send any pending server requests
        self.resend_pending_server_requests().await?;

        Ok(())
    }

    async fn get_new_ticket(&self) -> Result<String> {
        let profile = self.profile.read().clone();
        let params = SessionTicketParams { profile };
        let result: SessionTicketResult = self.call_rpc("session-ticket", Some(params)).await?;
        Ok(result.ticket)
    }

    // ========================================================================
    // Message Handling
    // ========================================================================

    async fn handle_message(&self, text: String) -> Result<()> {
        debug!("Received: {}", text);

        // Try parsing as notification (event)
        if let Ok(notification) = serde_json::from_str::<JsonRpcNotification>(&text) {
            if notification.method == "event" {
                if let Ok(event) = serde_json::from_value::<GatewayEvent>(notification.params) {
                    self.handle_event(event).await?;
                    return Ok(());
                }
            }
            // Server request
            if notification.method.starts_with("srq-") || 
               notification.method == "clarify.lock" ||
               notification.method == "vault.preview.fill" ||
               notification.method == "browser.connect" {
                self.handle_server_request(notification).await?;
                return Ok(());
            }
        }

        // Try parsing as response
        if let Ok(response) = serde_json::from_str::<JsonRpcResponse>(&text) {
            self.handle_response(response).await?;
            return Ok(());
        }

        warn!("Unrecognized message format: {}", text);
        Ok(())
    }

    async fn handle_event(&self, event: GatewayEvent) -> Result<()> {
        // Update last event sequence for replay
        // Note: In real implementation, events would have sequence numbers
        
        // Handle specific events
        match &event {
            GatewayEvent::GatewayReady(payload) => {
                *self.replay_epoch.write() = payload.replay_epoch;
                info!("Received gateway.ready, replay_epoch: {}", payload.replay_epoch);
            }
            GatewayEvent::SessionCreated(payload) | 
            GatewayEvent::SessionResumed(payload) => {
                if let Some(sid) = &payload.session_id {
                    *self.session_id.write() = Some(sid.clone());
                    info!("Session active: {}", sid);
                }
            }
            GatewayEvent::SessionClosed(_) => {
                *self.session_id.write() = None;
                info!("Session closed");
            }
            GatewayEvent::MessageDelta(payload) => {
                // Coalesce token deltas (33ms buffer)
                self.buffer_coalesce_event(event.clone()).await;
                return Ok(());
            }
            GatewayEvent::ReasoningDelta(_) | GatewayEvent::ThinkingDelta(_) => {
                self.buffer_coalesce_event(event.clone()).await;
                return Ok(());
            }
            _ => {}
        }

        // Emit to frontend
        self.emit_to_frontend(&event).await;

        // Call registered handlers
        let event_type = match &event {
            GatewayEvent::GatewayReady(_) => "gateway.ready",
            GatewayEvent::MessageDelta(_) => "message.delta",
            GatewayEvent::ReasoningDelta(_) => "reasoning.delta",
            GatewayEvent::ThinkingDelta(_) => "thinking.delta",
            GatewayEvent::ToolStarted(_) => "tool.started",
            GatewayEvent::ToolCompleted(_) => "tool.completed",
            GatewayEvent::ToolFailed(_) => "tool.failed",
            GatewayEvent::ApprovalRequest(_) => "approval.request",
            GatewayEvent::RunCompleted(_) => "run.completed",
            GatewayEvent::RunFailed(_) => "run.failed",
            GatewayEvent::RunCancelled(_) => "run.cancelled",
            GatewayEvent::SessionCreated(_) => "session.created",
            GatewayEvent::SessionClosed(_) => "session.closed",
            GatewayEvent::SessionResumed(_) => "session.resumed",
            GatewayEvent::SessionChanged(_) => "session.changed",
            GatewayEvent::DisplayLease(_) => "display.lease",
            GatewayEvent::SessionsChanged => "sessions.changed",
            GatewayEvent::PetState(_) => "pet.state",
            GatewayEvent::SubagentEvent(_) => "subagent.event",
            GatewayEvent::TerminalOutput(_) => "terminal.output",
            GatewayEvent::TerminalClose(_) => "terminal.close",
            GatewayEvent::Unknown(_) => "unknown",
        };

        if let Some(handlers) = self.event_handlers.get(event_type) {
            for handler in handlers.iter() {
                handler(event.clone());
            }
        }

        Ok(())
    }

    async fn buffer_coalesce_event(&self, event: GatewayEvent) {
        let mut buffer = self.coalesce_buffer.lock().await;
        buffer.push(event);
    }

    async fn flush_coalesce_buffer(&self) {
        let mut buffer = self.coalesce_buffer.lock().await;
        if buffer.is_empty() {
            return;
        }

        let events = std::mem::take(&mut *buffer);
        for event in events {
            self.emit_to_frontend(&event).await;
        }
    }

    async fn start_coalesce_flush(&self) {
        let client = self.clone_inner();
        let mut task = self.coalesce_flush_task.lock().await;
        
        *task = Some(tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_millis(33));
            loop {
                interval.tick().await;
                client.flush_coalesce_buffer().await;
            }
        }));
    }

    async fn stop_coalesce_flush(&self) {
        let mut task = self.coalesce_flush_task.lock().await;
        if let Some(t) = task.take() {
            t.abort();
        }
    }

    async fn handle_server_request(&self, notification: JsonRpcNotification) -> Result<()> {
        let request_id = notification.params.get("request_id")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .to_string();

        let server_request = match notification.method.as_str() {
            "clarify.lock" => ServerRequest::ClarifyLock(serde_json::from_value(notification.params)?),
            "vault.preview.fill" => ServerRequest::VaultPreviewFill(serde_json::from_value(notification.params)?),
            "browser.connect" => ServerRequest::BrowserConnect(serde_json::from_value(notification.params)?),
            _ => ServerRequest::Unknown(notification.params),
        };

        // Store for potential resend on reconnect
        self.pending_server_requests.insert(request_id.clone(), ServerRequestPending {
            id: request_id.clone(),
            method: notification.method,
            params: notification.params,
            sender: async_channel::unbounded().0, // placeholder
        });

        // Try to handle with registered handler
        if let Some(handler) = self.server_request_handlers.get(&notification.method) {
            let response = handler(server_request);
            self.send_server_response(&request_id, response).await?;
        } else {
            warn!("No handler for server request: {}", notification.method);
            // Send error response
            self.send_server_response(&request_id, serde_json::json!({
                "error": "unhandled_server_request"
            })).await?;
        }

        Ok(())
    }

    async fn send_server_response(&self, request_id: &str, response: serde_json::Value) -> Result<()> {
        let rpc_response = JsonRpcResponse {
            jsonrpc: "2.0".to_string(),
            result: Some(response),
            error: None,
            id: Some(serde_json::Value::String(request_id.to_string())),
        };
        self.send_json(rpc_response).await
    }

    async fn resend_pending_server_requests(&self) -> Result<()> {
        for entry in self.pending_server_requests.iter() {
            let request = entry.value();
            let rpc_request = JsonRpcRequest {
                jsonrpc: "2.0".to_string(),
                method: request.method.clone(),
                params: Some(request.params.clone()),
                id: Some(serde_json::Value::String(request.id.clone())),
            };
            self.send_json(rpc_request).await?;
        }
        Ok(())
    }

    async fn handle_response(&self, response: JsonRpcResponse) -> Result<()> {
        let id = match response.id {
            Some(serde_json::Value::Number(n)) => n.as_u64().unwrap_or(0),
            Some(serde_json::Value::String(s)) => {
                // Server request response
                self.pending_server_requests.remove(&s);
                return Ok(());
            }
            _ => return Ok(()),
        };

        if let Some(mut entry) = self.pending_requests.get_mut(&id) {
            let sender = std::mem::take(&mut entry.sender);
            let _ = sender.send(response).await;
            self.pending_requests.remove(&id);
        }

        Ok(())
    }

    // ========================================================================
    // RPC Methods
    // ========================================================================

    fn next_request_id(&self) -> u64 {
        let mut counter = self.request_id_counter.lock();
        let id = *counter;
        *counter += 1;
        id
    }

    pub async fn call_rpc<T: serde::de::DeserializeOwned>(
        &self,
        method: &str,
        params: Option<impl Serialize>,
    ) -> Result<T> {
        let id = self.next_request_id();
        let (tx, rx) = async_channel::bounded(1);

        let request = JsonRpcRequest {
            jsonrpc: "2.0".to_string(),
            method: method.to_string(),
            params: params.map(serde_json::to_value).transpose()?,
            id: Some(serde_json::Value::Number(id.into())),
        };

        self.pending_requests.insert(id, PendingRequest {
            id,
            method: method.to_string(),
            sender: tx,
            created_at: Instant::now(),
        });

        self.send_json(&request).await?;

        // Wait for response with timeout
        let response = tokio::time::timeout(Duration::from_secs(30), rx.recv())
            .await
            .map_err(|_| HermesError::Timeout)?
            .ok_or(HermesError::Connection("Channel closed".into()))?;

        if let Some(error) = response.error {
            return Err(HermesError::Server(format!("{}: {}", error.code, error.message)).into());
        }

        let result = response.result.ok_or(HermesError::Protocol("No result in response".into()))?;
        Ok(serde_json::from_value(result)?)
    }

    pub async fn send_rpc(&self, method: &str, params: Option<serde_json::Value>) -> Result<()> {
        let id = self.next_request_id();
        let request = JsonRpcRequest {
            jsonrpc: "2.0".to_string(),
            method: method.to_string(),
            params,
            id: Some(serde_json::Value::Number(id.into())),
        };
        self.send_json(&request).await
    }

    async fn send_json<T: Serialize>(&self, value: &T) -> Result<()> {
        let text = serde_json::to_string(value)?;
        let mut sender = self.ws_sender.lock().await;
        if let Some(sender) = sender.as_mut() {
            sender.send(Message::Text(text.into())).await?;
        } else {
            return Err(HermesError::NotConnected.into());
        }
        Ok(())
    }

    // ========================================================================
    // High-level Session Methods
    // ========================================================================

    pub async fn create_session(&self, params: SessionCreateParams) -> Result<SessionCreateResult> {
        let result: SessionCreateResult = self.call_rpc("session.create", Some(params)).await?;
        *self.session_id.write() = Some(result.session_id.clone());
        Ok(result)
    }

    pub async fn resume_session(&self, session_id: String) -> Result<SessionResumeResult> {
        let params = SessionResumeParams { 
            session_id,
            profile: self.profile.read().clone(),
        };
        let result: SessionResumeResult = self.call_rpc("session.resume", Some(params)).await?;
        *self.session_id.write() = Some(result.session_id.clone());
        Ok(result)
    }

    pub async fn submit_prompt(&self, params: PromptSubmitParams) -> Result<PromptSubmitResult> {
        self.call_rpc("prompt.submit", Some(params)).await
    }

    pub async fn replay_events_since(&self, seq: u64) -> Result<()> {
        let session_id = self.session_id.read().clone()
            .ok_or(HermesError::Connection("No active session".into()))?;
        
        let params = SessionEventsSinceParams { session_id, seq };
        self.send_rpc("session.events.since", Some(serde_json::to_value(params)?)).await
    }

    pub async fn respond_approval(&self, request_id: String, choice: String, session_scope: bool, permanent: bool) -> Result<()> {
        let params = ApprovalRespondParams {
            request_id,
            choice,
            session_scope: Some(session_scope),
            permanent: Some(permanent),
        };
        self.send_rpc("approval.respond", Some(serde_json::to_value(params)?)).await
    }

    // ========================================================================
    // Event Handlers Registration
    // ========================================================================

    pub fn on_event<F>(&self, event_type: &str, handler: F)
    where
        F: Fn(GatewayEvent) + Send + Sync + 'static,
    {
        self.event_handlers
            .entry(event_type.to_string())
            .or_default()
            .push(Box::new(handler));
    }

    pub fn on_server_request<F>(&self, method: &str, handler: F)
    where
        F: Fn(ServerRequest) -> serde_json::Value + Send + Sync + 'static,
    {
        self.server_request_handlers.insert(method.to_string(), Box::new(handler));
    }

    // ========================================================================
    // Frontend Emission
    // ========================================================================

    async fn emit_to_frontend(&self, event: &GatewayEvent) {
        if let Some(app) = self.app_handle.read().as_ref() {
            let _ = app.emit_to("main", "hermes-event", event);
        }
    }

    // ========================================================================
    // Heartbeat
    // ========================================================================

    async fn start_heartbeat(&self) {
        let client = self.clone_inner();
        let mut task = self.heartbeat_task.lock().await;

        *task = Some(tokio::spawn(async move {
            let mut interval = tokio::time::interval(Duration::from_secs(15));
            loop {
                interval.tick().await;
                if client.state() != ConnectionState::Ready {
                    break;
                }
                if let Err(e) = client.send_rpc("gateway.ping", None).await {
                    error!("Heartbeat failed: {}", e);
                    client.handle_disconnect().await;
                    break;
                }
            }
        }));
    }

    async fn stop_heartbeat(&self) {
        let mut task = self.heartbeat_task.lock().await;
        if let Some(t) = task.take() {
            t.abort();
        }
    }

    // ========================================================================
    // Cleanup
    // ========================================================================

    pub async fn disconnect(&self) {
        info!("Disconnecting WebSocket");
        
        let mut sender = self.ws_sender.lock().await;
        if let Some(sender) = sender.as_mut() {
            let _ = sender.send(Message::Close(None)).await;
        }
        
        self.stop_heartbeat().await;
        self.stop_coalesce_flush().await;
        
        let mut reconnect_task = self.reconnect_task.lock().await;
        if let Some(t) = reconnect_task.take() {
            t.abort();
        }

        *self.state.write() = ConnectionState::Disconnected;
    }

    // Helper for cloning in async blocks
    fn clone_inner(&self) -> Self {
        Self {
            state: self.state.clone(),
            ws_sender: self.ws_sender.clone(),
            pending_requests: self.pending_requests.clone(),
            pending_server_requests: self.pending_server_requests.clone(),
            event_handlers: self.event_handlers.clone(),
            server_request_handlers: self.server_request_handlers.clone(),
            session_id: self.session_id.clone(),
            replay_epoch: self.replay_epoch.clone(),
            last_event_seq: self.last_event_seq.clone(),
            ticket: self.ticket.clone(),
            ws_url: self.ws_url.clone(),
            profile: self.profile.clone(),
            request_id_counter: self.request_id_counter.clone(),
            reconnect_task: self.reconnect_task.clone(),
            heartbeat_task: self.heartbeat_task.clone(),
            app_handle: self.app_handle.clone(),
            coalesce_buffer: self.coalesce_buffer.clone(),
            coalesce_flush_task: self.coalesce_flush_task.clone(),
        }
    }
}

impl Default for HermesWsClient {
    fn default() -> Self {
        Self::new()
    }
}