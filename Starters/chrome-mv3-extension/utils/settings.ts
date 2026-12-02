import { storage } from "wxt/utils/storage";

export const keywordItem = storage.defineItem<string>("sync:keyword", {
  fallback: "privacy",
});

export const highlightColourItem = storage.defineItem<string>("sync:highlightColour", {
  fallback: "#fde047",
});
