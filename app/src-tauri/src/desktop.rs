use crate::types::*;
use crate::chat::HermesWsClient;
use crate::gateway::{ApiServerClient, DashboardClient, HermesGatewayClient};
use crate::ticket::TicketBroker;
use anyhow::Context;
use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, Manager, State, Window};
use tokio::sync::RwLock;
use tracing::{debug, error, info, warn};

// Supabase client for auth
use supabase::Client as SupabaseClient;

// ============================================================================
// Application State
// ============================================================================

pub struct AppState {
    pub gateway_client: Arc<HermesGatewayClient>,
    pub ticket_broker: Arc<TicketBroker>,
    pub ws_client: Arc<HermesWsClient>,
    pub audio_capture: Arc<RwLock<Option<AudioCaptureHandle>>>,
    pub widget_window: Arc<RwLock<Option<Window>>>,
}

impl AppState {
    pub fn new(gateway_client: HermesGatewayClient) -> Self {
        let ws_client = Arc::new(HermesWsClient::new());
        let gateway_client = Arc::new(gateway_client);
        
        // Set app handle on WS client
        // Note: actual handle set in setup
        
        Self {
            gateway_client,
            ticket_broker: Arc::new(TicketBroker::new().expect("Failed to create ticket broker")),
            ws_client,
            audio_capture: Arc::new(RwLock::new(None)),
            widget_window: Arc::new(RwLock::new(None)),
        }
    }
}

// ============================================================================
// Audio Capture
// ============================================================================

struct AudioCaptureHandle {
    stream: Option<cpal::Stream>,
    sender: Option<async_channel::Sender<Vec<f32>>>,
}

#[derive(Serialize, Deserialize)]
pub struct AudioConfig {
    pub sample_rate: u32,
    pub channels: u16,
    pub format: String,
}

impl Default for AudioConfig {
    fn default() -> Self {
        Self {
            sample_rate: 16000,
            channels: 1,
            format: "f32".to_string(),
        }
    }
}

#[tauri::command]
pub async fn start_audio_capture(
    state: State<'_, Arc<AppState>>,
    config: Option<AudioConfig>,
) -> Result<String, String> {
    let config = config.unwrap_or_default();
    
    let (tx, mut rx) = async_channel::bounded::<Vec<f32>>(100);
    
    // Get default input device
    let host = cpal::default_host();
    let device = host.default_input_device()
        .ok_or("No input device available")?;

    let config_cpal = cpal::StreamConfig {
        channels: config.channels,
        sample_rate: cpal::SampleRate(config.sample_rate),
        buffer_size: cpal::BufferSize::Default,
    };

    let err_fn = |err| error!("Audio stream error: {}", err);

    let stream = device.build_input_stream(
        &config_cpal,
        move |data: &[f32], _: &cpal::InputCallbackInfo| {
            let _ = tx.try_send(data.to_vec());
        },
        err_fn,
        None,
    ).map_err(|e| format!("Failed to build audio stream: {}", e))?;

    stream.play().map_err(|e| format!("Failed to start audio stream: {}", e))?;

    let handle = AudioCaptureHandle {
        stream: Some(stream),
        sender: Some(tx),
    };

    *state.audio_capture.write().await = Some(handle);

    // Process audio chunks in background
    let ws_client = state.ws_client.clone();
    let app_handle = state.gateway_client.ws_client.app_handle.read().clone();
    
    tokio::spawn(async move {
        while let Some(chunk) = rx.recv().await {
            // Convert to base64 for transmission
            let bytes: Vec<u8> = chunk.iter()
                .flat_map(|f| f.to_le_bytes())
                .collect();
            let b64 = BASE64.encode(&bytes);
            
            // Send via WebSocket as audio input
            // This would use a custom RPC method or prompt.submit with audio
            debug!("Captured audio chunk: {} samples", chunk.len());
            
            // Emit to frontend for visualization
            if let Some(app) = &app_handle {
                let _ = app.emit("audio-chunk", serde_json::json!({
                    "data": b64,
                    "sample_rate": config.sample_rate,
                    "channels": config.channels,
                }));
            }
        }
    });

    Ok("Audio capture started".to_string())
}

#[tauri::command]
pub async fn stop_audio_capture(state: State<'_, Arc<AppState>>) -> Result<String, String> {
    let mut capture = state.audio_capture.write().await;
    if let Some(handle) = capture.take() {
        drop(handle.stream); // Stream stops on drop
    }
    Ok("Audio capture stopped".to_string())
}

