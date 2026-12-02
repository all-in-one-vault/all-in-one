---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, support]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "A one-person support system for a paid Windows utility: channels and response targets, triage tags, saved replies, refund rules and fees by channel (Paddle, Polar, Stripe MP, Stripe direct, Dodo, Gumroad, Steam, Microsoft Store, itch.io), the chargeback lifecycle, fraud (card testing, key resellers, friendly fraud), and a C# refund/dispute webhook that revokes licences."
use-when: ["setting up support email and saved replies", "handling a refund request on any channel", "responding to a chargeback or dispute", "spotting card-testing or stolen-card purchases", "revoking a licence automatically on refund", "handling shared or leaked keys"]
stack: [csharp, aspnet-core, polar, paddle, stripe, steam, microsoft-store]
level: intermediate
verified: 2026-11-28
---

# Customer Support and Refunds Playbook

> [!summary] TL;DR
> - **One inbox, saved replies, first reply within 1 business day**; **48 h is a hard limit** on MoR escalations (Polar expects it; Stripe MP may refund without you).
> - **Refund within 30 days without arguing.** A dispute costs more: Stripe direct **£20** (UK account; **$15** on a US account), Polar **$15**, Stripe MP **$15**, Dodo **$30** — and disputes count against your account; refunds don't (Polar targets **under 0.4%** chargebacks). Stripe UK adds another **£20 "countered" fee** if you respond to a dispute (refunded if you win; confirmed 2026-11-28).
> - **Each channel owns its refunds:** Steam (14 days / under 2 hours) and Microsoft (Store commerce) for theirs; the MoR or you for direct sales.
> - Wire **refund and dispute webhooks to revoke the licence**; the app drops to Free on its next refresh and keeps the user's data.
> - Watch for **card testing** (many tiny failed payments), **stolen-card key buys** and **grey-market key resale**; rate-limit checkout and activations.
> - Every repeated ticket is a product bug or an FAQ gap.

## Use this note when

- You're preparing support before launch.
- A refund request, dispute or fraud pattern arrives.
- You're writing the webhook code that keeps licences in sync with payments.

Read instead:
- Refund policy wording and UK/EU cancellation law (and the US position) → [[Legal and Ops for Indie Software]].
- Licence mechanics, activation limits → [[Licensing and Anti-Piracy]].
- Channel rules and fees → [[Where to Sell Desktop Software]] and [[Payment Providers Compared - Fees Table]].
- Bug reports and crash dumps → [[Bug Triage Repro and Crash Dumps]].

A one-person support system for a paid Windows utility: channels, response targets, triage, copy-paste replies, and refund/chargeback handling by channel. The policy side is in [[Legal and Ops for Indie Software]], licence mechanics in [[Licensing and Anti-Piracy]], and channel rules in [[Where to Sell Desktop Software]].

> Not legal advice. The refund rights summarised here come from official pages; check them for your situation.

## Channels and targets

| Channel | Used for | Target first response |
|---|---|---|
| support@ email (shared inbox / helpdesk) | Billing, licences, private issues | 1 business day. **Under 48 h is a hard limit** when an MoR has escalated a ticket (Polar expects replies to its support threads within 48 h; Stripe MP may refund without you after 48 h) |
| Discord `#support` | Quick how-to, community help | Best effort; pin the FAQ |
| GitHub issues / Discord `#bugs` | Reproducible bugs | Acknowledge in 2–3 days |
| Steam discussions | Steam buyers | Check twice a week; pin a "Read first" thread |
| Microsoft Store reviews | Public feedback | Reply to negative reviews politely (Partner Center supports review responses) |

Put the support email in: the app's About screen, the receipt/licence email, the website footer, the MoR dashboard (Stripe MP sends escalations to it), and Steam/Store listings.

## Triage tags

`licence-lost` · `activation-limit` · `install/smartscreen` · `antivirus-false-positive` · `anti-cheat` · `bug` · `feature-request` · `refund` · `chargeback` · `billing-other` · `security` (apps holding user data: handle first)

Each week, count the tags. The top tag tells you what to fix in the app or the FAQ.

## Saved replies (edit to taste)

**Lost licence key**
> Hi <name>, no problem. Your key for <product> is: `<key>` (bought <date>, order <id>). To activate: open <App> → Settings → Licence → paste the key. It works on up to 3 PCs. Keep this email somewhere safe. If anything doesn't work, just reply here.

