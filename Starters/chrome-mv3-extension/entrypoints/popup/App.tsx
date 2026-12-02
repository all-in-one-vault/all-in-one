import { useEffect, useState } from "react";
import { browser } from "wxt/browser";
import type { ContentRequest, CountResult } from "@/utils/messages";
import { keywordItem } from "@/utils/settings";

async function activeTabId(): Promise<number> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error("No active tab");
  return tab.id;
}

async function ensureContentScript(tabId: number): Promise<void> {
  // activeTab grants temporary access to this tab because the user clicked our icon.
  await browser.scripting.executeScript({ target: { tabId }, files: ["/content-scripts/content.js"] });
}

async function send<T>(tabId: number, msg: ContentRequest): Promise<T> {
  return (await browser.tabs.sendMessage(tabId, msg)) as T;
}

export default function App() {
  const [keyword, setKeyword] = useState("");
  const [stats, setStats] = useState<CountResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tabId, setTabId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const kw = await keywordItem.getValue();
        const id = await activeTabId();
        await ensureContentScript(id);
        const result = await send<CountResult>(id, { type: "count", keyword: kw });
        if (!cancelled) {
          setKeyword(kw);
          setTabId(id);
          setStats(result);
        }
      } catch {
        if (!cancelled) setError("This page can't be read (browser pages, the store and PDFs are blocked).");
      }
    })();
    const unwatch = keywordItem.watch((kw) => setKeyword(kw ?? ""));
    return () => {
      cancelled = true;
      unwatch();
    };
  }, []);

  return (
    <main>
      <h1>Word Spotter</h1>
      {error ? (
        <p className="error">{error}</p>
      ) : (
        <>
          <div className="stats" aria-live="polite">
            <div className="stat">
              <b>{stats?.words ?? "…"}</b>words
            </div>
            <div className="stat">
              <b>{stats?.matches ?? "…"}</b>“{keyword}”
            </div>
          </div>
          <div className="row">
            <button type="button" disabled={tabId === null} onClick={() => tabId !== null && send(tabId, { type: "highlight", keyword })}>
              Highlight
            </button>
            <button type="button" disabled={tabId === null} onClick={() => tabId !== null && send(tabId, { type: "clear" })}>
              Clear
            </button>
          </div>
        </>
      )}
      <a href="#" onClick={(e) => (e.preventDefault(), void browser.runtime.openOptionsPage())}>
        Change keyword
      </a>
    </main>
  );
}
