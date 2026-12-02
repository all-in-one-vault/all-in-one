use crate::error::AppError;
use serde::{Deserialize, Serialize};
use std::{fs, io::ErrorKind, path::Path};

pub const MAX_LEN: usize = 500;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: u64,
    pub text: String,
    pub created_at: u64,
}

pub fn validate_text(text: &str) -> Result<String, AppError> {
    let t = text.trim();
    if t.is_empty() {
        return Err(AppError::Invalid("Note is empty".into()));
    }
    if t.chars().count() > MAX_LEN {
        return Err(AppError::Invalid(format!("Note is longer than {MAX_LEN} characters")));
    }
    Ok(t.to_owned())
}

pub fn next_id(notes: &[Note]) -> u64 {
    notes.iter().map(|n| n.id).max().unwrap_or(0) + 1
}

pub fn load(path: &Path) -> Result<Vec<Note>, AppError> {
    match fs::read_to_string(path) {
        Ok(s) => Ok(serde_json::from_str(&s)?),
        Err(e) if e.kind() == ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(e.into()),
    }
}

/// Write to a temp file then rename, so a crash never leaves half a file.
pub fn save(path: &Path, notes: &[Note]) -> Result<(), AppError> {
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, serde_json::to_vec_pretty(notes)?)?;
    fs::rename(&tmp, path)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_empty_and_long_text() {
        assert!(validate_text("   ").is_err());
        assert!(validate_text(&"x".repeat(MAX_LEN + 1)).is_err());
        assert_eq!(validate_text("  hi  ").unwrap(), "hi");
    }

    #[test]
    fn next_id_increments() {
        assert_eq!(next_id(&[]), 1);
        let n = Note { id: 7, text: "a".into(), created_at: 0 };
        assert_eq!(next_id(&[n]), 8);
    }

    #[test]
    fn save_then_load_round_trips() {
        let dir = std::env::temp_dir().join(format!("notes-test-{}", std::process::id()));
        let file = dir.join("notes.json");
        let notes = vec![Note { id: 1, text: "hello".into(), created_at: 1 }];
        save(&file, &notes).unwrap();
        assert_eq!(load(&file).unwrap(), notes);
        let _ = fs::remove_dir_all(dir);
    }
}