**Activation limit reached**
> Hi <name>, your key is active on 3 PCs (<names / last seen>). I've freed all slots, so you can activate on your current PC now. In future you can free a slot yourself with Settings → Licence → "Deactivate this PC" before reinstalling Windows.

**SmartScreen / "Windows protected your PC"**
> That warning appears for newer apps while Windows builds up reputation for our signing certificate. The installer is signed by <publisher name>. You can check the signature (right-click → Properties → Digital Signatures) and the SHA-256 hash on <site>/download. Click "More info" → "Run anyway". Or install from the Microsoft Store, which doesn't show this warning: <link>.

**Antivirus false positive**
> Thanks for flagging it. <App> is signed and doesn't inject into other processes, but some antivirus tools flag small new apps by behaviour. I've submitted the file to <vendor> as a false positive. Meanwhile, the hash of the official build is <hash>. Only download from <site>, Steam or the Microsoft Store.

**Anti-cheat question (gaming tray tool, e.g. an audio switcher or overlay)**
> <App> changes your audio routing through the same Windows interfaces as the Sound settings page. It doesn't read or modify game memory or files. I can't guarantee any specific anti-cheat's policy, but it doesn't do the things anti-cheat looks for. If you'd rather be cautious in a particular game, set that game's rule to "off".

**Bug report: ask for details**
> Thanks! Could you send: Windows version (Win+R → winver), the hardware involved (GPU + driver, audio device, monitors — whatever applies), <App> version (About screen), and the log from <path> (Help → Open logs folder)? A short clip helps a lot too.

**Feature request**
> Great idea, I've added it to the roadmap board (<link>) so others can vote. I'll update the card when it ships.

**Refund request (direct/MoR sale)**
> Hi <name>, sorry it wasn't a fit. I've issued a full refund for order <id>; it usually shows on your statement within a few business days, depending on your bank. Your licence has been deactivated, and the free version keeps working. If you have a moment, what didn't work for you? It helps me improve the app.

**Refund request (Steam purchase)**
> Steam handles refunds for Steam purchases. Use help.steampowered.com → Purchases → <App>. Steam's standard rule is within 14 days and under 2 hours of use. If you're outside that, Valve may still review it.

**Refund request (Microsoft Store purchase via Microsoft commerce)**
> Purchases made through the Microsoft Store are refunded by Microsoft. Use your Microsoft account order history to request it. *(If you used your own commerce, handle it as a direct sale.)*

**Data app (notes, journal, encrypted files): "My notes won't open / sync"** (tag `security`, priority)
> I'm sorry, that's stressful. Important: your notes are end-to-end encrypted, so I can't see them or reset your encryption passphrase; that's what keeps them private. Let's check: <steps: passphrase and keyboard layout, the local backup folder, the last export, sync status on another device>. Your notes open regardless of licence status.

**Subscription app: "Cancel my subscription"** (written to meet UK DMCC subscription rules, reported for January 2027; also fits US state automatic-renewal laws and EU cancellation-button rules)
> Hi <name>, done — your <App> Pro subscription is cancelled and won't renew on <date>. Pro stays active until then, and after that the app drops to Free. Your notes stay on your PC and keep opening; nothing is deleted. You can also cancel yourself any time in <App> → Account → Billing or from the link in your receipt. If you renewed in the last 14 days and would like a refund, just reply "refund".

**"I was charged and don't recognise it"**
> Hi <name>, the charge of <amount> on <date> shows as "<descriptor>" and is for <App> Pro, bought with <email>. If you didn't make it, reply and I'll refund it straight away and cancel the licence — that's faster than going through your bank.

**"It doesn't work on my setup" (statutory rights angle)**
> Thanks for the details. I'll try a fix first; if I can't get it working on your setup within <a week>, I'll refund you in full. *(UK: under the Consumer Rights Act 2015 digital content must be of satisfactory quality, fit for purpose and as described; the first remedy is repair or replacement, then a price reduction or refund. EU: the Digital Content Directive gives a similar order — bring it into conformity first, then a price reduction or ending the contract. US: no equivalent federal remedy; your refund policy and any state implied-warranty rules apply. **Not re-checked** this pass.)*

## Refund policy by channel

