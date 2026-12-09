use crate::types::*;
use anyhow::Context;
use reqwest::Client;
use std::process::{Command, Stdio};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::RwLock;
use tracing::{debug, error, info, warn};

/// Ticket broker for Hermes Gateway WebSocket authentication
/// Uses `hermes gateway tickets --serve --json` to obtain single-use tickets

#[derive(Debug, Clone, serde::Deserialize)]
struct TicketResponse {
    url: String,
    ticket: String,
    profile_id: String,
    instance_id: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
struct AttachResponse {
    url: String,
    ticket: String,
    profile_id: String,
    instance_id: String,
}

pub struct TicketBroker {
    hermes_cli_path: Arc<RwLock<Option<String>>>,
    gateway_url: Arc<RwLock<Option<String>>>,
    cached_ticket: Arc<RwLock<Option<TicketResponse>>>,
    ticket_expiry: Arc<RwLock<Option<std::time::Instant>>>,
    client: Client,
}

impl TicketBroker {
    pub fn new() -> Result<Self> {
        let client = Client::builder()
            .timeout(Duration::from_secs(10))
            .build()?;

        Ok(Self {
            hermes_cli_path: Arc::new(RwLock::new(None)),
            gateway_url: Arc::new(RwLock::new(None)),
            cached_ticket: Arc::new(RwLock::new(None)),
            ticket_expiry: Arc::new(RwLock::new(None)),
            client,
        })
    }

    pub async fn set_hermes_cli_path(&self, path: String) {
        *self.hermes_cli_path.write().await = Some(path);
    }

    pub async fn set_gateway_url(&self, url: String) {
        *self.gateway_url.write().await = Some(url);
    }

    /// Get a ticket using the Hermes CLI (`hermes gateway attach --json`)
    pub async fn get_ticket_via_cli(&self, profile: Option<String>) -> Result<TicketResponse> {
        let cli_path = self.hermes_cli_path.read().await.clone()
            .unwrap_or_else(|| "hermes".to_string());

        let mut cmd = Command::new(&cli_path);
        cmd.args(["gateway", "attach", "--json"])
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());

        if let Some(p) = profile {
            cmd.args(["--profile", &p]);
        }

        info!("Running: {} gateway attach --json", cli_path);

        let output = tokio::task::spawn_blocking(move || cmd.output())
            .await
            .context("Failed to spawn hermes CLI")??;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(HermesError::Ticket(format!("CLI failed: {}", stderr)).into());
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        let response: AttachResponse = serde_json::from_str(&stdout)
            .context("Failed to parse CLI JSON output")?;

        Ok(TicketResponse {
            url: response.url,
            ticket: response.ticket,
            profile_id: response.profile_id,
            instance_id: response.instance_id,
        })
    }

    /// Get a ticket via REST API (session-ticket RPC over WebSocket or Dashboard REST)
    pub async fn get_ticket_via_rest(&self, profile: Option<String>) -> Result<TicketResponse> {
        let gateway_url = self.gateway_url.read().await.clone()
            .ok_or_else(|| HermesError::Ticket("Gateway URL not configured".into()))?;

        let url = format!("{}/api/session-ticket", gateway_url.trim_end_matches('/'));
        
        let mut req = self.client.post(&url).json(&serde_json::json!({
            "profile": profile
        }));

        let resp = req.send().await?;
        
        if !resp.status().is_success() {
            let text = resp.text().await.unwrap_or_default();
            return Err(HermesError::Ticket(format!("REST failed: {}", text)).into());
        }

        let response: AttachResponse = resp.json().await?;
        
        Ok(TicketResponse {
            url: response.url,
            ticket: response.ticket,
            profile_id: response.profile_id,
            instance_id: response.instance_id,
        })
    }

    /// Get a ticket, preferring CLI (which handles auth) but falling back to REST
    pub async fn get_ticket(&self, profile: Option<String>) -> Result<TicketResponse> {
        // Try CLI first (handles authentication automatically)
        if let Ok(ticket) = self.get_ticket_via_cli(profile.clone()).await {
            return Ok(ticket);
        }

        // Fall back to REST
        warn!("CLI ticket acquisition failed, trying REST");
        self.get_ticket_via_rest(profile).await
    }

