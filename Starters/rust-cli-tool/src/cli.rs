use std::path::PathBuf;

use clap::{Args, Parser, Subcommand, ValueEnum};

#[derive(Debug, Parser)]
#[command(name = "dupes", version, about = "Find duplicate files fast", propagate_version = true)]
pub struct Cli {
    #[command(subcommand)]
    pub command: Command,

    /// Config file (default: the platform config directory)
    #[arg(long, global = true, env = "DUPES_CONFIG")]
    pub config: Option<PathBuf>,

    /// Print machine-readable JSON to stdout
    #[arg(long, global = true)]
    pub json: bool,

    /// Colour output
    #[arg(long, global = true, value_enum, default_value_t = ColorChoice::Auto)]
    pub color: ColorChoice,

    /// Hide progress output
    #[arg(short, long, global = true)]
    pub quiet: bool,
}

#[derive(Debug, Subcommand)]
pub enum Command {
    /// Scan folders and report duplicate files
    Scan(ScanArgs),
    /// Print a shell completion script to stdout
    Completions {
        #[arg(value_enum)]
        shell: clap_complete::Shell,
    },
}

#[derive(Debug, Args)]
pub struct ScanArgs {
    /// Folders to scan
    #[arg(required = true)]
    pub paths: Vec<PathBuf>,

    /// Ignore files smaller than this (e.g. 512, 64KiB, 10MiB)
    #[arg(long, env = "DUPES_MIN_SIZE")]
    pub min_size: Option<String>,

    /// Follow symbolic links
    #[arg(long)]
    pub follow_links: bool,

    /// Exit with code 3 when duplicates are found (for scripts and CI)
    #[arg(long)]
    pub fail_on_duplicates: bool,
}

#[derive(Debug, Clone, Copy, ValueEnum)]
pub enum ColorChoice {
    Auto,
    Always,
    Never,
}
