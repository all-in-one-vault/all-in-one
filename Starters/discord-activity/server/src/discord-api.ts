const API = "https://discord.com/api/v10";

export type DiscordUser = { id: string; username: string; global_name?: string | null };

/** The pieces of the Discord REST API the server needs. An interface so tests can fake it. */
export interface DiscordApi {
  exchangeCode(code: string): Promise<string | null>;
  getUser(accessToken: string): Promise<DiscordUser | null>;
  instanceHasUser(instanceId: string, userId: string): Promise<boolean>;
}

export function createDiscordApi(cfg: { clientId: string; clientSecret: string; botToken: string }): DiscordApi {
  return {
    async exchangeCode(code) {
      const res = await fetch(`${API}/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          grant_type: "authorization_code",
          code,
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { access_token?: unknown };
      return typeof body.access_token === "string" ? body.access_token : null;
    },

    async getUser(accessToken) {
      const res = await fetch(`${API}/users/@me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return null;
      return (await res.json()) as DiscordUser;
    },

    // Get Application Activity Instance: confirms the instance exists and lists its users.
    async instanceHasUser(instanceId, userId) {
      const res = await fetch(`${API}/applications/${cfg.clientId}/activity-instances/${encodeURIComponent(instanceId)}`, {
        headers: { Authorization: `Bot ${cfg.botToken}` },
        signal: AbortSignal.timeout(5_000),
      });
      if (!res.ok) return false;
      const body = (await res.json()) as { users?: unknown };
      return Array.isArray(body.users) && body.users.includes(userId);
    },
  };
}
