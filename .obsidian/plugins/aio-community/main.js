// All-in-One Community
// - Graph view and New tab: a glowing "Join the Discord" badge in the corner.
// - Every note: a small "Suggest a fix" button that copies the note's name and opens the Discord,
//   so readers can report mistakes or ideas so fixes can reach everyone's copy.
// - Update notice: once or twice a day, asks GitHub for the vault's latest release and, if it is newer than
//   this copy (VERSION.txt), shows a notice with a download link. It only reads; it never changes any file
//   in the vault. Turn it off in Settings -> All-in-One Community.
// The invite link lives in this plugin's settings (Settings -> All-in-One Community) or in data.json.
const { Plugin, PluginSettingTab, Setting, Notice, requestUrl } = require("obsidian");

const PLACEHOLDER = "YOUR_DISCORD_INVITE_LINK";
const DEFAULTS = { discordInvite: PLACEHOLDER, showOnGraph: true, showOnNewTab: true, showFeedbackButton: true, feedbackChannel: "#vault-feedback",
  checkForUpdates: true, updateRepo: "all-in-one-vault/all-in-one", lastUpdateCheck: 0, skippedVersion: "" };
const CHECK_EVERY_MS = 12 * 60 * 60 * 1000;

// "v1.10" -> [1, 10]; compares part by part so v1.10 is newer than v1.9.
function parseVersion(v) {
  const m = String(v || "").match(/v?(\d+(?:\.\d+)*)/i);
  return m ? m[1].split(".").map(Number) : null;
}
function isNewer(remote, local) {
  const a = parseVersion(remote), b = parseVersion(local);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0, y = b[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

module.exports = class AioCommunity extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new AioCommunitySettings(this.app, this));
    const refresh = () => window.setTimeout(() => this.decorateAll(), 60);
    this.app.workspace.onLayoutReady(refresh);
    this.registerEvent(this.app.workspace.on("layout-change", refresh));
    this.registerEvent(this.app.workspace.on("active-leaf-change", refresh));
    this.registerEvent(this.app.workspace.on("file-open", refresh));
    this.addCommand({ id: "open-discord", name: "Open the community Discord", callback: () => this.openDiscord() });
    this.addCommand({ id: "check-for-updates", name: "Check for a new version of the vault", callback: () => this.checkForUpdates(true) });
    this.app.workspace.onLayoutReady(() => {
      this.updateTimer = window.setTimeout(() => this.checkForUpdates(false), 8000);
    });
  }

  async localVersion() {
    for (const path of ["VERSION.txt", "Notes/.tools/VERSION"]) {
      try {
        const text = await this.app.vault.adapter.read(path);
        const m = text.match(/v\d+(?:\.\d+)*/i);
        if (m) return m[0];
      } catch (e) { /* file not in this copy */ }
    }
    return "";
  }

  // manual = run from the command palette: ignores the once-a-day limit and "skip", and always reports back.
  async checkForUpdates(manual) {
    if (!manual && (!this.settings.checkForUpdates || Date.now() - (this.settings.lastUpdateCheck || 0) < CHECK_EVERY_MS)) return;
    const local = await this.localVersion();
    if (!local) { if (manual) new Notice("Can't tell which version this copy is (VERSION.txt is missing)."); return; }
    let release;
    try {
      const res = await requestUrl({ url: `https://api.github.com/repos/${this.settings.updateRepo}/releases/latest`,
        headers: { Accept: "application/vnd.github+json" }, throw: false });
      if (res.status !== 200) throw new Error(`GitHub answered ${res.status}`);
      release = res.json;
    } catch (e) {
      if (manual) new Notice(`Couldn't check for updates: ${e.message || e}`);
      return;   // offline or rate-limited: try again next time Obsidian opens
    }
    this.settings.lastUpdateCheck = Date.now();
    await this.saveData(this.settings);
    const latest = release && release.tag_name;
    if (!latest || !isNewer(latest, local)) {
      if (manual) new Notice(`You have the latest version (${local}).`);
      return;
    }
    if (!manual && this.settings.skippedVersion === latest) return;
    this.showUpdateNotice(local, latest, release.html_url || `https://github.com/${this.settings.updateRepo}/releases/latest`);
  }

  showUpdateNotice(local, latest, url) {
    const frag = createFragment((f) => {
      f.createEl("div", { cls: "aio-update-title", text: `All-in-One ${latest} is out` });
      f.createEl("div", { cls: "aio-update-body", text: `You have ${local}. Download the new zip, then copy your My Notes folder into it (Start Here → Updating).` });
      const row = f.createDiv({ cls: "aio-update-actions" });
      const get = row.createEl("button", { cls: "mod-cta", text: "See what's new" });
      const skip = row.createEl("button", { text: "Skip this version" });
      get.addEventListener("click", () => { window.open(url, "_blank"); notice.hide(); });
      skip.addEventListener("click", async () => { this.settings.skippedVersion = latest; await this.saveData(this.settings); notice.hide(); });
    });
    const notice = new Notice(frag, 0);   // stays until clicked
    if (notice.noticeEl) notice.noticeEl.addClass("aio-update-notice");
  }

  hasInvite() {
    const v = (this.settings.discordInvite || "").trim();
    return v && v !== PLACEHOLDER && /^https?:\/\//i.test(v);
  }

  inviteLabel() {
    if (!this.hasInvite()) return "Discord";
    return this.settings.discordInvite.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  }

  openDiscord(copyText) {
    if (copyText && navigator.clipboard) navigator.clipboard.writeText(copyText).catch(() => {});
    if (!this.hasInvite()) {
      new Notice("The Discord invite link hasn't been set yet (Settings → All-in-One Community).");
      return;
    }
    window.open(this.settings.discordInvite, "_blank");
  }

  decorateAll() {
    for (const leaf of this.app.workspace.getLeavesOfType("graph")) this.badge(leaf, this.settings.showOnGraph, "aio-discord-graph");
    for (const leaf of this.app.workspace.getLeavesOfType("empty")) this.badge(leaf, this.settings.showOnNewTab, "aio-discord-newtab");
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) this.feedback(leaf);
  }

  badge(leaf, enabled, cls) {
    const host = leaf.view && leaf.view.containerEl && leaf.view.containerEl.querySelector(".view-content");
    if (!host) return;
    let el = host.querySelector(":scope > .aio-discord-badge");
    if (!enabled) { if (el) el.remove(); return; }
    if (!el) {
      el = host.createEl("a", { cls: `aio-discord-badge ${cls}`, attr: { "aria-label": "Join the community Discord", href: "#" } });
      el.createSpan({ cls: "aio-discord-dot" });
      const text = el.createSpan({ cls: "aio-discord-text" });
      text.createSpan({ cls: "aio-discord-kicker", text: "JOIN THE COMMUNITY" });
      text.createSpan({ cls: "aio-discord-label" });
      el.addEventListener("click", (e) => { e.preventDefault(); this.openDiscord(); });
    }
    el.querySelector(".aio-discord-label").setText(this.hasInvite() ? this.inviteLabel() : "Discord · link coming soon");
  }

  feedback(leaf) {
    const view = leaf.view;
    const host = view && view.containerEl && view.containerEl.querySelector(".view-content");
    if (!host) return;
    let el = host.querySelector(":scope > .aio-feedback");
    const file = view.file;
    const skip = !file || ["Home", "Start Here"].includes(file.basename);
    if (!this.settings.showFeedbackButton || skip) { if (el) el.remove(); return; }
    if (!el) {
      el = host.createEl("button", { cls: "aio-feedback", attr: { "aria-label": "Report a mistake or suggest a note on Discord" } });
      el.setText("💬 Suggest a fix");
      el.addEventListener("click", () => {
        const f = view.file;
        const name = f ? f.basename : "this note";
        this.openDiscord(`Note: ${name}\nWhat's wrong or missing: `);
        new Notice(`Copied "${name}". Paste it in ${this.settings.feedbackChannel} with your suggestion.`, 6000);
      });
    }
  }

  onunload() {
    if (this.updateTimer) window.clearTimeout(this.updateTimer);
    document.querySelectorAll(".aio-discord-badge, .aio-feedback").forEach((n) => n.remove());
  }

  async saveSettings() {
    await this.saveData(this.settings);
    this.decorateAll();
  }
};

