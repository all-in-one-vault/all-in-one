use crate::notes::Note;
use std::{path::PathBuf, sync::Mutex};

pub struct AppState {
    pub notes: Mutex<Vec<Note>>,
    pub file: PathBuf,
}
