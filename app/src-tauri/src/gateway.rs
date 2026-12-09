use crate::types::*;
use anyhow::Context;
use reqwest::{Client, header::{HeaderMap, HeaderValue, AUTHORIZATION, CONTENT_TYPE}};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::RwLock;
use tokio_stream::StreamExt;
use tracing::{debug, error, info, warn};
use url::Url;

// ============================================================================
// API Server Client (OpenAI-compatible)
// ============================================================================

#[derive(Clone)]
pub struct ApiServerClient {
    client: Client,
    base_url: String,
    api_key: Arc<RwLock<Option<String>>>,
    session_id: Arc<RwLock<Option<String>>>,
    session_key: Arc<RwLock<Option<String>>>,
}

impl ApiServerClient {
    pub fn new(base_url: impl Into<String>) -> Result<Self> {
        let client = Client::builder()
            .timeout(Duration::from_secs(60))
            .build()?;

        Ok(Self {
            client,
            base_url: base_url.into().trim_end_matches('/').to_string(),
            api_key: Arc::new(RwLock::new(None)),
            session_id: Arc::new(RwLock::new(None)),
            session_key: Arc::new(RwLock::new(None)),
        })
    }

    pub async fn set_api_key(&self, key: String) {
        *self.api_key.write().await = Some(key);
    }

    pub async fn set_session(&self, session_id: String, session_key: Option<String>) {
        *self.session_id.write().await = Some(session_id);
        *self.session_key.write().await = session_key;
    }

    fn build_headers(&self, headers: &mut HeaderMap) {
        if let Some(key) = self.api_key.read().await.clone() {
            headers.insert(AUTHORIZATION, HeaderValue::from_str(&format!("Bearer {}", key)).unwrap());
        }
        if let Some(sid) = self.session_id.read().await.clone() {
            headers.insert("X-Hermes-Session-Id", HeaderValue::from_str(&sid).unwrap());
        }
        if let Some(skey) = self.session_key.read().await.clone() {
            headers.insert("X-Hermes-Session-Key", HeaderValue::from_str(&skey).unwrap());
        }
    }

    // ========================================================================
    // Models
    // ========================================================================

    pub async fn list_models(&self) -> Result<ModelsResponse> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/v1/models", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn get_capabilities(&self) -> Result<serde_json::Value> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/v1/capabilities", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Chat Completions
    // ========================================================================

    pub async fn chat_completions(&self, request: ChatCompletionRequest) -> Result<ChatCompletionResponse> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/v1/chat/completions", self.base_url);
        let resp = self.client.post(&url).headers(headers).json(&request).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn chat_completions_stream(&self, request: ChatCompletionRequest) -> Result<impl futures_util::Stream<Item = Result<ChatCompletionChunk>>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let mut req = request;
        req.stream = Some(true);
        
        let url = format!("{}/v1/chat/completions", self.base_url);
        let resp = self.client.post(&url).headers(headers).json(&req).send().await?;
        let resp = self.check_error(resp).await?;

        let stream = resp.bytes_stream().map(|chunk| {
            let chunk = chunk?;
            let text = String::from_utf8_lossy(&chunk);
            for line in text.lines() {
                if line.starts_with("data: ") {
                    let data = &line[6..];
                    if data == "[DONE]" {
                        return Ok(None);
                    }
                    if let Ok(chunk) = serde_json::from_str::<ChatCompletionChunk>(data) {
                        return Ok(Some(Ok(chunk)));
                    }
                }
            }
            Ok(None)
        }).filter_map(|x| async move { x });

