import { browser } from "wxt/browser";
import { defineContentScript } from "wxt/utils/define-content-script";
import { highlightColourItem } from "@/utils/settings";
import { type BackgroundRequest, type CountResult, isContentRequest } from "@/utils/messages";
import { countMatches, countWords, keywordRegex } from "@/utils/text";

const MARK_ATTR = "data-word-spotter";

export default defineContentScript({
  registration: "runtime",
  main() {
    // The popup may inject us more than once per page; only wire up once.
    const w = window as typeof window & { __wordSpotter?: boolean };
    if (w.__wordSpotter) return;
    w.__wordSpotter = true;

    browser.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
      if (!isContentRequest(message)) return;

      if (message.type === "count") {
        const text = document.body?.innerText ?? "";
        const result: CountResult = { words: countWords(text), matches: countMatches(text, message.keyword) };
        void browser.runtime.sendMessage({ type: "badge", matches: result.matches } satisfies BackgroundRequest);
        sendResponse(result);
        return;
      }

      if (message.type === "highlight") {
        clearMarks();
        highlightColourItem.getValue().then((colour) => {
          sendResponse({ marked: highlight(message.keyword, colour) });
        });
        return true; // async sendResponse
      }

      clearMarks();
      sendResponse({ marked: 0 });
    });
  },
});

function highlight(keyword: string, colour: string): number {
  const re = keywordRegex(keyword);
  if (!re || !document.body) return 0;

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || parent.closest(`script,style,noscript,textarea,input,[contenteditable],[${MARK_ATTR}]`)) {
        return NodeFilter.FILTER_REJECT;
      }
      re.lastIndex = 0;
      return re.test(node.nodeValue ?? "") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });

  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  let count = 0;
  for (const node of nodes) {
    const text = node.nodeValue ?? "";
    const frag = document.createDocumentFragment();
    let last = 0;
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const start = m.index ?? 0;
      frag.append(text.slice(last, start));
      const mark = document.createElement("mark");
      mark.setAttribute(MARK_ATTR, "");
      mark.style.backgroundColor = colour;
      mark.textContent = m[0]; // textContent, never innerHTML
      frag.append(mark);
      last = start + m[0].length;
      count++;
    }
    frag.append(text.slice(last));
    node.replaceWith(frag);
  }
  return count;
}

function clearMarks(): void {
  for (const mark of document.querySelectorAll(`mark[${MARK_ATTR}]`)) {
    mark.replaceWith(document.createTextNode(mark.textContent ?? ""));
  }
  document.body?.normalize();
}
