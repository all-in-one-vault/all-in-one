mod commands;
mod error;
mod notes;
mod state;
#[cfg(desktop)]
mod tray;

use std::sync::Mutex;
use tauri::{Manager, WindowEvent};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default();

    // Single instance must be the first plugin registered.
    #[cfg(desktop)]
    {
        builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            tray::show_main(app);
        }));
    }

    builder
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(desktop)]
            {
                app.handle().plugin(tauri_plugin_updater::Builder::new().build())?;
                app.handle().plugin(tauri_plugin_process::init())?;
                tray::create(app.handle())?;
            }

            let file = app.path().app_data_dir()?.join("notes.json");
            let loaded = notes::load(&file).unwrap_or_else(|e| {
                eprintln!("could not load notes, starting empty: {e}");
                Vec::new()
            });
            app.manage(state::AppState { notes: Mutex::new(loaded), file });
            Ok(())
        })
        .on_window_event(|window, event| {
            // Close button hides to tray; "Quit" in the tray menu really exits.
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == "main" {
                    api.prevent_close();
                    let _ = window.hide();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_notes,
            commands::add_note,
            commands::delete_note,
            commands::app_version
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
