import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { isBackgroundRequest } from "@/utils/messages";
import { badgeText } from "@/utils/text";

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(({ reason }) => {
    if (reason === "install") void browser.runtime.openOptionsPage();
  });

  browser.runtime.onMessage.addListener((message: unknown, sender) => {
    if (sender.id !== browser.runtime.id) return; // only our own extension
    if (!isBackgroundRequest(message)) return;
    const tabId = sender.tab?.id;
    if (tabId === undefined) return;
    void browser.action.setBadgeBackgroundColor({ tabId, color: "#2563eb" });
    void browser.action.setBadgeText({ tabId, text: badgeText(message.matches) });
  });
});
