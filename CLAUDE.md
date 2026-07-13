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
