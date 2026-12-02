use std::path::PathBuf;

/// Errors the library can return. The binary adds context with anyhow.
#[derive(Debug, thiserror::Error)]
pub enum DupesError {
    #[error("path does not exist: {0}")]
    MissingPath(PathBuf),

    #[error("could not read {path}")]
    Read {
        path: PathBuf,
        #[source]
        source: std::io::Error,
    },

    #[error("invalid config file {path}: {message}")]
    Config { path: PathBuf, message: String },

    #[error("invalid size '{0}' (examples: 512, 64KiB, 10MiB, 1GiB)")]
    BadSize(String),
}