        Ok(stream)
    }

    // ========================================================================
    // Runs (Background Agents)
    // ========================================================================

    #[derive(Serialize)]
    struct CreateRunRequest {
        input: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        session_id: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        idempotency_key: Option<String>,
    }

    #[derive(Deserialize)]
    pub struct RunCreated {
        pub run_id: String,
    }

    pub async fn create_run(&self, input: String, session_id: Option<String>, idempotency_key: Option<String>) -> Result<RunCreated> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        if let Some(key) = idempotency_key {
            headers.insert("Idempotency-Key", HeaderValue::from_str(&key).unwrap());
        }
        
        let url = format!("{}/v1/runs", self.base_url);
        let req = CreateRunRequest { input, session_id, idempotency_key: None };
        let resp = self.client.post(&url).headers(headers).json(&req).send().await?;
        self.check_error(resp).await?.json().await
    }

    #[derive(Deserialize)]
    pub struct RunStatus {
        pub run_id: String,
        pub status: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        pub result: Option<serde_json::Value>,
        #[serde(skip_serializing_if = "Option::is_none")]
        pub error: Option<String>,
    }

    pub async fn get_run_status(&self, run_id: &str) -> Result<RunStatus> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/v1/runs/{}", self.base_url, run_id);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn stream_run_events(&self, run_id: &str) -> Result<impl futures_util::Stream<Item = Result<serde_json::Value>>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert("Accept", HeaderValue::from_static("text/event-stream"));
        
        let url = format!("{}/v1/runs/{}/events", self.base_url, run_id);
        let resp = self.client.get(&url).headers(headers).send().await?;
        let resp = self.check_error(resp).await?;

        let stream = resp.bytes_stream().map(|chunk| {
            let chunk = chunk?;
            let text = String::from_utf8_lossy(&chunk);
            for line in text.lines() {
                if line.starts_with("data: ") {
                    let data = &line[6..];
                    if let Ok(event) = serde_json::from_str::<serde_json::Value>(data) {
                        return Ok(Some(Ok(event)));
                    }
                }
            }
            Ok(None)
        }).filter_map(|x| async move { x });

        Ok(stream)
    }

    pub async fn stop_run(&self, run_id: &str) -> Result<()> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/v1/runs/{}/stop", self.base_url, run_id);
        let resp = self.client.post(&url).headers(headers).send().await?;
        self.check_error(resp).await?;
        Ok(())
    }

    // ========================================================================
    // Sessions (API Server)
    // ========================================================================

    #[derive(Deserialize)]
    pub struct ApiSessionList {
        pub sessions: Vec<ApiSession>,
        pub total: u64,
    }

    #[derive(Deserialize)]
    pub struct ApiSession {
        pub id: String,
        pub title: String,
        pub model: String,
        pub created_at: String,
        pub updated_at: String,
        pub message_count: u32,
    }

    pub async fn list_sessions(&self, limit: Option<u32>, offset: Option<u32>) -> Result<ApiSessionList> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let mut url = format!("{}/api/sessions", self.base_url);
        let mut params = Vec::new();
        if let Some(l) = limit { params.push(format!("limit={}", l)); }
        if let Some(o) = offset { params.push(format!("offset={}", o)); }
        if !params.is_empty() { url.push('?'); url.push_str(&params.join("&")); }

        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn create_session(&self, title: String) -> Result<ApiSession> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/api/sessions", self.base_url);
        let resp = self.client.post(&url).headers(headers).json(&serde_json::json!({"title": title})).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Helpers
    // ========================================================================

    async fn check_error(&self, resp: reqwest::Response) -> Result<reqwest::Response> {
        let status = resp.status();
        if status.is_success() {
            Ok(resp)
        } else {
            let text = resp.text().await.unwrap_or_default();
            Err(HermesError::Server(format!("HTTP {}: {}", status, text)).into())
        }
    }
}

// ============================================================================
// Dashboard REST Client
// ============================================================================

#[derive(Clone)]
pub struct DashboardClient {
    client: Client,
    base_url: String,
    session_token: Arc<RwLock<Option<String>>>,
}

impl DashboardClient {
    pub fn new(base_url: impl Into<String>) -> Result<Self> {
        let client = Client::builder()
            .timeout(Duration::from_secs(30))
            .build()?;

        Ok(Self {
            client,
            base_url: base_url.into().trim_end_matches('/').to_string(),
            session_token: Arc::new(RwLock::new(None)),
        })
    }

    pub async fn set_session_token(&self, token: String) {
        *self.session_token.write().await = Some(token);
    }

    fn build_headers(&self, headers: &mut HeaderMap) {
        if let Some(token) = self.session_token.read().await.clone() {
            headers.insert("X-Hermes-Session-Token", HeaderValue::from_str(&token).unwrap());
        }
    }

    // ========================================================================
    // Status & Health
    // ========================================================================

    pub async fn get_health(&self) -> Result<serde_json::Value> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/health", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn get_status(&self) -> Result<DashboardStatus> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/status", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn get_system_stats(&self) -> Result<serde_json::Value> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/system/stats", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Sessions (Dashboard)
    // ========================================================================

    #[derive(Deserialize)]
    pub struct DashboardSessionList {
        pub sessions: Vec<DashboardSession>,
        pub total: u64,
    }

