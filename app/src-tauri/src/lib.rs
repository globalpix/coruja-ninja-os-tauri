//! Coruja Ninja OS - Tauri Backend Library

pub mod types;
pub mod chat;
pub mod gateway;
pub mod ticket;
pub mod desktop;

pub use types::*;
pub use chat::HermesWsClient;
pub use gateway::{ApiServerClient, DashboardClient, HermesGatewayClient};
pub use ticket::TicketBroker;
pub use desktop::AppState;