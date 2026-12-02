import { useEffect, useState } from "react";
import { highlightColourItem, keywordItem } from "@/utils/settings";

export default function App() {
  const [keyword, setKeyword] = useState("");
  const [colour, setColour] = useState("#fde047");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    keywordItem.getValue().then(setKeyword);
    highlightColourItem.getValue().then(setColour);
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await keywordItem.setValue(keyword.trim().slice(0, 100));
    await highlightColourItem.setValue(colour);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  return (
    <main style={{ width: "auto", maxWidth: 480 }}>
      <h1>Word Spotter options</h1>
      <form onSubmit={save} style={{ display: "grid", gap: 12 }}>
        <label>
          Keyword to spot
          <br />
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} maxLength={100} required />
        </label>
        <label>
          Highlight colour <input type="color" value={colour} onChange={(e) => setColour(e.target.value)} />
        </label>
        <button type="submit">Save</button>
        {saved && <p role="status">Saved. Syncs to your other browsers signed in to the same account.</p>}
      </form>
    </main>
  );
}
