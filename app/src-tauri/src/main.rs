//! Coruja Ninja OS - Tauri Backend for Hermes Integration

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod types;
mod chat;
mod gateway;
mod ticket;
mod desktop;

use crate::desktop::AppState;
use crate::gateway::HermesGatewayClient;
use tauri::{Manager, State};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize tracing
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::new(
            std::env::var("RUST_LOG").unwrap_or_else(|_| "info,coruja_interface=debug".into()),
        ))
        .with(tracing_subscriber::fmt::layer())
        .init();

    // Build gateway client
    let api_server_url = std::env::var("HERMES_API_SERVER_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:8642".to_string());
    let dashboard_url = std::env::var("HERMES_DASHBOARD_URL")
        .unwrap_or_else(|_| "http://127.0.0.1:9119".to_string());

    let gateway_client = HermesGatewayClient::new(&api_server_url, &dashboard_url)
        .expect("Failed to create gateway client");

    // Initialize app state
    let app_state = AppState::new(gateway_client);

    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .manage(app_state)
        .setup(|app| {
            // Set app handle on WebSocket client
            if let Some(state) = app.try_state::<Arc<AppState>>() {
                state.ws_client.set_app_handle(app.handle().clone());
            }

            // Register global shortcut for widget (Ctrl+Shift+Space)
            #[cfg(desktop)]
            {
                use tauri_plugin_global_shortcut::GlobalShortcutExt;
                let handle = app.handle().clone();
                app.global_shortcut().on_shortcut("Ctrl+Shift+Space", move || {
                    if let Some(window) = handle.get_webview_window("widget") {
                        let _ = window.show();
                        let _ = window.set_focus();
                    } else {
                        // Create widget window
                        let _ = tauri::WebviewWindowBuilder::new(
                            &handle,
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
                        .build();
                    }
                })?;
            }

            // Initialize tray menu
            #[cfg(desktop)]
            {
                use tauri::menu::{Menu, MenuItem};
                use tauri::tray::TrayIconBuilder;

                let open_item = MenuItem::with_id(app, "open", "Abrir", true, None::<&str>)?;
                let quit_item = MenuItem::with_id(app, "quit", "Sair", true, None::<&str>)?;
                let menu = Menu::with_items(app, &[&open_item, &quit_item])?;

                TrayIconBuilder::new()
                    .icon(app.default_window_icon().cloned().unwrap())
                    .menu(&menu)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "open" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    })
                    .build(app)?;
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Audio
            desktop::start_audio_capture,
            desktop::stop_audio_capture,
            desktop::get_audio_devices,
            // WebSocket
            desktop::connect_hermes_ws,
            desktop::disconnect_hermes_ws,
            desktop::get_ws_status,
            // Chat
            desktop::submit_prompt,
            desktop::interrupt_session,
            // Approval
            desktop::respond_approval,
            // Dashboard REST
            desktop::get_dashboard_status,
            desktop::list_dashboard_sessions,
            desktop::get_dashboard_session_messages,
            // API Server
            desktop::api_chat_completions,
            desktop::api_list_models,
            // Widget
            desktop::widget_open,
            desktop::widget_close,
            desktop::widget_submit,
            // Global Shortcut
            desktop::register_global_shortcut,
            desktop::unregister_global_shortcut,
            // Tray
            desktop::tray_open_main,
            desktop::tray_quit,
            // Config
            desktop::get_config,
            desktop::set_config,
            // Auth
            desktop::auth_entrar,
            desktop::auth_aceitar_convite,
            // Ticket
            ticket::get_hermes_ticket,
            ticket::check_hermes_cli,
            ticket::detect_hermes_installation,
        ])
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                // Hide widget instead of closing
                if window.label() == "widget" {
                    window.hide().unwrap();
                    api.prevent_close();
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("Error running Tauri application");
}

fn main() {
    run();
}