import { DiscordSDK, DiscordSDKMock, patchUrlMappings } from "@discord/embedded-app-sdk";

const CLIENT_ID = import.meta.env.VITE_DISCORD_CLIENT_ID as string;

/** True when the page is running inside the Discord iframe (frame_id is added by Discord). */
export const inDiscord = new URLSearchParams(location.search).has("frame_id");

export type Session = {
  accessToken: string;
  instanceId: string;
  user: { id: string; name: string };
};

export async function startDiscord(): Promise<Session> {
  if (!inDiscord) {
    // Local browser preview: the mock answers SDK calls so the UI can be developed outside Discord.
    const mock = new DiscordSDKMock(CLIENT_ID, "mock-guild", "mock-channel", null);
    await mock.ready();
    return { accessToken: "mock-token-for-local-dev", instanceId: mock.instanceId, user: { id: "mock-user", name: "Local tester" } };
  }

  // Map third-party hosts here (also add them as URL Mappings in the Developer Portal).
  // patchUrlMappings([{ prefix: "/cdn", target: "cdn.example.com" }]);
  void patchUrlMappings;

  const sdk = new DiscordSDK(CLIENT_ID);
  await sdk.ready();

  const { code } = await sdk.commands.authorize({
    client_id: CLIENT_ID,
    response_type: "code",
    state: "",
    prompt: "none",
    scope: ["identify", "rpc.activities.write"],
  });

  // Relative URL: goes to the root URL Mapping, i.e. our own server.
  const res = await fetch("/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) throw new Error(`Token exchange failed (${res.status})`);
  const { access_token } = (await res.json()) as { access_token: string };

  const auth = await sdk.commands.authenticate({ access_token });
  if (!auth) throw new Error("Discord authenticate returned nothing");

  return {
    accessToken: access_token,
    instanceId: sdk.instanceId,
    user: { id: auth.user.id, name: auth.user.global_name ?? auth.user.username },
  };
}