class AioCommunitySettings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "All-in-One Community" });
    new Setting(containerEl).setName("Discord invite link").setDesc("Full link, e.g. https://discord.gg/abc123")
      .addText((t) => t.setPlaceholder("https://discord.gg/…").setValue(this.plugin.settings.discordInvite === PLACEHOLDER ? "" : this.plugin.settings.discordInvite)
        .onChange(async (v) => { this.plugin.settings.discordInvite = v.trim() || PLACEHOLDER; await this.plugin.saveSettings(); }));
    new Setting(containerEl).setName("Feedback channel name").setDesc("Shown in the 'Suggest a fix' message")
      .addText((t) => t.setValue(this.plugin.settings.feedbackChannel).onChange(async (v) => { this.plugin.settings.feedbackChannel = v || "#vault-feedback"; await this.plugin.saveSettings(); }));
    for (const [key, name] of [["showOnGraph", "Show the Discord badge on the graph"], ["showOnNewTab", "Show the Discord badge on new tabs"], ["showFeedbackButton", "Show 'Suggest a fix' on notes"]]) {
      new Setting(containerEl).setName(name).addToggle((t) => t.setValue(this.plugin.settings[key]).onChange(async (v) => { this.plugin.settings[key] = v; await this.plugin.saveSettings(); }));
    }
    new Setting(containerEl).setName("Tell me when a new version is out")
      .setDesc("Up to twice a day, asks GitHub for the latest release of the vault. Nothing about you or your notes is sent, and no files are changed.")
      .addToggle((t) => t.setValue(this.plugin.settings.checkForUpdates).onChange(async (v) => { this.plugin.settings.checkForUpdates = v; await this.plugin.saveSettings(); }))
      .addButton((b) => b.setButtonText("Check now").onClick(() => this.plugin.checkForUpdates(true)));
  }
}
