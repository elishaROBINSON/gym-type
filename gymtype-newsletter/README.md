# GymType newsletter

A complete newsletter on Cloudflare Workers: signup form, double opt-in confirmation,
unsubscribe links, and campaign sending through Cloudflare Email Service.

## Architecture

| Piece | Role |
| --- | --- |
| **Worker** (`src/index.ts`) | Serves the signup page and the API routes |
| **D1** (`DB`) | Stores subscribers and a per-recipient delivery log |
| **Queue** (`SEND_QUEUE`) | Decouples "send campaign" from "send one email", so a 5,000-person send doesn't run inside one request |
| **Email Service** (`EMAIL`) | Actually delivers the mail, with DKIM/ARC signing and bounce handling |

### Routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Signup form |
| `POST` | `/api/subscribe` | `{ "email": "..." }` → creates a pending subscriber, emails a confirmation link |
| `GET` | `/confirm?token=...` | Flips `pending` → `confirmed` |
| `GET` | `/unsubscribe?token=...` | Flips to `unsubscribed` |
| `POST` | `/api/campaigns` | Admin only. `{ "subject", "html", "text" }` → enqueues one job per confirmed subscriber |
| `GET` | `/api/stats` | Admin only. Subscriber counts by status |

### Subscriber lifecycle

```
subscribe → pending ──(click confirm)──→ confirmed ──(click unsubscribe)──→ unsubscribed
                │                              │
                └── never confirmed            └── receives campaigns
```

Only `confirmed` addresses ever receive a campaign. That is what keeps you out of spam
filters and keeps complaint rates low.

## Setup

### 1. Install and authenticate

```sh
npm install
npx wrangler login
```

### 2. Create the D1 database

```sh
npx wrangler d1 create gymtype-newsletter
```

Copy the `database_id` from the output into `wrangler.jsonc`, replacing
`REPLACE_WITH_YOUR_DATABASE_ID`.

### 3. Create the queue

```sh
npx wrangler queues create gymtype-newsletter-send
```

### 4. Apply the schema

```sh
npm run db:local    # local dev database
npm run db:remote   # production database
```

### 5. Set the admin token

```sh
npx wrangler secret put ADMIN_TOKEN
```

Use a long random string. This is the only thing protecting `/api/campaigns`.

### 6. Run locally

```sh
npm run dev
```

Open http://localhost:8787 and subscribe with an address you control.

> By default `wrangler dev` **simulates** the email binding — it logs the message instead of
> sending it. To send real mail locally, add `"remote": true` to the `send_email` entry in
> `wrangler.jsonc`.

### 7. Deploy

```sh
npm run deploy
```

Then attach `gymtype.dev` (or a subdomain like `news.gymtype.dev`) to the Worker as a
custom domain so the signup form is reachable at a real URL.

## Sending a campaign

```sh
curl -X POST https://news.gymtype.dev/api/campaigns \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "content-type: application/json" \
  -d '{
    "subject": "This week at GymType",
    "html": "<h1>New programs</h1><p>Three new training blocks are live.</p>",
    "text": "New programs: three new training blocks are live."
  }'
```

Response: `{ "campaignId": "...", "queued": 412 }`. The queue then delivers them at a
controlled rate. Check `/api/stats` or query `sends` for per-recipient results:

```sh
npx wrangler d1 execute gymtype-newsletter --remote \
  --command "SELECT status, COUNT(*) FROM sends GROUP BY status"
```

## Operational notes

- **Daily quota.** New accounts start with a conservative daily sending limit that scales
  with sending history. `E_DAILY_LIMIT_EXCEEDED` parks the message and retries in an hour.
- **Suppressions.** Bounced and complained addresses are suppressed by Email Service.
  The consumer records them as `suppressed` and never retries.
- **Rate limits.** `E_RATE_LIMIT_EXCEEDED` retries after 30s. Tune `max_concurrency` and
  `max_batch_size` in `wrangler.jsonc` if you hit it often.
- **Warm up the domain.** Start with small sends to engaged recipients and grow gradually.
  A brand-new domain sending 10k emails on day one lands in spam.
- **Unsubscribe is mandatory.** Every campaign email gets an unsubscribe footer appended in
  the queue consumer. Do not remove it.
- **Spam protection.** The signup endpoint is public. If it gets abused, add a
  [Turnstile](https://developers.cloudflare.com/turnstile/) check to the form and verify the
  token in `subscribe()`.
