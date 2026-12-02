import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: ({ browser }) => ({
    name: "Word Spotter",
    description: "Count words and spot a keyword on any page.",
    permissions: ["activeTab", "scripting", "storage"],
    action: { default_title: "Word Spotter" },
    ...(browser === "firefox"
      ? {
          browser_specific_settings: {
            gecko: {
              id: "word-spotter@example.com",
              strict_min_version: "140.0", // first version with data_collection_permissions
              // Firefox asks every new extension to declare data collection; "none" = collects nothing.
              data_collection_permissions: { required: ["none"] },
            },
            gecko_android: { strict_min_version: "142.0" }, // Android got the key in 142
          },
        }
      : {}),
  }),
});