#[tauri::command]
pub async fn get_audio_devices() -> Result<Vec<serde_json::Value>, String> {
    let host = cpal::default_host();
    let mut devices = Vec::new();

    if let Ok(input_devices) = host.input_devices() {
        for device in input_devices {
            if let Ok(name) = device.name() {
                devices.push(serde_json::json!({
                    "name": name,
                    "type": "input",
                }));
            }
        }
    }

    if let Ok(output_devices) = host.output_devices() {
        for device in output_devices {
            if let Ok(name) = device.name() {
                devices.push(serde_json::json!({
                    "name": name,
                    "type": "output",
                }));
            }
        }
    }

    Ok(devices)
}

// ============================================================================
// WebSocket Connection Management
// ============================================================================

#[tauri::command]
pub async fn connect_hermes_ws(
    state: State<'_, Arc<AppState>>,
    profile: Option<String>,
) -> Result<serde_json::Value, String> {
    // Get ticket
    let ticket_response = state.ticket_broker.get_ticket(profile.clone()).await
        .map_err(|e| e.to_string())?;

    // Connect WebSocket
    state.ws_client.connect(
        ticket_response.url.clone(),
        ticket_response.ticket.clone(),
        profile,
    ).await.map_err(|e| e.to_string())?;

    // Create session if needed
    if state.ws_client.session_id().is_none() {
        let session = state.ws_client.create_session(SessionCreateParams {
            title: Some("Coruja Session".to_string()),
            model: None,
            system_prompt: None,
            cwd: None,
            profile: None,
            idempotency_key: None,
        }).await.map_err(|e| e.to_string())?;

        return Ok(serde_json::json!({
            "connected": true,
            "session_id": session.session_id,
            "profile_id": ticket_response.profile_id,
            "instance_id": ticket_response.instance_id,
        }));
    }

    Ok(serde_json::json!({
        "connected": true,
        "session_id": state.ws_client.session_id(),
        "profile_id": ticket_response.profile_id,
        "instance_id": ticket_response.instance_id,
    }))
}

#[tauri::command]
pub async fn disconnect_hermes_ws(
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    state.ws_client.disconnect().await;
    Ok("Disconnected".to_string())
}

#[tauri::command]
pub async fn get_ws_status(
    state: State<'_, Arc<AppState>>,
) -> Result<serde_json::Value, String> {
    Ok(serde_json::json!({
        "state": format!("{:?}", state.ws_client.state()),
        "session_id": state.ws_client.session_id(),
    }))
}

// ============================================================================
// Chat / Prompt Commands
// ============================================================================

#[tauri::command]
pub async fn submit_prompt(
    state: State<'_, Arc<AppState>>,
    input: String,
    session_id: Option<String>,
    images: Option<Vec<String>>,
    files: Option<Vec<String>>,
    stream: Option<bool>,
) -> Result<serde_json::Value, String> {
    let session_id = session_id.or_else(|| state.ws_client.session_id())
        .ok_or("No active session")?;

    let params = PromptSubmitParams {
        session_id,
        input,
        images,
        files,
        profile: None,
        stream,
        model: None,
        instructions: None,
    };

    let result = state.ws_client.submit_prompt(params).await
        .map_err(|e| e.to_string())?;

    Ok(serde_json::json!({
        "session_id": result.session_id,
        "status": result.status,
    }))
}

#[tauri::command]
pub async fn interrupt_session(
    state: State<'_, Arc<AppState>>,
    session_id: String,
) -> Result<String, String> {
    state.ws_client.send_rpc("session.interrupt", Some(serde_json::json!({
        "session_id": session_id
    }))).await.map_err(|e| e.to_string())?;

    Ok("Interrupted".to_string())
}

// ============================================================================
// Approval Flow
// ============================================================================

#[tauri::command]
pub async fn respond_approval(
    state: State<'_, Arc<AppState>>,
    request_id: String,
    choice: String,
    session_scope: bool,
    permanent: bool,
) -> Result<String, String> {
    state.ws_client.respond_approval(request_id, choice, session_scope, permanent).await
        .map_err(|e| e.to_string())?;
    Ok("Approval responded".to_string())
}

// ============================================================================
// Dashboard REST Commands
// ============================================================================

#[tauri::command]
pub async fn get_dashboard_status(
    state: State<'_, Arc<AppState>>,
) -> Result<serde_json::Value, String> {
    state.gateway_client.dashboard.get_status().await
        .map_err(|e| e.to_string())?
        .into()
}

#[tauri::command]
pub async fn list_dashboard_sessions(
    state: State<'_, Arc<AppState>>,
    limit: Option<u32>,
    offset: Option<u32>,
) -> Result<serde_json::Value, String> {
    state.gateway_client.dashboard.list_sessions(limit, offset).await
        .map_err(|e| e.to_string())?
        .into()
}

#[tauri::command]
pub async fn get_dashboard_session_messages(
    state: State<'_, Arc<AppState>>,
    session_id: String,
) -> Result<serde_json::Value, String> {
    state.gateway_client.dashboard.get_session_messages(&session_id).await
        .map_err(|e| e.to_string())?
        .into()
}