| Channel | Who refunds | Rules | Effect on licence |
|---|---|---|---|
| **Your site via Paddle** | Paddle (you can trigger it) | EU/UK buyers have a 14-day withdrawal right under Paddle's consumer terms, lost once they start using the product after agreeing to immediate supply. Your own 30-day policy goes on top | Your webhook handler should mark the licence refunded |
| **Polar** | You (dashboard/API), or Polar to prevent chargebacks | **Fees not returned.** For one-time purchases you choose `revoke_benefits` (preselected in the dashboard, `false` by default in the API). Subscription refunds don't revoke benefits; cancel the subscription | Revoke the key if appropriate |
| **Stripe Managed Payments** | You, or Stripe (within **60 days** in some cases) | Refunds include the tax the customer paid. In some places Stripe still remits the original tax, so your balance drops by that amount | Listen for refund events |
| **Gumroad** | You | Help pages conflict on fee refunds (*unverified*) | Disable the key via the API |
| **Steam** | Valve | 14 days / under 2 hours; Valve may consider exceptions | Steam removes the licence |
| **Microsoft Store (MS commerce)** | Microsoft | Microsoft's policy | Store handles it |
| **itch.io** | itch.io on your behalf | Deducted from a pending or future payout | Manual |
| **Stripe direct** | You | Original fees not returned; for UK/EU buyers the 14-day cancellation rules apply to you as the seller; for US buyers your posted policy applies | Manual/webhook |

**Default stance:** refund within 30 days without arguing. It's cheaper than a dispute (Stripe direct £20 UK / $15 US, Polar $15, Stripe MP $15) and protects your MoR standing (Polar's chargeback target is under 0.4%). On Stripe direct, responding to a dispute adds a second **£20 countered fee**, refunded only if you win (confirmed 2026-11-28).

When to say no, politely:
- Repeat refund-and-rebuy cycles.
- Requests long after the window, *unless* the app broke for them (then refund anyway).
- Steam purchases (point them to Steam).

## Chargebacks

1. You get a dispute notice (MoR email or dashboard).
2. With an MoR, **the MoR fights it or accepts it.** Stripe MP decides and submits evidence itself; Polar charges $15 regardless of outcome.
3. Revoke the licence linked to the order (status `revoked`; the next app refresh drops it to Free).
4. Look for a pattern (stolen cards buying many keys). Rate-limit activations and block the email/domain if needed.
5. Don't contact the cardholder aggressively. Many disputes are "I didn't recognise the charge". Make the **statement descriptor** recognisable (Stripe MP shows `LINK.COM* <descriptor>`, so set a clear descriptor).

## Refund and dispute costs by provider

| Provider | Refund fee | Fees returned on refund? | Dispute fee | Who fights disputes |
|---|---|---|---|---|
| Paddle | Not listed (**unverified**) | Not listed | Not listed on pricing page (**unverified**); re-checked 2026-11-28: chargeback handling is listed as included in 5% + 50¢, no separate fee stated | Paddle (MoR) |
| Polar | None stated | **No** | **$15**, win or lose | Polar |
| Stripe Managed Payments | None stated | Processing fees not returned (**not re-checked**) | **$15** per dispute received | Stripe decides and submits evidence |
| Stripe direct (UK) | None | **No** | **£20**, plus **£20 countered fee** if you respond (refunded if you win; confirmed 2026-11-28) | You submit evidence |
| Dodo Payments | **$1 per refund** | Original fee not reversed (competitor source) | **$30** (Visa RDR $18; Ethoca alert $27; deflection $15) | Dodo |
| Gumroad | — | Help pages conflict (**unverified**) | Not listed | Gumroad |
| Creem | Not stated | Not stated | Not stated | Creem says it handles them |
| Steam / Microsoft Store / itch.io | Handled by the store | n/a | n/a | The store |

Rule of thumb: on a £5.99 product, one dispute fee costs more than the sale. Refund early, and make your statement descriptor recognisable.

## The chargeback lifecycle (direct or MoR)

1. **Buyer disputes** with their bank (reasons: "fraud / not authorised", "product not received", "not as described", "subscription cancelled").
2. **Provider notifies** you (email + webhook, e.g. Stripe `charge.dispute.created`). Funds and the dispute fee are pulled.
3. **Evidence window** (days to a few weeks, set by the card network; **exact windows not researched**). With an MoR, the MoR decides whether to fight. Selling direct, you upload evidence:
   - order and receipt, customer email and IP, licence activation log (machine names, first/last seen), proof of delivery (download/activation timestamps), your refund policy and the buyer's acceptance, any support emails.