    pub async fn list_sessions(&self, limit: Option<u32>, offset: Option<u32>) -> Result<DashboardSessionList> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let mut url = format!("{}/api/sessions", self.base_url);
        let mut params = Vec::new();
        if let Some(l) = limit { params.push(format!("limit={}", l)); }
        if let Some(o) = offset { params.push(format!("offset={}", o)); }
        if !params.is_empty() { url.push('?'); url.push_str(&params.join("&")); }

        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn get_session(&self, session_id: &str) -> Result<DashboardSession> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/sessions/{}", self.base_url, session_id);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn get_session_messages(&self, session_id: &str) -> Result<SessionMessages> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/sessions/{}/messages", self.base_url, session_id);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn fork_session(&self, session_id: &str, title: String) -> Result<DashboardSession> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/api/sessions/{}/fork", self.base_url, session_id);
        let resp = self.client.post(&url).headers(headers).json(&serde_json::json!({"title": title})).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Skills Hub
    // ========================================================================

    #[derive(Deserialize)]
    pub struct SkillInfo {
        pub name: String,
        pub version: String,
        pub description: String,
        pub installed: bool,
    }

    pub async fn list_skills(&self) -> Result<Vec<SkillInfo>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/skills", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn install_hub_skill(&self, identifier: String) -> Result<()> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/api/skills/hub/install", self.base_url);
        let resp = self.client.post(&url).headers(headers).json(&serde_json::json!({"identifier": identifier})).send().await?;
        self.check_error(resp).await?;
        Ok(())
    }

    // ========================================================================
    // Profiles
    // ========================================================================

    #[derive(Deserialize)]
    pub struct ProfileInfo {
        pub name: String,
        pub active: bool,
        pub model: String,
        pub toolsets: Vec<String>,
    }

    pub async fn list_profiles(&self) -> Result<Vec<ProfileInfo>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/profiles", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Projects
    // ========================================================================

    #[derive(Deserialize)]
    pub struct ProjectInfo {
        pub id: String,
        pub name: String,
        pub summary: Option<String>,
        pub active: bool,
    }

    pub async fn list_projects(&self) -> Result<Vec<ProjectInfo>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/projects", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Config
    // ========================================================================

    pub async fn get_config(&self) -> Result<serde_json::Value> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/config", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn set_config(&self, key: String, value: serde_json::Value, session_scoped: bool) -> Result<()> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/api/config", self.base_url);
        let resp = self.client.put(&url).headers(headers).json(&serde_json::json!({
            "key": key,
            "value": value,
            "session_scoped": session_scoped
        })).send().await?;
        self.check_error(resp).await?;
        Ok(())
    }

    // ========================================================================
    // Cron Jobs
    // ========================================================================

    #[derive(Deserialize)]
    pub struct CronJob {
        pub id: String,
        pub name: String,
        pub schedule: String,
        pub prompt: String,
        pub enabled: bool,
        pub next_run: Option<String>,
    }

    pub async fn list_cron_jobs(&self) -> Result<Vec<CronJob>> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let url = format!("{}/api/cron", self.base_url);
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.json().await
    }

    pub async fn create_cron_job(&self, name: String, schedule: String, prompt: String) -> Result<CronJob> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        headers.insert(CONTENT_TYPE, HeaderValue::from_static("application/json"));
        
        let url = format!("{}/api/cron", self.base_url);
        let resp = self.client.post(&url).headers(headers).json(&serde_json::json!({
            "name": name,
            "schedule": schedule,
            "prompt": prompt
        })).send().await?;
        self.check_error(resp).await?.json().await
    }

    // ========================================================================
    // Logs
    // ========================================================================

    pub async fn tail_logs(&self, file: &str, lines: u32, level: Option<&str>) -> Result<String> {
        let mut headers = HeaderMap::new();
        self.build_headers(&mut headers).await;
        
        let mut url = format!("{}/api/logs?file={}&lines={}", self.base_url, file, lines);
        if let Some(l) = level {
            url.push_str(&format!("&level={}", l));
        }
        
        let resp = self.client.get(&url).headers(headers).send().await?;
        self.check_error(resp).await?.text().await.map_err(Into::into)
    }

    // ========================================================================
    // Helpers
    // ========================================================================

    async fn check_error(&self, resp: reqwest::Response) -> Result<reqwest::Response> {
        let status = resp.status();
        if status.is_success() {
            Ok(resp)
        } else {
            let text = resp.text().await.unwrap_or_default();
            Err(HermesError::Server(format!("HTTP {}: {}", status, text)).into())
        }
    }
}

// ============================================================================
// Unified Gateway Client
// ============================================================================

#[derive(Clone)]
pub struct HermesGatewayClient {
    pub api_server: ApiServerClient,
    pub dashboard: DashboardClient,
    pub ws_client: Arc<crate::chat::HermesWsClient>,
}

impl HermesGatewayClient {
    pub fn new(api_server_url: &str, dashboard_url: &str) -> Result<Self> {
        Ok(Self {
            api_server: ApiServerClient::new(api_server_url)?,
            dashboard: DashboardClient::new(dashboard_url)?,
            ws_client: Arc::new(crate::chat::HermesWsClient::new()),
        })
    }

    pub async fn initialize_from_env(&self) -> Result<()> {
        // Read API_SERVER_KEY from environment or config
        if let Ok(key) = std::env::var("API_SERVER_KEY") {
            self.api_server.set_api_key(key).await;
        }

        // Try to get session token for dashboard
        if let Ok(token) = std::env::var("HERMES_SESSION_TOKEN") {
            self.dashboard.set_session_token(token).await;
        }

        Ok(())
    }
}