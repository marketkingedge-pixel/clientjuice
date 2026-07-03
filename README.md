# Client Captain

A conversational onboarding assistant. It chats with a new client like a friendly project captain, gathers the details your team needs (name, contact info, company, goals, budget, timeline), and syncs the result straight into HubSpot as a contact — no forms, no manual data entry.

Built with Next.js 14 (App Router), the Anthropic (Claude) API, and the HubSpot CRM API.

## How it works

1. The visitor chats with "Client Captain" in a normal back-and-forth conversation.
2. Claude asks one or two questions at a time, and calls a `save_client_info` tool behind the scenes every time the visitor shares a new detail. The right sidebar shows live progress.
3. Once the essentials are collected (name + email, plus a reasonable pass at the rest), Claude summarizes everything back and asks the visitor to confirm.
4. On confirmation, Claude calls a `submit_to_hubspot` tool, which creates (or updates, if the email already exists) a HubSpot contact and returns a link to the record.

## 1. Set up HubSpot

1. In HubSpot, go to **Settings → Integrations → Private Apps → Create a private app**.
2. Name it something like "Client Captain."
3. Under the **Scopes** tab, add:
   - `crm.objects.contacts.read`
   - `crm.objects.contacts.write`
   - `crm.schemas.contacts.read`
   - `crm.schemas.contacts.write` (lets the app auto-create the four custom fields below the first time it runs)
4. Create the app and copy the **access token** — you won't be able to see it again.
5. (Optional) Find your **Hub/Portal ID** under **Settings → Account Setup → Account Defaults** — used only to build a direct link to each contact record after submission.

The app writes to these standard HubSpot contact properties: `firstname`, `lastname`, `email`, `phone`, `company`, `jobtitle`, `industry`, `website`. It also auto-provisions four custom properties on first use: `onboarding_goals`, `onboarding_budget_range`, `onboarding_timeline`, `onboarding_notes`. You don't need to create these by hand — the app checks for them and creates any that are missing.

## 2. Set up Anthropic

Grab an API key from [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).

## 3. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in:

```
ANTHROPIC_API_KEY=sk-ant-...
HUBSPOT_ACCESS_TOKEN=pat-...
HUBSPOT_PORTAL_ID=12345678   # optional
```

## 4. Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`GET /api/health` reports whether both integrations are configured — useful for a quick sanity check.

## 5. Deploy

The app is a standard Next.js project, so it deploys cleanly to **Vercel** (recommended) or any Node host:

1. Push this folder to a GitHub repo.
2. In Vercel, **Add New Project** → import the repo → framework preset auto-detects as Next.js.
3. Add the three environment variables from step 3 under **Project Settings → Environment Variables**.
4. Deploy.

For other hosts (Render, Railway, a plain VM): `npm run build` then `npm run start`, with the same environment variables set.

## Customizing what gets collected

- Edit the field list in `lib/types.ts` (`ClientInfo`, `ALL_FIELDS`, `REQUIRED_FIELDS`).
- Edit the tool schema in `lib/claude.ts` (`save_client_info` tool) to match.
- Edit `toHubSpotProperties` in `lib/hubspot.ts` to map new fields to HubSpot property names (add new ones to `CUSTOM_PROPERTIES` if they're not standard HubSpot fields).
- Edit `SYSTEM_PROMPT` in `lib/claude.ts` to change the captain's persona, question order, or tone.

## Project structure

```
app/
  page.tsx              Chat page
  api/chat/route.ts      Claude conversation + tool-use loop
  api/health/route.ts    Config sanity check
components/
  ChatWindow.tsx          Chat UI, message state, submit handling
  ProgressPanel.tsx       "Fields collected" sidebar
lib/
  claude.ts               System prompt, tool definitions, Anthropic client
  hubspot.ts              HubSpot upsert + custom property provisioning
  types.ts                Shared types and the field schema
```

## Notes

- Conversation state lives in the browser (React state) and is replayed to the server on each message — there's no database. If you need persistence across page reloads, add a session store (e.g. a `sessions` table keyed by a cookie) and load/save `messages` + `collected` from there instead of client memory.
- `npm audit` will flag a couple of advisories in Next.js's dependency tree that mostly concern self-hosted image optimization and middleware, neither of which this app uses. Worth reviewing before a high-traffic production launch; run `npm audit fix` periodically.
