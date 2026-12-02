// @ts-check
(() => {
  // @ts-ignore provided by VS Code inside webviews
  const vscode = acquireVsCodeApi();
  const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

  window.addEventListener("message", (event) => {
    const msg = event.data;
    if (!msg || msg.type !== "stats") return;
    $("file").textContent = msg.file ?? "No file open";
    $("words").textContent = Number(msg.words).toLocaleString("en-GB");
    $("characters").textContent = Number(msg.characters).toLocaleString("en-GB");
    $("lines").textContent = Number(msg.lines).toLocaleString("en-GB");
    $("minutes").textContent = `${Number(msg.minutes)} min`;
  });

  $("refresh").addEventListener("click", () => vscode.postMessage({ type: "refresh" }));
  vscode.postMessage({ type: "ready" });
})();
