mod cli;

use std::io::{self, IsTerminal, Write};
use std::process::ExitCode;

use anyhow::Context;
use clap::{CommandFactory, Parser};
use dupes::config::{self, parse_size};
use dupes::core::{self, Progress, Report};
use indicatif::{ProgressBar, ProgressStyle};

use crate::cli::{Cli, ColorChoice, Command};

/// Exit codes: 0 ok, 1 runtime error, 2 usage error (clap), 3 duplicates found with --fail-on-duplicates.
fn main() -> ExitCode {
    let cli = Cli::parse(); // prints help/usage errors itself and exits with 2
    match run(&cli) {
        Ok(code) => code,
        Err(err) => {
            // {:#} prints the whole context chain on one line: "scan failed: could not read …: Access is denied"
            eprintln!("error: {err:#}");
            ExitCode::FAILURE
        }
    }
}

fn run(cli: &Cli) -> anyhow::Result<ExitCode> {
    match &cli.command {
        Command::Completions { shell } => {
            clap_complete::generate(*shell, &mut Cli::command(), "dupes", &mut io::stdout());
            Ok(ExitCode::SUCCESS)
        }
        Command::Scan(args) => {
            let mut cfg = config::load(cli.config.as_deref()).context("loading config")?;
            if let Some(s) = &args.min_size {
                cfg.min_size = parse_size(s)?;
            }
            if args.follow_links {
                cfg.follow_links = true;
            }

            let bar = make_spinner(cli.quiet || cli.json);
            let report = core::find_duplicates(&args.paths, &cfg, &bar).context("scan failed")?;
            bar.0.finish_and_clear();

            let mut out = io::stdout().lock();
            if cli.json {
                serde_json::to_writer_pretty(&mut out, &report)?;
                writeln!(out)?;
            } else {
                print_human(&mut out, &report, use_color(cli.color))?;
            }
            for s in &report.skipped {
                eprintln!("warning: skipped {s}");
            }
            Ok(if args.fail_on_duplicates && !report.groups.is_empty() { ExitCode::from(3) } else { ExitCode::SUCCESS })
        }
    }
}

struct Spinner(ProgressBar);

impl Progress for Spinner {
    fn files_found(&self, n: u64) {
        self.0.set_message(format!("{n} files found"));
    }
    fn hashed(&self, n: u64) {
        self.0.inc(n);
    }
}

fn make_spinner(hidden: bool) -> Spinner {
    // indicatif draws to stderr and hides itself when stderr isn't a terminal.
    let bar = if hidden { ProgressBar::hidden() } else { ProgressBar::new_spinner() };
    if let Ok(style) = ProgressStyle::with_template("{spinner} {msg} · {pos} hashed") {
        bar.set_style(style);
    }
    bar.enable_steady_tick(std::time::Duration::from_millis(120));
    Spinner(bar)
}

fn use_color(choice: ColorChoice) -> bool {
    match choice {
        ColorChoice::Always => true,
        ColorChoice::Never => false,
        ColorChoice::Auto => io::stdout().is_terminal() && std::env::var_os("NO_COLOR").is_none(),
    }
}

fn print_human(out: &mut impl Write, r: &Report, color: bool) -> io::Result<()> {
    let (bold, reset) = if color { ("\x1b[1m", "\x1b[0m") } else { ("", "") };
    for g in &r.groups {
        writeln!(out, "{bold}{} × {} bytes{reset}  {}", g.paths.len(), g.size, &g.hash[..12])?;
        for p in &g.paths {
            writeln!(out, "  {}", p.display())?;
        }
    }
    writeln!(
        out,
        "{} duplicate groups · {} files scanned · {:.1} MiB reclaimable",
        r.groups.len(),
        r.files_scanned,
        r.wasted_bytes as f64 / 1_048_576.0
    )
}