// ============================================================================
// API Server Commands (OpenAI-compatible)
// ============================================================================

#[tauri::command]
pub async fn api_chat_completions(
    state: State<'_, Arc<AppState>>,
    model: String,
    messages: Vec<ChatMessage>,
    stream: Option<bool>,
) -> Result<serde_json::Value, String> {
    let request = ChatCompletionRequest {
        model,
        messages,
        stream,
        temperature: None,
        max_tokens: None,
    };

    if stream.unwrap_or(false) {
        // For streaming, we'd return a stream handle
        // For now, return non-streaming
        let response = state.gateway_client.api_server.chat_completions(request).await
            .map_err(|e| e.to_string())?;
        Ok(serde_json::to_value(response).unwrap())
    } else {
        let response = state.gateway_client.api_server.chat_completions(request).await
            .map_err(|e| e.to_string())?;
        Ok(serde_json::to_value(response).unwrap())
    }
}

#[tauri::command]
pub async fn api_list_models(
    state: State<'_, Arc<AppState>>,
) -> Result<serde_json::Value, String> {
    state.gateway_client.api_server.list_models().await
        .map_err(|e| e.to_string())?
        .into()
}

// ============================================================================
// Widget IPC Commands
// ============================================================================

#[tauri::command]
pub async fn widget_open(
    app: AppHandle,
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    // Check if widget window already exists
    if let Some(window) = app.get_webview_window("widget") {
        let _ = window.set_focus();
        let _ = window.show();
        *state.widget_window.write().await = Some(window);
        return Ok("Widget opened".to_string());
    }

    // Create widget window
    let window = tauri::WebviewWindowBuilder::new(
        &app,
        "widget",
        tauri::WebviewUrl::App("/widget".into()),
    )
    .title("Coruja Widget")
    .inner_size(400.0, 500.0)
    .resizable(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .decorations(false)
    .transparent(true)
    .build()
    .map_err(|e| e.to_string())?;

    *state.widget_window.write().await = Some(window.clone());

    Ok("Widget created and opened".to_string())
}

#[tauri::command]
pub async fn widget_close(
    state: State<'_, Arc<AppState>>,
) -> Result<String, String> {
    if let Some(window) = state.widget_window.write().await.take() {
        let _ = window.hide();
    }
    Ok("Widget closed".to_string())
}

#[tauri::command]
pub async fn widget_submit(
    state: State<'_, Arc<AppState>>,
    kind: WidgetInputKind,
    content: String,
    session_id: Option<String>,
) -> Result<serde_json::Value, String> {
    let session_id = session_id.or_else(|| state.ws_client.session_id())
        .ok_or("No active session")?;

    match kind {
        WidgetInputKind::Text => {
            // Submit as regular prompt
            let params = PromptSubmitParams {
                session_id: session_id.clone(),
                input: content,
                images: None,
                files: None,
                profile: None,
                stream: Some(true),
                model: None,
                instructions: None,
            };
            let result = state.ws_client.submit_prompt(params).await
                .map_err(|e| e.to_string())?;
            Ok(serde_json::json!({
                "session_id": result.session_id,
                "status": result.status,
            }))
        }
        WidgetInputKind::Url => {
            // Submit URL as prompt with context
            let params = PromptSubmitParams {
                session_id: session_id.clone(),
                input: format!("Analyze this URL: {}", content),
                images: None,
                files: None,
                profile: None,
                stream: Some(true),
                model: None,
                instructions: Some("Fetch and analyze the content of the provided URL".to_string()),
            };
            let result = state.ws_client.submit_prompt(params).await
                .map_err(|e| e.to_string())?;
            Ok(serde_json::json!({
                "session_id": result.session_id,
                "status": result.status,
            }))
        }
        WidgetInputKind::Audio => {
            // Audio is handled via start_audio_capture -> STT -> submit
            // This would be the STT result submission
            let params = PromptSubmitParams {
                session_id: session_id.clone(),
                input: content, // STT transcript
                images: None,
                files: None,
                profile: None,
                stream: Some(true),
                model: None,
                instructions: Some("This is a voice input transcript".to_string()),
            };
            let result = state.ws_client.submit_prompt(params).await
                .map_err(|e| e.to_string())?;
            Ok(serde_json::json!({
                "session_id": result.session_id,
                "status": result.status,
            }))
        }
    }
}

// ============================================================================
// Global Shortcut / Hotkey
// ============================================================================

#[tauri::command]
pub async fn register_global_shortcut(
    app: AppHandle,
    shortcut: String,
) -> Result<String, String> {
    use tauri_plugin_global_shortcut::GlobalShortcutExt;
    
    app.global_shortcut()
        .register(&shortcut)
        .map_err(|e| e.to_string())?;

    Ok(format!("Registered shortcut: {}", shortcut))
}

#[tauri::command]
pub async fn unregister_global_shortcut(
    app: AppHandle,
    shortcut: String,
) -> Result<String, String> {
    use tauri_plugin_global_shortcut::GlobalShortcutExt;
    
    app.global_shortcut()
        .unregister(&shortcut)
        .map_err(|e| e.to_string())?;

    Ok(format!("Unregistered shortcut: {}", shortcut))
}

// ============================================================================
// Tray Icon Menu Handlers
// ============================================================================

#[tauri::command]
pub async fn tray_open_main(app: AppHandle) -> Result<String, String> {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.set_focus();
    }
    Ok("Main window opened".to_string())
}

