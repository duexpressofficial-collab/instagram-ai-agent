# Instagram AI Agent MVP

An open-source, modular Instagram messaging prototype with Tajik and Russian replies, configurable FAQs, booking **requests**, and a local human-handoff queue. It does not confirm appointments or provide an operator dashboard. MIT licensed.

## Run locally

Requires Node.js 22.13 or later (uses `node:sqlite`); no dependencies. From this directory:

```sh
npm test
npm start
curl -X POST http://localhost:3000/demo -H 'Content-Type: application/json' -d '{"sender":"demo1","text":"запись"}'
curl -X POST http://localhost:3000/demo -H 'Content-Type: application/json' -d '{"sender":"demo1","text":"Анна, консультация, завтра"}'
```

Demo is enabled by default and never sends to Meta. For Windows PowerShell use `curl.exe`, or `Invoke-RestMethod` with a JSON body. The demo endpoint has no authentication: expose it only on a trusted local network. Set environment variables from `.env.example` in your shell or deployment environment; the application does **not** automatically load `.env` files. Set `ADMIN_TOKEN` to a long random value to inspect `GET /admin` with `Authorization: Bearer <token>`; this returns recent leads and conversations awaiting a person. To resume bot replies, POST JSON `{"sender":"<id>"}` to `/admin/resume` with the same authorization. Human handoff is a local pause and queue, not Meta's conversation routing API or a notification to an operator. An operator must monitor and respond separately.

Edit `faq.json` with verified business information and keywords. The optional `openai-compatible` provider uses a chat-completions endpoint specified by `AI_BASE_URL` and `AI_MODEL`; it sends the customer's text and FAQ data to that provider. The mock provider uses only matching FAQs and a safe fallback. Booking collects a single free-text request, then pauses automation; it does not validate availability or book a slot.

## Meta setup

Create and configure a Meta developer app and a supported Instagram professional account. Configure the Instagram messaging product, permissions, account subscription and webhook fields according to [Meta's Instagram Messaging documentation](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/). Set the publicly reachable HTTPS callback to `/webhook` and set a strong verify token. Use the actual app secret, suitable account access token, API version and Graph host for the chosen Meta login configuration; see `.env.example`. Live mode fails to start without its credentials and an admin token. GET verification checks the token; POST checks `X-Hub-Signature-256` against the raw body. Echoes are ignored and message IDs are deduplicated in SQLite. Set `MODE=live` only after configuring credentials. API access, app review, account eligibility, messaging windows and any applicable platform policies remain subject to Meta. No real account has been connected or tested by this repository.

## MVP limitations and privacy

Do not deploy as a production service without further work. Webhook processing runs in memory after acknowledgement: a crash can lose events, and a crash during processing can leave a message stuck in the deduplication table. Failures after state changes or ambiguous sends can duplicate or lose replies on retries. Use a durable transactional queue, outbox, recovery and concurrency controls before production. SQLite assumes one process and persistent disk. The endpoint needs TLS, rate limits, access controls, backups, monitoring, retention/deletion procedures and security review. Protect the database and admin token: leads contain personal data. Obtain appropriate consent and minimize what you collect or send to an AI provider. The AI may be inaccurate; verify answers and do not use it for sensitive decisions. Language detection is heuristic. Meta routing, retries, messaging policy enforcement and outbound delivery are not end-to-end verified.
