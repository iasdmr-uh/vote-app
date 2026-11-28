## 1. Tests first: pure rules

- [ ] 1.1 Add `apps/api/test/unit/nominations-rules.spec.ts`. Cover the entry state, an open or closed round, an on-demand view, the three sources and their priority, a runoff with and without an added candidate, a repeat draft, the latest draft, an empty list, a decision list, and a completed assembly. Items marked UNCONFIRMED in the spec are tested as the recommended behavior and change with the product owner's answer
- [ ] 1.2 Add property tests for the same file. Numbers are 1 to N in order, the count equals the names, and the result is null whenever a round is open or closed
- [ ] 1.3 Implement `apps/api/src/voting/nominations-rules.ts` so these pass

## 2. Tests first: service and endpoints

- [ ] 2.1 Add `apps/api/test/unit/nominations.service.spec.ts`, built like the other service tests. Cover add, remove, discard, header update, the eligibility refusals including the regional secretary, a delegate who went home, a disabled delegate, a duplicate, the 40 limit, an open round and a completed assembly
- [ ] 2.2 Extend `apps/api/test/unit/realtime.spec.ts` for `nominations.changed`. It is emitted after commit, has an empty payload, goes to the public and moderator rooms, and a failed write emits nothing
- [ ] 2.3 Extend `apps/api/test/unit/layers.spec.ts`. `nominations-rules.ts` imports no Prisma, Nest or Socket.IO, and `NominationsService` does not import `VotingService`. Extend #150's check for direct label reads to `nomination_names`
- [ ] 2.4 Add `apps/api/test/integration/nominations.spec.ts`. Cover the migration and the partial unique index, concurrent writes against `openRound` under the lock, `createRound` deleting the list in its transaction, `completeAssembly` deleting it, and a rename reaching the public block
- [ ] 2.5 Extend `apps/api/test/integration/vote-secrecy.spec.ts`. The public state has no nominations while a round is open or closed, and the block has no ids
- [ ] 2.6 Extend `apps/api/test/integration/assembly-deletion.spec.ts`. No nomination row remains after «Borrar datos»
- [ ] 2.7 Add the Prisma migration, `NominationsService` and the four moderator endpoints. Extend `publicState`, `moderatorAssembly`, `createRound` and `completeAssembly`

## 3. Tests first: web

- [ ] 3.1 Add `tests/e2e/mocked/nominations.spec.ts`. Cover names appearing and disappearing with numbers closing up, the count, the first name switching from the lobby and from a shown result, entry still open, the vote taking over, an on-demand view coming and going, a reload recovering the list, a socket-free recovery, a «Desempate» with and without an added candidate, the list discard, and 40 names fitting without a scroll
- [ ] 3.2 Extend the mesa form tests in `tests/e2e/mocked/` for adding, removing and discarding through the API, and for the regional secretary missing from the picker
- [ ] 3.3 Add the nominating view to `Proyector.vue` and the strings to `apps/web/src/locale/es.ts`
- [ ] 3.4 Add `nominations.changed` to the refresh events in `useAssembly.ts`
- [ ] 3.5 Switch `ModeratorNewBallotForm.vue` and `useMesa.ts` to write names through the API and to render the server list

## 4. Docs

- [ ] 4.1 Update `apps/api/src/realtime/README.md` with the new notice and the public state rule
- [ ] 4.2 Update `docs/foundation/data-model.md` and `docs/foundation/state-transitions.md` for the two tables and the list's life
- [ ] 4.3 Update `docs/scope.md` with the nominations rule and the secretary decision

## 5. Validation

- [ ] 5.1 Run `npm run typecheck`, `npm test --workspace @asdmr/api`, and `npm run test:e2e` once at the end
