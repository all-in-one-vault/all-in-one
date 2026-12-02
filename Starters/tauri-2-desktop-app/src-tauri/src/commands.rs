use crate::{
    error::AppError,
    notes::{self, Note},
    state::AppState,
};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn list_notes(state: State<'_, AppState>) -> Result<Vec<Note>, AppError> {
    let notes = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let mut out = notes.clone();
    out.sort_by(|a, b| b.id.cmp(&a.id));
    Ok(out)
}

#[tauri::command]
pub fn add_note(state: State<'_, AppState>, text: String) -> Result<Note, AppError> {
    let text = notes::validate_text(&text)?;
    let mut list = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let created_at = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    let note = Note { id: notes::next_id(&list), text, created_at };
    list.push(note.clone());
    notes::save(&state.file, &list)?;
    Ok(note)
}

#[tauri::command]
pub fn delete_note(state: State<'_, AppState>, id: u64) -> Result<(), AppError> {
    let mut list = state.notes.lock().map_err(|_| AppError::Poisoned)?;
    let before = list.len();
    list.retain(|n| n.id != id);
    if list.len() == before {
        return Err(AppError::Invalid(format!("Note {id} not found")));
    }
    notes::save(&state.file, &list)?;
    Ok(())
}

#[tauri::command]
pub fn app_version(app: AppHandle) -> String {
    app.package_info().version.to_string()
}