    /// Get a cached ticket if still valid, otherwise fetch new one
    pub async fn get_or_refresh_ticket(&self, profile: Option<String>) -> Result<TicketResponse> {
        let mut cached = self.cached_ticket.write().await;
        let mut expiry = self.ticket_expiry.write().await;

        if let (Some(ticket), Some(exp)) = (cached.as_ref(), *expiry) {
            if std::time::Instant::now() < exp {
                return Ok(ticket.clone());
            }
        }

        let ticket = self.get_ticket(profile).await?;
        
        // Cache for 5 minutes (tickets are single-use but we cache the response structure)
        *expiry = Some(std::time::Instant::now() + Duration::from_secs(300));
        *cached = Some(ticket.clone());

        Ok(ticket)
    }

    /// Consume a ticket (mark as used, force refresh next time)
    pub async fn consume_ticket(&self) {
        *self.cached_ticket.write().await = None;
        *self.ticket_expiry.write().await = None;
    }

    /// Check if Hermes CLI is available
    pub async fn check_cli_available(&self) -> bool {
        let cli_path = self.hermes_cli_path.read().await.clone()
            .unwrap_or_else(|| "hermes".to_string());

        Command::new(&cli_path)
            .arg("--version")
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status()
            .map(|s| s.success())
            .unwrap_or(false)
    }

    /// Get gateway info (version, etc.) via CLI
    pub async fn get_gateway_info(&self) -> Result<serde_json::Value> {
        let cli_path = self.hermes_cli_path.read().await.clone()
            .unwrap_or_else(|| "hermes".to_string());

        let output = Command::new(&cli_path)
            .args(["gateway", "status", "--json"])
            .output()
            .context("Failed to run gateway status")?;

        if !output.status.success() {
            return Err(HermesError::Ticket("Gateway status failed".into()).into());
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        Ok(serde_json::from_str(&stdout)?)
    }
}

impl Default for TicketBroker {
    fn default() -> Self {
        Self::new().expect("Failed to create TicketBroker")
    }
}

/// Auto-detect Hermes installation paths
pub async fn detect_hermes_paths() -> (Option<String>, Option<String>) {
    let mut cli_path = None;
    let mut gateway_url = None;

    // Check common installation paths
    let candidates = vec![
        // Windows
        (r"C:\Users\fabri\AppData\Local\Programs\Hermes\hermes.exe", "http://127.0.0.1:9119"),
        (r"C:\Program Files\Hermes\hermes.exe", "http://127.0.0.1:9119"),
        // WSL/Linux
        ("/usr/local/bin/hermes", "http://127.0.0.1:9119"),
        ("/home/fabri/.cargo/bin/hermes", "http://127.0.0.1:9119"),
        // PATH
        ("hermes", "http://127.0.0.1:9119"),
    ];

    for (cli, url) in candidates {
        let output = Command::new(cli)
            .arg("--version")
            .output();

        if let Ok(output) = output {
            if output.status.success() {
                cli_path = Some(cli.to_string());
                gateway_url = Some(url.to_string());
                break;
            }
        }
    }

    // Also check if gateway is running on default port
    if gateway_url.is_some() {
        if let Ok(resp) = reqwest::get("http://127.0.0.1:9119/api/health").await {
            if resp.status().is_success() {
                info!("Detected Hermes gateway at {}", gateway_url.as_ref().unwrap());
            }
        }
    }

    (cli_path, gateway_url)
}

/// Tauri command to get a fresh ticket for WebSocket connection
#[tauri::command]
pub async fn get_hermes_ticket(
    broker: tauri::State<'_, Arc<TicketBroker>>,
    profile: Option<String>,
) -> Result<TicketResponse, String> {
    broker.get_ticket(profile).await.map_err(|e| e.to_string())
}

/// Tauri command to check Hermes CLI availability
#[tauri::command]
pub async fn check_hermes_cli(
    broker: tauri::State<'_, Arc<TicketBroker>>,
) -> Result<bool, String> {
    Ok(broker.check_cli_available().await)
}

/// Tauri command to detect Hermes installation
#[tauri::command]
pub async fn detect_hermes_installation() -> Result<serde_json::Value, String> {
    let (cli_path, gateway_url) = detect_hermes_paths().await;
    Ok(serde_json::json!({
        "cli_path": cli_path,
        "gateway_url": gateway_url,
        "cli_available": cli_path.is_some(),
    }))
}