# Plan de build — `webhook-attribution-pipeline`

Repo portfolio (FDE / backend senior). **Reimplementación pública y sanitizada** del pipeline de eventos externos de GrowthOptix: webhooks → envelope normalizado → colas → identity resolution → atribución. Mismo stack y misma forma que el real; **código nuevo, data sintética, cero IP de cliente.**

---

## Protocolo de referencia (local → demo) — LEER PRIMERO

Claude Code tiene el repo de GrowthOptix en local. Se usa como **referencia de arquitectura, no como fuente de copia.**

**Permitido (leer y espejar):**
- Layout de módulos y convenciones de naming.
- Nombres de campo del `ExternalEventEnvelope` y nombres de cola.
- Cómo se estructuran adapters, router y el flujo de identity resolution.

**Prohibido (nunca copiar al repo público):**
- Lógica de negocio propietaria (matching específico del producto, ROAS/profit, márgenes, multi-tenancy).
- Schemas reales de Mongo/PG con campos de negocio, mappings de integración que codifiquen conocimiento no público.
- Credenciales, `.env`, identificadores de cliente/tenant, comentarios internos.
- Cualquier archivo copiado tal cual. Todo se **reescribe desde cero.**

**Fixtures:** solo desde los docs públicos de webhooks de Stripe / Calendly / ThriveCart. Nada de payloads reales.

Regla mental para Claude Code: *si no lo podés derivar de la doc pública del proveedor o de una convención genérica, no va.*

---

## Cómo ejecutarlo con Claude Code

Prompt de arranque:

> Lee `PLAN.md` y `CLAUDE.md`. Respetá el "Protocolo de referencia": GrowthOptix es referencia de arquitectura, no fuente de copia; reimplementá limpio con data sintética. Ejecutá **una fase a la vez**, corré su acceptance criteria y parate para que revise antes de seguir.

Sesión: un commit por fase · `/compact` entre fases · `--resume` para retomar · cada fase tiene pass/fail explícito como puerta. Sin worktrees (fases secuenciales).

### `CLAUDE.md` starter

```markdown
# webhook-attribution-pipeline

Demo público: ingestión de webhooks multi-plataforma → envelope normalizado →
BullMQ → identity resolution → atribución de revenue. Reimplementación sanitizada
de un patrón que corrí en producción. In-memory por defecto, data sintética.

## Stack
NestJS · @nestjs/bullmq · Redis · TypeScript · Jest. Store in-memory detrás de
una interfaz de repositorio (swap a Mongo trivial, no requerido para el demo).

## Convenciones
- Módulos NestJS: webhooks / events / queue / attribution / contacts.
- Adapters puros: (raw payload) => ExternalEventEnvelope. Sin side effects.
- Tests colocados (*.spec.ts).

## Reglas de ingeniería
- Conventional commits (feat/fix/test/docs/refactor/chore), un scope por commit.
- Commits progresivos por unidad lógica terminada, no por archivo. No inflar el
  historial: misma unidad = un solo commit.
- Unit tests siempre para lógica nueva. Sin test, la unidad no está terminada.
- Cada fase cierra con: tests verdes + `/review` sin issues nuevos + commit convencional.
- QA antes de cada commit: correr la suite, `/review` del diff, verificar acceptance.
- Comentarios mínimos, solo documentación. Primera línea de un bloque no obvio
  marcada con `// --`; nada más salvo necesidad. Nombres descriptivos > comentarios.
- Nada de código muerto, TODOs sueltos ni imports sin usar en un commit.

## Control de flujo
- Trabajás UNA fase a la vez. No encadenás fases: al terminar la fase actual, parás
  y reportás para que yo verifique el acceptance antes de seguir.
- No avanzás a la siguiente fase sin gate verde (tests + acceptance de la fase).

## Prohibido
- Copiar código, schemas o lógica de negocio de GrowthOptix.
- Payloads reales de cliente. Fixtures solo desde docs públicos del proveedor.
- ROAS/profit, multi-tenancy, auth compleja, ORMs, DB real.
```

---

## Stack y scope

**Stack:** NestJS (ESM), `@nestjs/bullmq` + Redis (docker-compose), zod para validar el envelope, Jest, `class-validator` en los DTOs de webhook.

**Dentro:**
- `ExternalEventEnvelope` normalizado (mismos nombres de campo que el real)
- adapters `stripe` / `calendly` / `thrivecart` (fixtures de docs públicos) → envelope
- `@nestjs/bullmq` con colas `revenue-matching` y `lifecycle-events` + router por `kind` + processors
- `contacts`: repositorio (interfaz + impl in-memory), identity resolution por `deviceId` con bridge a `email`
- `attribution`: matcher que hilvana revenue → contacto
- `POST /webhooks/:source` controller (superficie de ingestión real)
- seed que dispara webhooks de ejemplo contra el endpoint
- tests sobre normalización + matching (pass/fail claro)
- README con diagrama mermaid

**Fuera (cortes para ≤1 día):**
- DB real → repositorio in-memory detrás de interfaz (swap a Mongo documentado, no implementado)
- verificación de firma de webhook → stub simple (comentado como "en prod: verificar firma")
- multi-tenancy, ROAS/profit, retries/DLQ avanzados, dashboards

BullMQ + el controller HTTP **se quedan**: son lo que hace que lea como el patrón real.

---

## Fases

### Fase 0 — Scaffold
`nest new` (o setup manual ESM), instalar `@nestjs/bullmq bullmq ioredis zod class-validator`, `docker-compose.yml` con Redis, `CLAUDE.md`, `.gitignore`, Jest configurado.
**Done:** `pnpm install` ok · `pnpm test` pasa (0 tests) · `docker compose up -d redis` levanta · `nest start` arranca.

### Fase 1 — Domain model
`src/events/envelope.ts`:
```ts
export type EventSource = 'stripe' | 'calendly' | 'thrivecart';
export type EventKind = 'revenue' | 'lifecycle';