4. **Bank decides.** Win: funds return (the fee usually doesn't). Lose: funds gone.
5. **Your action either way:** revoke the licence linked to the order; if fraud, block the email/card fingerprint and look for related orders.

Card-network monitoring programmes flag merchants with high dispute ratios (around 1% is a common danger line; Visa and Mastercard changed their programmes in 2025 — **unverified details**). An MoR shields you, but it will also close your account if your product attracts disputes.

## Fraud patterns and fixes

| Pattern | Signs | Fix |
|---|---|---|
| **Card testing** | Bursts of small failed payments, random emails, same IP range | Provider's fraud tools/CAPTCHA on checkout (MoRs usually include this); rate-limit any endpoint that creates a checkout |
| **Stolen cards buying keys to resell** | Several orders in minutes, different cards, same IP or email pattern; keys activated in another country | Delay key delivery for risky orders if your MoR flags them; revoke on dispute; limit orders per email |
| **Grey-market key resale** | Your keys sold on key-reseller sites; activations from many countries | Per-order activation logs; revoke resold keys bought with stolen cards; don't sell bulk keys cheaply |
| **Friendly fraud** | Buyer disputes instead of asking for a refund ("didn't recognise the charge") | Clear descriptor, receipt email that names the app, visible refund link |
| **Refund abuse** | Refund-and-rebuy cycles, or refund after a long time using it | Politely decline after the first time; note it on the customer record |
| **Key sharing** | One key on many PCs | Activation limit stops it (below) |

## Code: refund/dispute webhook that revokes licences

Not run — check before use. ASP.NET Core minimal API fragment for the licence server in [[Licensing and Anti-Piracy]]. It verifies a **Standard Webhooks** signature (used by Polar) and marks the licence refunded. Check the exact event names and payload fields in your provider's docs, and whether its secret must be base64-decoded or used as raw bytes.

```csharp
// RefundWebhooks.cs
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Data.Sqlite;

public static class RefundWebhooks
{
    public static void Map(WebApplication app, string connectionString)
    {
        // Secret from the provider dashboard, e.g. "whsec_YOUR_SECRET" — env var, never in code.
        var secret = Environment.GetEnvironmentVariable("POLAR_WEBHOOK_SECRET")!;

        app.MapPost("/webhooks/polar", async (HttpRequest http) =>
        {
            using var reader = new StreamReader(http.Body);
            var raw = await reader.ReadToEndAsync();
            if (!VerifyStandardWebhook(http.Headers, raw, secret, TimeSpan.FromMinutes(5)))
                return Results.Unauthorized();

            using var doc = JsonDocument.Parse(raw);
            var type = doc.RootElement.GetProperty("type").GetString();
            var data = doc.RootElement.GetProperty("data");

            string? orderId = type switch
            {
                "order.refunded" => data.GetProperty("id").GetString(),
                "refund.created" => data.TryGetProperty("order_id", out var o) ? o.GetString() : null,
                _ => null,
            };
            if (orderId is null) return Results.Ok();        // ignore other events, but 2xx fast

            using var db = new SqliteConnection(connectionString);
            db.Open();
            var cmd = db.CreateCommand();
            cmd.CommandText = "UPDATE licences SET status='refunded' WHERE order_id=$o AND status='active'";
            cmd.Parameters.AddWithValue("$o", orderId);
            cmd.ExecuteNonQuery();                             // idempotent: second delivery changes nothing
            return Results.Ok();
        });
    }

    // Standard Webhooks: HMAC-SHA256 over "{webhook-id}.{webhook-timestamp}.{body}", header "webhook-signature: v1,<base64> ..."
    public static bool VerifyStandardWebhook(IHeaderDictionary h, string body, string secret, TimeSpan tolerance)
    {
        var id = h["webhook-id"].ToString();
        var ts = h["webhook-timestamp"].ToString();
        var sigHeader = h["webhook-signature"].ToString();
        if (id.Length == 0 || !long.TryParse(ts, out var unix) || sigHeader.Length == 0) return false;
        if (Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > tolerance.TotalSeconds) return false;

        // Many providers give "whsec_<base64>"; decode after the prefix. Check your provider's docs.
        var keyText = secret.StartsWith("whsec_") ? secret["whsec_".Length..] : secret;
        byte[] key;
        try { key = Convert.FromBase64String(keyText); } catch (FormatException) { key = Encoding.UTF8.GetBytes(keyText); }

        var expected = HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{id}.{ts}.{body}"));
        foreach (var part in sigHeader.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var comma = part.IndexOf(',');
            if (comma < 0 || part[..comma] != "v1") continue;
            byte[] given;
            try { given = Convert.FromBase64String(part[(comma + 1)..]); } catch (FormatException) { continue; }
            if (CryptographicOperations.FixedTimeEquals(given, expected)) return true;
        }
        return false;
    }
}
```

Polar requires a 2xx within 10 s and disables an endpoint after 10 consecutive failures, so keep handlers fast and do slow work (emails) in a background queue ([[Background Jobs and Queues]]).

## Support and refunds by product type

| Product | Who refunds | Typical tickets | What you can do |
|---|---|---|---|
| Desktop tool (own site + MoR) | MoR or you | Lost key, activation limit, SmartScreen, antivirus | Saved replies above; self-serve licence portal |
| Steam / Microsoft Store | The store | "Refund please", "doesn't launch" | Point to the store's refund flow; fix the bug |
| Mobile app (App Store / Play) | Apple / Google | "Charged twice", "cancel my subscription", "restore purchases" | Explain Settings → Subscriptions; you cannot refund App Store purchases yourself; handle App Store Server Notifications `REFUND` and Play voided purchases to revoke |
| Discord bot (Premium Apps) | Discord's refund policy and support (**verify** current process) | "I paid but premium isn't active", "wrong server" | Check entitlements for the guild/user; offer to move a subscription if your website checkout supports it |
| Discord bot (website + MoR) | MoR or you | Same, plus "which server is my plan on?" | `/premium status` command that shows the linked server and renewal date |
| Roblox experience | Roblox (for Robux purchases); you cannot issue Robux refunds | "Bought a pass but don't have it", "product didn't give coins" | Make `ProcessReceipt` idempotent and logged; re-grant from your log; never ask for account passwords |
| SaaS | MoR or you | Billing, seats, invoices, data export | Customer portal; invoice copies; exports always available |

### Support for a Discord bot: setup that scales

- A **support server** with a forum channel per topic (bugs, billing, feature requests) and a pinned FAQ.
- A ticket panel (your own bot can host it) for billing questions only, so private details stay out of public channels.
- Slash commands that answer the top questions: `/premium status`, `/help billing`, `/status` (outages).
- Never ask for tokens, passwords or Nitro gifts; scammers impersonate bot staff, so publish "staff will never DM you first" in the FAQ ([[Discord Bot Security, Permissions and Abuse Prevention]]).

### Code: Roblox "paid and got nothing" protection

Not run — check before use. Luau, server script. The receipt handler records each `PurchaseId` before returning `PurchaseGranted`, so retries never double-grant and support can prove what was granted. Replace `PlayerData` with your session-locked data module ([[Monetisation]]).

```lua
-- ServerScriptService/Receipts.server.lua
local MarketplaceService = game:GetService("MarketplaceService")
local Players = game:GetService("Players")
local PlayerData = require(game.ServerScriptService.PlayerData) -- your module: get(player), save(player)

local PRODUCTS = {
	[0] = function(profile) profile.coins += 1_000 end,   -- placeholder product id
}

MarketplaceService.ProcessReceipt = function(receipt)
	local player = Players:GetPlayerByUserId(receipt.PlayerId)
	if not player then
		return Enum.ProductPurchaseDecision.NotProcessedYet -- player left; Roblox retries later
	end
	local profile = PlayerData.get(player)
	if not profile then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	profile.receipts = profile.receipts or {}
	if profile.receipts[receipt.PurchaseId] then
		return Enum.ProductPurchaseDecision.PurchaseGranted -- already granted earlier
	end

	local grant = PRODUCTS[receipt.ProductId]
	if not grant then
		warn("Unknown product", receipt.ProductId)
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end

	grant(profile)
	profile.receipts[receipt.PurchaseId] = { product = receipt.ProductId, at = os.time() }
	local ok = PlayerData.save(player)                     -- must persist before confirming
	if not ok then
		return Enum.ProductPurchaseDecision.NotProcessedYet
	end
	return Enum.ProductPurchaseDecision.PurchaseGranted
end
```

Trim old receipt ids (for example keep the last 200) so player data stays small. Support can then answer "did I get it?" from the stored record.

## Helpdesk tooling (solo scale)

| Need | Simple option |
|---|---|
| Shared inbox + saved replies | Any email client with templates, or a small helpdesk (pricing not researched) |
| Licence lookup | Admin page on your licence server (search by email/order ID, show activations, reset slots, revoke) |
| Public FAQ | Static docs page ([[Documentation for Solo Products]]) |
| Bug intake | GitHub issues or a Discord forum channel with a template |
| Metrics | Weekly count of tickets by tag |

## Abuse and key sharing

- One key on 40 machines: the activation limit stops it. Email the owner once, kindly, before revoking ("Looks like your key was shared publicly. I've issued you a new one").
- Key posted publicly: rotate the owner's key (Polar has a rotate endpoint; your own server can just issue a new key) and revoke the old one.
- Don't punish the whole user base for a few pirates (see [[Licensing and Anti-Piracy]]).

## Weekly support review

- Tickets by tag, median first-response time, refunds and reasons, disputes.
- Pick the top recurring question and fix it in the app (a better error message, a clearer UI) or in the FAQ.
- Thank-you replies and positive feedback go to `#showcase` or onto the landing page (with permission).

## Worked example

> **Not legal advice.** Paddle and Stripe UK fees confirmed 2026-11-28; Polar's from the table above. £1 = $1.27 is an **assumption**. Whether an MoR returns its own fee on a refund varies (Polar: no; Paddle: **unverified**), so the refund cost below is a range.

**Setup.** Say a solo seller with two example products (a screenshot tray tool and a notes app with sync) has a typical month of **250** tray-tool Pro sales on the own site via Paddle (£5.99, ≈ **£4.30** received each from UK buyers), **80** on Steam ($6.99, ≈ £3.85), and **40** notes-app renewals via Paddle (£24.99, ≈ **£19.18**). An experiment sells the notes app direct through Stripe to 20 customers. The Stripe rows use a UK Stripe account; on a US account the dispute fee is $15 and there's no separate countered fee.

**1. Refund vs dispute, per sale**

| Event | Tray tool £5.99 | Notes app £24.99 |
|---|---|---|
| Refund through Paddle | Lose the ≈ £4.30 payout, up to ≈ £4.99 if the fee isn't returned | Lose ≈ £19.18, up to ≈ £20.82 |
| Refund on Steam | Valve handles it; Steam's 30% isn't yours anyway | n/a |
| Stripe direct, dispute accepted | £5.99 + £20 = **£25.99** | £24.99 + £20 = **£44.99** |
| Stripe direct, dispute countered and lost | £5.99 + £20 + £20 = **£45.99** | **£64.99** |
| Stripe direct, dispute countered and won | Keep the sale; the £20 dispute fee usually isn't returned, the £20 countered fee is | Same |

So one lost tray-tool dispute on Stripe wipes out the profit on about **10 refunds**, or on roughly 11 Paddle sales.

**2. Refund budget.** At a 3% refund rate: 8 tray-tool refunds × ≈ £4.30–£4.99 ≈ **£34–£40** and 1 notes-app refund ≈ **£19–£21** a month — about **3%** of the ≈ £1,842 monthly Paddle payout (250 × £4.30 + 40 × £19.18 = £1,075 + £767.20). Budget for it; it's a cost of selling, not a failure.

**3. The dispute ratio trap.** MoRs and card networks watch disputes as a share of orders. With 290 own-site orders a month, **one** chargeback is 0.34%, **two** is 0.69% — already above Polar's 0.4% target if you were on Polar. Cheap apps have many orders, so the ratio is forgiving; but a single card-testing burst of 10 stolen-card purchases that turn into disputes would be 3.4%. Rate-limit checkout.

**4. Support time.** Expect roughly **1 ticket per 20 sales** (**illustrative**): about 18 tickets a month across 370 sales. At 5 minutes each with saved replies, that is 90 minutes. Tag them; if `activation-limit` is the top tag, add a "Deactivate this PC" button and the tickets drop.

**5. Tax set-aside.** Refunds reduce income in every region: record them in the month they happen (the MoR statement shows them). Set aside a share of the *net* profit after refunds: about 26–30% for a UK basic-rate sole trader ([[UK Tax and Business Basics for Selling Software]]), roughly 25–30% for a US sole proprietor (self-employment plus income tax), or your country's rate in the EU.

**6. Second worked example: a Roblox simulator's weekly support review**

A simulator with 3,000 daily players gets 40 support messages a week through its community Discord and group wall.

| Tag | Count | Root cause | Fix |
|---|---|---|---|
| `paid-no-item` | 9 | Players left during purchase; old handler granted before saving | Receipt handler above; announce "items bought while leaving are now delivered on next join" |
| `lost-progress` | 7 | DataStore save failed on shutdown | `BindToClose` save with retries ([[Monetisation]]) |
| `scam-report` | 6 | Fake "free Robux" links in Discord | AutoMod keyword rules; pinned warning |
| `bug` | 12 | Mixed | Triage into the bug forum |
| `refund-request` | 6 | Wanted Robux back | Explain politely that Robux purchases are handled by Roblox's support; offer a fix if the item was faulty |

Outcome: after the receipt fix, `paid-no-item` drops to about 1 a week. Support time falls from ~3 hours to ~1.5 hours a week. Payer trust matters on Roblox because players tell each other in-game.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Arguing over small refunds | Refund within 30 days; disputes cost more and hurt your ratio |
| Telling App Store buyers you'll refund them | Only Apple/Google refund store purchases; point to their flow |
| Granting Roblox products before saving data | Save first, record the `PurchaseId`, then return `PurchaseGranted` |
| Asking users for passwords or tokens to "check" | Never; use account IDs, order numbers and entitlement lookups |
| Revoking access instantly on any dispute without data fallback | Drop to Free; keep the user's data accessible |
| Support only in public Discord channels | Billing in private tickets or email |
| No saved replies | Write them before launch; they cut support time in half |
| Ignoring statutory rights | UK/EU buyers have rights for faulty digital content regardless of your policy; US buyers rely on your policy and state law |

## What great looks like

A support and refund setup is ready when:
- [ ] Channels, response targets and saved replies exist before launch.
- [ ] The refund policy is published, matches each channel's rules, and mentions UK/EU statutory rights.
- [ ] Refund, chargeback and store-refund events revoke access automatically, falling back to Free.
- [ ] Purchase delivery is idempotent and logged on every platform (webhooks, `ProcessReceipt`, entitlements).
- [ ] Fraud controls (checkout rate limits, activation limits, scam warnings) are on.
- [ ] A weekly review turns the top ticket tag into a product or FAQ fix.

## Pitfalls

| Mistake | Fix |
|---|---|
| Arguing over a £6 refund | Refund; ask what didn't work |
| Ignoring MoR escalation emails | Reply within 48 h; set an alert |
| Revoking Free features or deleting settings on refund | Drop to Free only |
| Unclear statement descriptor | Set a descriptor that names the app |
| Paying affiliates before refunds settle | Pay a month in arrears ([[Affiliate and Creator Partnerships]]) |
| Webhook handler that isn't idempotent | `WHERE status='active'` updates; unique order IDs |
| Treating every shared key as piracy | Email the owner first; reissue a key |
| Support email only on the website | Also in the app About screen, receipt, MoR dashboard, Steam/Store pages |

## Checklist

- [ ] support@ address everywhere (app, receipt, site, MoR dashboard, store listings)
- [ ] Saved replies loaded (lost key, limit reached, SmartScreen, antivirus, anti-cheat, refunds per channel, data access)
- [ ] Refund and dispute webhooks revoke licences (tested in sandbox)
- [ ] Admin page: search, reset slots, revoke, reissue key
- [ ] Statement descriptor set
- [ ] Weekly support review in the calendar
- [ ] 48-hour alert for MoR escalations

## Key takeaways

- One inbox, saved replies, 1-business-day replies, and 48 h maximum on MoR escalations.
- Refund fast and generously; revoke the licence via webhook; keep the free tier working.
- Each channel owns its refunds: Steam and Microsoft for theirs, the MoR or you for direct sales.
- Every repeated ticket is a product bug or an FAQ gap.
- On Stripe direct a countered, lost dispute costs the sale + £20 + £20. Refunding is almost always cheaper.

## FAQ

**Should I refund someone who has used a £5.99 tool for three weeks?**
Yes, within your 30-day policy, without arguing. Ask what didn't work; the answer is worth more than £4.30. See the Worked example for why a refund is far cheaper than a dispute.

**A Steam buyer asks me for a refund. Can I give one?**
No — Steam purchases are refunded by Valve (14 days, under 2 hours played, with exceptions at Valve's discretion). Send the saved reply pointing to help.steampowered.com.

**Is it worth fighting a chargeback on Stripe?**
Only with strong evidence (activation logs, IP, receipt, support emails) and a clear "not as described" or "fraud" claim you can rebut. Countering costs another £20, refunded only if you win, so on a £5.99 sale it rarely pays.

**What does Paddle charge me for a chargeback?**
Its pricing page lists chargeback handling as included in the 5% + 50¢ and names no separate fee (checked 2026-11-28). Check your contract and payout reports.

**Does a refund delete the user's data?**
Never. Drop the licence to Free; notes, history and files keep opening and exporting. That rule is part of what makes any data-holding app trustworthy (for security products, see [[Selling a Security App]]).

**How should I handle subscription cancellations under the new rules?**
Make cancelling one step online (in-app and from every receipt), confirm it in writing, and keep access until the paid period ends. That meets the UK DMCC subscription regime (reported for January 2027), US state automatic-renewal laws such as California's, and EU cancellation-button rules — see [[Legal and Ops for Indie Software]].

**Someone posted a key on a forum. Revoke it at once?**
Email the owner first and reissue a new key, then revoke the leaked one. Most shared keys are accidents, not piracy ([[Licensing and Anti-Piracy]]).

**What response time should I promise?**
One business day for email, and never more than 48 hours on an MoR escalation, because Stripe MP may refund without you after that.
**A Roblox player says they paid and got nothing. What do I do?**
Check your receipt log for their `PurchaseId`. If it's missing, the purchase didn't complete or your handler failed; fix the handler and grant manually if the evidence supports it. You can't refund Robux yourself.

**A server owner bought Discord bot premium for the wrong server. Can I move it?**
For website (MoR) plans, yes if your entitlement table lets you relink the guild. For Premium Apps guild subscriptions, check Discord's current behaviour (**unverified**) and its support process.

## Unverified / changes fast

- Paddle refund and dispute fees; Gumroad fee handling on refunds; Creem dispute fees. **Update 2026-11-28:** Paddle's pricing page re-checked — chargeback handling included, no separate dispute fee stated; Paddle's refund-fee handling still unverified. Stripe UK dispute fee confirmed as £20 + £20 countered fee.
- Consumer Rights Act 2015 remedy order quoted in the saved replies (not re-checked).
- Ticket rate (1 per 20 sales) in the Worked example is illustrative.
- Card-network dispute monitoring thresholds after the 2025 programme changes.
- Dispute evidence windows by network.
- Standard Webhooks secret encoding for each provider (check docs).
- Discord Premium Apps refund process and whether guild subscriptions can move between servers.
- App Store and Google Play refund notification names (`REFUND` in App Store Server Notifications V2; voided purchases API on Play) are from memory; check docs.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and MoR refund and dispute rules.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — how data-access and breach incidents should be communicated to users.
- [[Screen Blueprints - Common App and Web Screens]] — account, billing and cancel screens.
- [[Blogs, Newsletters and Communities]] — indie founders sharing refund rates and chargeback stories.
- https://stripe.com/gb/pricing — dispute and countered fees.
- https://www.paddle.com/pricing — chargeback handling included.
- https://store.steampowered.com/steam_refunds/ — Steam refund rule.

## Sources

- https://polar.sh/docs/features/refunds
- https://polar.sh/docs/merchant-of-record/fees
- https://polar.sh/docs/merchant-of-record/account-reviews
- https://polar.sh/docs/features/benefits/license-keys
- https://docs.stripe.com/payments/managed-payments/how-it-works
- https://docs.stripe.com/payments/managed-payments/eligibility
- https://support.stripe.com/questions/managed-payments-pricing
- https://stripe.com/gb/pricing
- https://www.paddle.com/legal/invoiced-consumer-terms
- https://store.steampowered.com/steam_refunds/
- https://itch.io/docs/creators/payments
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://www.legislation.gov.uk/uksi/2013/3134/regulation/37
- https://dodopayments.com/pricing — $1 refund fee, $30 disputes and alert/deflection fees (checked 2026-11-27)
- https://polar.sh/docs/merchant-of-record/fees — $15 disputes, fees not returned, Polar may refund within 60 days (checked 2026-11-27)
- https://polar.sh/docs/integrate/webhooks/delivery — 10 s timeout, retries, disable after 10 failures (2026-11, earlier pass)
- https://stripe.com/gb/pricing — disputes £20 plus £20 countered fee if you respond, refunded if you win (checked 2026-11-28)
- https://www.paddle.com/pricing — chargeback handling included in 5% + 50¢, no separate fee stated (checked 2026-11-28)

## Related

- [[Selling Apps MOC]]
- [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]] — card testing, early fraud warnings, VAMP ratios and evidence packs
- [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] — renewal reminders and cancellation emails that prevent disputes
- [[Licensing and Anti-Piracy]]
- [[Legal and Ops for Indie Software]]
- [[Payment Providers Compared - Fees Table]]
- [[Where to Sell Desktop Software]]
- [[Bug Triage Repro and Crash Dumps]]
- [[Antivirus False Positives]]
- [[Documentation for Solo Products]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Discord Bot Monetisation and Growth]]
- [[Monetisation]]
- [[Selling Games and Roblox Items vs Selling Apps]]
