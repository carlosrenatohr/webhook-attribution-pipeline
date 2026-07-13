# webhook-attribution-pipeline

Multi-platform webhook ingestion → normalized envelope → BullMQ → identity
resolution → revenue attribution. NestJS + Redis, in-memory stores, synthetic data.

> **Note.** This is a public, sanitized reimplementation of a pattern I ran in
> production. The code here is written from scratch against providers' public
> webhook docs; it contains no client payloads, proprietary business logic, or
> real schemas.

## What it demonstrates

- A single **`ExternalEventEnvelope`** that every source normalizes into — the
  artifact the rest of the pipeline speaks.
- Pure **adapters** `(raw payload) => envelope` for Stripe, Calendly and
  ThriveCart, each extracting `deviceId` / `email` from where that provider
  carries it.
- **BullMQ** queues `revenue-matching` and `lifecycle-events`, with an
  `EventRouter` that enqueues by envelope `kind` and processors that consume.
- **Identity resolution** with the key move: match by `deviceId`, and when the
  device is new but the `email` is known, **bridge** the new device onto the
  existing contact.
- **Attribution** that threads each revenue event to the resolved contact, and
  records identity-less events as `unmatched` without breaking.
- A real ingestion surface: **`POST /webhooks/:source`**.

## Architecture

```mermaid
flowchart LR
  W[Webhook<br/>stripe · calendly · thrivecart] --> C[POST /webhooks/:source<br/>WebhooksController]
  C --> A[Adapter<br/>raw to envelope]
  A --> E[ExternalEventEnvelope<br/>zod-validated]
  E --> R{EventRouter<br/>route by kind}
  R -->|revenue| Q1[(revenue-matching)]
  R -->|lifecycle| Q2[(lifecycle-events)]
  Q1 --> M[AttributionMatcher]
  Q2 --> RES[ContactResolver]
  RES --> CT[(Contacts<br/>in-memory)]
  M --> RES
  M --> AT[Attribution records]
```

## Quickstart

```bash
docker compose up -d      # Redis (required by BullMQ)
pnpm install
pnpm test                 # unit + queue e2e (the e2e needs Redis)

pnpm start                # terminal 1: boots http://localhost:3000
pnpm seed                 # terminal 2: fires the demo webhook sequence
```

`pnpm seed` posts a Calendly lead, a Stripe order on the same device, a
ThriveCart order from a new device but the same email, and one order with no
identity. Expected output:

```
Contacts:
  contact_1  email=lead@example.com  devices=[dev_web_1, dev_web_2]

Attributed revenue:
  stripe     evt_seed_stripe_device -> contact_1
  thrivecart TC-SEED-BRIDGE -> contact_1

Unmatched:
  stripe     evt_seed_stripe_orphan
```

One revenue event is attributed via `deviceId` match, the other via `email`
bridge — both land on the same contact. The read model is exposed at
`GET /attribution`.

## Design notes

- **Repository behind an interface.** `ContactsRepository` has an in-memory
  implementation; swapping to Mongo is a new provider class, no call-site
  changes. Not implemented here — out of scope for the demo.
- **Signature verification is stubbed** (`WebhooksService.verifySignature`).
  In production this validates the provider's HMAC/signature header.
- **Validation boundary.** The adapter output is validated against the zod
  envelope schema before it is queued, so a malformed payload is a clean `400`.

## Out of scope

Real database, provider signature verification, multi-tenancy, ROAS/profit,
advanced retries/DLQ, dashboards. The BullMQ queues and the HTTP surface stay —
they are what make this read like the real pattern.

## Layout

```
src/
  events/      envelope + zod schema, adapters (+ __fixtures__), adapter registry
  queue/       BullMQ module, EventRouter, processors
  contacts/    repository interface + in-memory impl + resolver
  attribution/ matcher + read endpoint
  webhooks/    POST /webhooks/:source controller + service + DTO
  seed.ts      end-to-end demo driver
```