export interface ExternalEventEnvelope {
  eventId: string;
  source: EventSource;
  kind: EventKind;
  occurredAt: string;              // ISO
  identity: { deviceId?: string; email?: string };
  data: Record<string, unknown>;   // campos normalizados
  raw: unknown;                    // payload original
}
```
+ schema zod que valida el envelope.
**Done:** compila, tipos y schema exportados, spec que acepta un envelope válido y rechaza uno inválido.

### Fase 2 — Adapters
`src/events/adapters/{stripe,calendly,thrivecart}.ts`: `(raw) => ExternalEventEnvelope`. Fixtures en `__fixtures__` derivados de docs públicos. Stripe/ThriveCart → `revenue`; Calendly → `lifecycle`. Cada adapter extrae `deviceId`/`email` según el payload.
**Done:** por adapter, spec `fixture → envelope esperado` (incluye extracción de identity). Todos verdes.

### Fase 3 — Queue module
`src/queue/`: registrar colas `revenue-matching` y `lifecycle-events` con `@nestjs/bullmq`, un `EventRouter` que encola por `kind`, y processors que consumen.
**Done:** e2e test: rutear 1 revenue + 1 lifecycle → cada processor recibe el suyo. (Redis vía docker-compose.)

### Fase 4 — Contacts + attribution
`src/contacts/`: `ContactsRepository` (interfaz) + `InMemoryContactsRepository`. Resolución: match por `deviceId`; si no hay pero sí `email`, bridge y merge. `src/attribution/`: matcher que asocia eventos `revenue` al contacto resuelto y arma el registro de atribución.
**Done:** specs de secuencia: (a) lifecycle con `deviceId` + revenue posterior con mismo `deviceId` → atribuido; (b) bridge por `email` cuando cambia `deviceId`; (c) revenue huérfano → unmatched sin romper.

### Fase 5 — Webhook controller + seed
`src/webhooks/webhooks.controller.ts`: `POST /webhooks/:source` con DTO validado → adapter → router. Firma stubbeada. `src/seed.ts` (`pnpm seed`): dispara una secuencia de POSTs de las 3 fuentes e imprime el estado de atribución (contactos, eventos hilvanados, unmatched).
**Done:** `nest start` + `pnpm seed` corre end-to-end; la salida muestra al menos un revenue atribuido vía `deviceId` y uno vía `email` bridge.

### Fase 6 — README + diagrama
`README.md`: qué demuestra + nota explícita "reimplementación pública y sanitizada de un patrón que corrí en producción", cómo correr (`docker compose up -d`, `nest start`, `pnpm seed`, `pnpm test`), y diagrama mermaid: webhook → controller → adapter → envelope → router → colas → matcher → atribución.
**Done:** README renderiza, mermaid válido, quickstart funciona tal cual.

---

## Estructura objetivo

```
src/
  events/
    envelope.ts
    adapters/{stripe,calendly,thrivecart}.ts
    adapters/__fixtures__/*.json
  queue/{queue.module,router,processors}.ts
  contacts/{contacts.repository,in-memory.repository,resolver}.ts
  attribution/matcher.ts
  webhooks/{webhooks.controller,dto}.ts
  seed.ts
docker-compose.yml
CLAUDE.md
README.md
```

## Lo mínimo que tiene que quedar sí o sí
1. El `ExternalEventEnvelope` con los nombres reales — es el artefacto que se reconoce.
2. Colas `revenue-matching` / `lifecycle-events` sobre `@nestjs/bullmq`.
3. El bridge `deviceId` → email en identity resolution.
4. El endpoint `POST /webhooks/:source` (superficie real).
5. README con mermaid + la nota de "sanitizado".

## Definition of done global
`docker compose up -d && pnpm install && pnpm test && pnpm seed` corre limpio desde cero, y el README explica el patrón en < 1 min de lectura con el diagrama.