#[tauri::command]
pub async fn tray_quit(app: AppHandle) -> Result<String, String> {
    app.exit(0);
    Ok("Quitting".to_string())
}

// ============================================================================
// Configuration
// ============================================================================

#[tauri::command]
pub async fn get_config(
    state: State<'_, Arc<AppState>>,
) -> Result<serde_json::Value, String> {
    state.gateway_client.dashboard.get_config().await
        .map_err(|e| e.to_string())?
        .into()
}

#[tauri::command]
pub async fn set_config(
    state: State<'_, Arc<AppState>>,
    key: String,
    value: serde_json::Value,
    session_scoped: bool,
) -> Result<String, String> {
    state.gateway_client.dashboard.set_config(key, value, session_scoped).await
        .map_err(|e| e.to_string())?;
    Ok("Config updated".to_string())
}

// ============================================================================
// Utility: Convert serde_json::Value to Tauri Result
// ============================================================================

trait IntoTauriResult {
    fn into(self) -> Result<serde_json::Value, String>;
}

impl<T: serde::Serialize> IntoTauriResult for Result<T, HermesError> {
    fn into(self) -> Result<serde_json::Value, String> {
        self.map(|v| serde_json::to_value(v).unwrap())
            .map_err(|e| e.to_string())
    }
}

// ============================================================================
// Auth Commands
// ============================================================================

#[tauri::command]
pub async fn auth_entrar(
    state: State<'_, Arc<AppState>>,
    email: String,
    senha: String,
) -> Result<String, String> {
    let supabase_url = std::env::var("NEXT_PUBLIC_SUPABASE_URL")
        .map_err(|_| "NEXT_PUBLIC_SUPABASE_URL not set")?;
    let supabase_key = std::env::var("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        .map_err(|_| "NEXT_PUBLIC_SUPABASE_ANON_KEY not set")?;

    let supabase = SupabaseClient::new(&supabase_url, &supabase_key)
        .map_err(|e| format!("Failed to create Supabase client: {}", e))?;

    let response = supabase
        .auth()
        .sign_in_with_password(&email, &senha)
        .await
        .map_err(|e| format!("Auth error: {}", e))?;

    if let Some(session) = response.session {
        // Store session tokens in keyring or app state
        // For now, just return success
        Ok("Login successful".to_string())
    } else {
        Err("Login failed: no session returned".to_string())
    }
}

#[tauri::command]
pub async fn auth_aceitar_convite(
    state: State<'_, Arc<AppState>>,
    token: String,
    senha: String,
) -> Result<String, String> {
    let supabase_url = std::env::var("NEXT_PUBLIC_SUPABASE_URL")
        .map_err(|_| "NEXT_PUBLIC_SUPABASE_URL not set")?;
    let supabase_key = std::env::var("NEXT_PUBLIC_SUPABASE_ANON_KEY")
        .map_err(|_| "NEXT_PUBLIC_SUPABASE_ANON_KEY not set")?;

    let supabase = SupabaseClient::new(&supabase_url, &supabase_key)
        .map_err(|e| format!("Failed to create Supabase client: {}", e))?;

    // Verify the invite token
    let verify_response = supabase
        .auth()
        .verify_otp(&token, "invite")
        .await
        .map_err(|e| format!("Verify OTP error: {}", e))?;

    if let Some(session) = verify_response.session {
        // Update password
        let update_response = supabase
            .auth()
            .update_user(supabase::UserAttributes::new().password(&senha))
            .await
            .map_err(|e| format!("Update password error: {}", e))?;

        Ok("Convite aceito e senha definida".to_string())
    } else {
        Err("Falha ao verificar convite".to_string())
    }
}

impl<T: serde::Serialize> IntoTauriResult for Result<T, HermesError> {
    fn into(self) -> Result<serde_json::Value, String> {
        self.map(|v| serde_json::to_value(v).unwrap())
            .map_err(|e| e.to_string())
    }
}