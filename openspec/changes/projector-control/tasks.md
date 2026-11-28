## 1. Rules and timing (pure)

- [ ] 1.1 Failing API unit tests `apps/api/test/unit/projector-rules.spec.ts`: `effectiveView` is null with a vote in progress and at or after expiry, `expiryOf` is null with auto-clear off, `canShowView` is false for `open` and `closed` and true for `draft`, `published` and `annulled`
- [ ] 1.2 Failing unit tests: `parseSettings` accepts the defaults, refuses zero, negative, fractional and unknown values with an error and never clamps
- [ ] 1.3 Failing unit tests: `alphabetical` orders by last name then first name, ignores case and accents, and breaks equal names by exact text, so shuffled input gives one order
- [ ] 1.4 Failing unit tests: `electedGroups` lists a committee only at `memberCount` elected with a published settling vote, keeps `seat_order`, orders by first vote, drops an annulled settling vote, and handles no elections
- [ ] 1.5 Failing unit tests: `decisionRows` gives question and outcome with no counts, uses the latest published vote of a repeated decision, and skips unsettled and annulled ones
- [ ] 1.6 Failing web unit tests `apps/web/test/unit/projector-paging.spec.ts`: 45 items by 20 at 10 seconds turn 1, 2, 3, 1, one page never turns, an empty list is safe, a shrinking list stays valid, and `faceAt` alternates at the interval and honors a pinned choice
- [ ] 1.7 Implement `projector-rules.ts` and `projector-paging.ts` until 1.1 to 1.6 pass
- [ ] 1.8 Extend `apps/api/test/unit/layers.spec.ts` expectations so `projector-rules.ts` imports no provider, Prisma or Socket.IO

## 2. Storage and service

- [ ] 2.1 Failing integration spec `apps/api/test/integration/projector-control.spec.ts` (skips without `TEST_DATABASE_URL`): a new assembly has the defaults, settings survive a read through `publicState` and `moderatorAssembly`, and a second assembly does not inherit them
- [ ] 2.2 Failing integration tests: putting a view up is refused with a conflict while a round is `open` and while it is `closed`, allowed on a `draft`, and allowed after `published` and after `annulled`
- [ ] 2.3 Failing integration tests: `openRound` clears the view in its transaction, and a view request issued after the open is refused
- [ ] 2.4 Failing integration tests: with auto-clear on, `publicState(now)` shows the view before expiry and none at expiry, `clearIfExpired` clears and emits once, and startup clears an already expired view
- [ ] 2.5 Failing integration tests: the QR view goes up with entry closed and entry stays closed, «Quitar» is idempotent, and the slide endpoint is refused unless «Oficiales» is up
- [ ] 2.6 Failing integration tests: `participants` is present for the lobby and for «Presentes», absent while a round is open or closed, alphabetical, excludes `left` and `removed`, includes a disabled delegate, and carries no id, status or participation field
- [ ] 2.7 Failing integration tests: «Electos» and «Decisiones» content in `publicState` matches 1.4 and 1.5 over real rows, and no content is sent for a view that is not in effect
- [ ] 2.8 Failing service tests with a `Proxy` gateway stub: every write emits `projector.changed` once, after commit, with only the view name
- [ ] 2.9 Failing integration tests: the display endpoint is refused until the round's result is shown, applies only to its round, and no state carries counts before the result is shown
- [ ] 2.10 Add the Prisma migration for `projector_controls` with its row per existing assembly, the presentation copy and the column drops, then regenerate the client
- [ ] 2.11 Add `ProjectorService`, the DTOs, the controller routes, the gateway method and the startup rearm. Remove `POST /moderator/presentation`, `PresentationService` and `presentation.state`
- [ ] 2.12 Update `apps/api/test/integration/presentation.spec.ts` to the new view and slide endpoints
- [ ] 2.12a Update the tests that name the removed pieces, failing first where behavior changes. `test/support/providers.ts`, `test/unit/connection-state.spec.ts` (controller constructor), `test/unit/di-smoke.spec.ts` (route list), `test/unit/layers.spec.ts` (drop the `voting.service.ts -> presentation.service.ts` edge), `test/integration/open-vote-guards.spec.ts` (the lock now covers `closed` as well), `tests/e2e/mocked/presentacion.spec.ts` and `tests/e2e/real-stack/presentation.spec.ts`
- [ ] 2.12b Failing tests for the operator log: `projector.view_changed` appears in the mesa log and the CSV, auto-clear rows carry their reason, `presentation.changed` rows already stored still render, `projector.settings_changed` stays out. Update `test/unit/operator-log.spec.ts` and `test/integration/operator-log.spec.ts`
- [ ] 2.13 Failing vote secrecy test in `vote-secrecy.spec.ts` style: no `projector` payload or notice holds a selection, token, session id or participation mark

## 3. Web

- [ ] 3.1 Failing mocked E2E in `tests/e2e/mocked/projector.spec.ts`: the lobby pages through every name alphabetically with no «+ N más», and the projector window has no control but fullscreen
- [ ] 3.2 Failing mocked E2E: the mesa puts up each of the five views and «Quitar» returns the flow's view, with names readable and paged by the settings
- [ ] 3.3 Failing mocked E2E: «Electos» never shows a preliminary result or an election with seats open
- [ ] 3.4 Failing mocked E2E: a vote opening takes the view down at once
- [ ] 3.5 Failing mocked E2E: auto-clear takes a view down after the duration, using the page clock override, and leaves it up with auto-clear off
- [ ] 3.6 Failing mocked E2E: the buttons are unavailable from open until the result shows or the vote is annulled
- [ ] 3.7 Failing mocked E2E: the QR button works with entry closed and does not open entry
- [ ] 3.8 Failing mocked E2E: «Votación» switches the projector between result and count, and the setting names what shows first after a close
- [ ] 3.9 Failing mocked E2E: settings persist across a mesa reload and a projector reload
- [ ] 3.10 Failing web unit test: the `serverTime` offset gives the same page under a skewed clock
- [ ] 3.11 Build `useProjector.ts` for the state, offset and refetch at expiry, and the «Proyector» controls and settings form on the screen from #148
- [ ] 3.12 Rebuild `ProjectorLobby.vue` and add the paged list, «Presentes», «Electos», «Decisiones» and QR views, and remove the count toggle from `Proyector.vue`
- [ ] 3.13 Move the «Ver resultado» / «Ver conteo» switch to «Votación»
- [ ] 3.14 Replace `usePresentacion.ts` with the new endpoints and keep previous, next and stop on «Oficiales»
- [ ] 3.15 Put every new string in `apps/web/src/locale/es.ts`, and update `locale.spec.ts` if it checks keys

## 4. Docs and verification

- [ ] 4.1 Update `docs/foundation/api-and-events.md` for the new endpoints, the `projector` block and the `projector.changed` notice, and remove the presentation endpoint
- [ ] 4.2 Update `docs/foundation/data-model.md` for `projector_controls` and `docs/foundation/state-transitions.md` for the lock
- [ ] 4.3 Update `apps/api/src/realtime/README.md` for the notice and the names rule, and `docs/scope.md` for the projector views
- [ ] 4.4 Run `db:generate`, `typecheck`, API unit tests, API integration tests on a disposable database, and `test:e2e` with its own `PLAYWRIGHT_WEB_PORT`
- [ ] 4.5 Scan the branch diff for added code comments
