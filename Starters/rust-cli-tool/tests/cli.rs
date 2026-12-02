use std::fs;

use assert_cmd::Command;
use predicates::prelude::*;

fn dupes() -> Command {
    // assert_cmd 2.x: if `cargo_bin` is deprecated in your version, use the `cargo_bin_cmd!("dupes")` macro instead.
    Command::cargo_bin("dupes").expect("binary built")
}

#[test]
fn json_output_lists_groups() {
    let dir = tempfile::tempdir().unwrap();
    fs::write(dir.path().join("a"), "same bytes").unwrap();
    fs::write(dir.path().join("b"), "same bytes").unwrap();

    let out = dupes().args(["scan", "--json"]).arg(dir.path()).assert().success().get_output().stdout.clone();
    let v: serde_json::Value = serde_json::from_slice(&out).unwrap();
    assert_eq!(v["groups"].as_array().unwrap().len(), 1);
    assert_eq!(v["wasted_bytes"], 10);
}

#[test]
fn fail_on_duplicates_sets_exit_code_3() {
    let dir = tempfile::tempdir().unwrap();
    fs::write(dir.path().join("a"), "x1").unwrap();
    fs::write(dir.path().join("b"), "x1").unwrap();
    dupes().args(["scan", "--fail-on-duplicates", "--quiet"]).arg(dir.path()).assert().code(3);
}

#[test]
fn missing_path_is_a_runtime_error_on_stderr() {
    dupes()
        .args(["scan", "no/such/folder"])
        .assert()
        .code(1)
        .stdout(predicate::str::is_empty())
        .stderr(predicate::str::contains("path does not exist"));
}

#[test]
fn bad_flag_is_a_usage_error() {
    dupes().args(["scan", "--nope", "."]).assert().code(2);
}

#[test]
fn completions_print_a_script() {
    dupes().args(["completions", "powershell"]).assert().success().stdout(predicate::str::contains("dupes"));
}
