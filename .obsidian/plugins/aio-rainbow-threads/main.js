// All-in-One Rainbow Threads v2
// Re-colours the links in Obsidian's core graph view (global + local) so sections glow in their own colour:
//  - a link inside one section takes that section's colour at full strength;
//  - a link between two sections takes the source section's colour, a little softer;
//  - a link to a hub (white colour group: Home, MOCs, guides) or to a note with no section fades back,
//    so hundreds of hub "spokes" don't turn the middle of the graph into a white hairball;
//  - a link with no section colour on either end becomes soft violet instead of white.
// Hovering a note still lights its links up as normal (we only dim links that aren't highlighted).
// Uses Obsidian's internal graph renderer (not a public API); if an update changes it, the plugin
// simply does nothing and the graph falls back to normal.
const { Plugin } = require("obsidian");

const WHITE = 0xffffff;
const NEUTRAL = 0x9d8cff;       // soft violet for links with no section on either end
const HUB_ALPHA = 0.07;         // links touching a hub / unsectioned note
const CROSS_ALPHA = 0.16;       // links between two different sections
const HIGHLIGHT_MIN = 0.5;      // above this alpha Obsidian is highlighting the link: leave it alone
const ORIGINAL = Symbol("aioOriginalRender");

module.exports = class RainbowThreads extends Plugin {
  async onload() {
    this.proto = null;
    this.groupColours = new Set();
    await this.loadGroupColours();
    const plugin = this;
    this.style = (link) => plugin.styleLink(link);
    this.app.workspace.onLayoutReady(() => this.trySoon());
    this.registerEvent(this.app.workspace.on("layout-change", () => this.trySoon()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.trySoon()));
    // Graph links can be created well after the view opens; keep checking cheaply until patched,
    // and re-read the colour groups now and then in case they were edited in the graph settings.
    this.registerInterval(window.setInterval(() => this.tryPatch(), 2500));
    this.registerInterval(window.setInterval(() => this.loadGroupColours(), 30000));
  }

  async loadGroupColours() {
    try {
      const path = this.app.vault.configDir + "/graph.json";
      const raw = await this.app.vault.adapter.read(path);
      const groups = JSON.parse(raw).colorGroups || [];
      this.groupColours = new Set(groups.map((g) => g && g.color && g.color.rgb).filter((v) => typeof v === "number"));
    } catch (e) {
      /* keep the last good set */
    }
  }

  // A node's section colour, or null for hubs (white) and notes outside every colour group.
  sectionColour(node) {
    const rgb = node && node.color ? node.color.rgb : null;
    if (rgb == null || rgb === WHITE) return null;
    if (this.groupColours.size && !this.groupColours.has(rgb)) return null;
    return rgb;
  }

  styleLink(link) {
    const line = link.line;
    if (!line) return;
    const a = this.sectionColour(link.source);
    const b = this.sectionColour(link.target);
    const highlighted = typeof line.alpha === "number" && line.alpha > HIGHLIGHT_MIN;

    if (a != null && b != null) {
      line.tint = a;
      if (a !== b && !highlighted) line.alpha = Math.min(line.alpha, CROSS_ALPHA);
    } else if (a != null || b != null) {
      line.tint = a != null ? a : b;
      if (!highlighted) line.alpha = Math.min(line.alpha, HUB_ALPHA);
    } else {
      line.tint = NEUTRAL;
      if (!highlighted) line.alpha = Math.min(line.alpha, HUB_ALPHA);
    }
  }

  trySoon() {
    [250, 1000, 2500].forEach((ms) => window.setTimeout(() => this.tryPatch(), ms));
  }

  graphLeaves() {
    const ws = this.app.workspace;
    return ws.getLeavesOfType("graph").concat(ws.getLeavesOfType("localgraph"));
  }

  tryPatch() {
    if (this.proto) return;
    for (const leaf of this.graphLeaves()) {
      try {
        const renderer = leaf.view && leaf.view.renderer;
        const sample = renderer && renderer.links && renderer.links[0];
        if (!sample) continue;
        const proto = Object.getPrototypeOf(sample);
        if (typeof proto.render !== "function") continue;
        if (!proto[ORIGINAL]) {
          const original = proto.render;
          const style = this.style;
          proto[ORIGINAL] = original;
          proto.render = function () {
            const result = original.apply(this, arguments);
            try { style(this); } catch (e) { /* never break the graph */ }
            return result;
          };
        }
        this.proto = proto;
        if (typeof renderer.changed === "function") renderer.changed();
        return;
      } catch (e) {
        console.warn("[aio-rainbow-threads] could not patch graph", e);
      }
    }
  }

  onunload() {
    if (this.proto && this.proto[ORIGINAL]) {
      this.proto.render = this.proto[ORIGINAL];
      delete this.proto[ORIGINAL];
    }
    for (const leaf of this.graphLeaves()) {
      const r = leaf.view && leaf.view.renderer;
      if (r && typeof r.changed === "function") r.changed();
    }
  }
};
