import type { RoomView, ServerMessage } from "../../shared/protocol";
import { startDiscord } from "./discord";
import { connect } from "./net";

const root = document.querySelector<HTMLElement>("#app")!;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}

function render(state: RoomView, me: string, status: string): void {
  const winner = state.players.find((p) => p.id === state.winner);
  const mine = state.players.find((p) => p.id === me)?.taps ?? 0;
  root.innerHTML = `
    <h1>Tap Race · round ${state.round}</h1>
    <p class="status">${esc(status)}</p>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${state.target}" aria-valuenow="${mine}">
      <span style="width:${Math.min(100, (mine / state.target) * 100)}%"></span>
    </div>
    <p>${winner ? `🏆 ${esc(winner.name)} wins!` : `First to ${state.target} taps wins.`}</p>
    <button class="tap" id="tap" ${state.winner ? "disabled" : ""}>TAP</button>
    ${state.winner ? `<button id="again">Play again</button>` : ""}
    <ol>${state.players.map((p) => `<li class="${p.id === me ? "me" : ""}">${esc(p.name)} — ${p.taps}</li>`).join("")}</ol>`;
}

async function main(): Promise<void> {
  const session = await startDiscord();
  let state: RoomView = { round: 1, target: 50, winner: null, players: [] };
  let status = "connecting…";

  const net = connect(
    { type: "hello", accessToken: session.accessToken, instanceId: session.instanceId },
    (msg: ServerMessage) => {
      if (msg.type === "welcome" || msg.type === "state") state = msg.state;
      if (msg.type === "error") status = msg.message;
      render(state, session.user.id, status);
    },
    (s) => {
      status = s;
      render(state, session.user.id, status);
    },
  );

  // One delegated listener survives re-renders.
  root.addEventListener("click", (e) => {
    const id = (e.target as HTMLElement).id;
    if (id === "tap") net.send({ type: "tap" });
    if (id === "again") net.send({ type: "reset" });
  });
}

main().catch((err: unknown) => {
  root.innerHTML = `<p class="status">Could not start: ${esc(err instanceof Error ? err.message : String(err))}</p>`;
});
