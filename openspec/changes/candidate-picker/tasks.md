## 1. Name resolver and link

- [ ] 1.1 Failing unit tests in `apps/api/test/unit/candidate-name.spec.ts`: a linked option resolves to `firstName lastName`, a typed option to its label, a lost link falls back to the stored label
- [ ] 1.2 Failing unit test in `apps/api/test/unit/layers.spec.ts`: no voting file outside `candidate-name.ts` reads `ballotOption.label` directly
- [ ] 1.3 Failing integration spec `apps/api/test/integration/candidate-link.spec.ts`: the partial unique index refuses the same delegate twice on one round, and allows many typed options with a null link
- [ ] 1.4 Migration adding `participant_session_id`, the foreign key with `ON DELETE SET NULL` and the partial unique index, then `db:generate`
- [ ] 1.5 Add `voting/candidate-name.ts` and route every candidate name read in `voting.service.ts`, `official-roster.service.ts` and the positions query through it

## 2. Picking and typing in the API

- [ ] 2.1 Failing API unit tests in `apps/api/test/unit/committee-ballot.spec.ts`: a candidate is exactly one of `participantId` or `label`, and both or neither is a 422
- [ ] 2.2 Failing service tests: a pick of a delegate who went home, the regional secretary, a delegate of another assembly or a duplicate is refused, and a disabled delegate is accepted
- [ ] 2.3 Failing service tests: a typed name equal to a picked delegate's name is refused, and a typed external name is stored with no link
- [ ] 2.4 Failing service tests: runoff and repeat copy the link, and `addCandidate` for the 3rd vote on accepts a delegate and marks it new
- [ ] 2.5 Failing service test: taking a linked candidate out of the room leaves the option, the link and the votes unchanged
- [ ] 2.6 Accept `participantId` or `label` in `CreateRoundDto` options and the candidate DTO, validate under the assembly lock, and copy the link in runoff and repeat

## 3. Names follow the roster

- [ ] 3.1 Failing integration spec `apps/api/test/integration/candidate-names.spec.ts`: with the assembly in progress, rename a linked delegate who voted, then read mesa, public and participant state, counts, `final` and `continuing`, the official result, the positions chart and the explanation, and each shows the new name
- [ ] 3.2 Failing service test: a rename emits `round.state` once for each round with a linked candidate, with no name in the payload
- [ ] 3.3 Failing unit test in `apps/api/test/unit/realtime.spec.ts`: no payload that carries options includes a delegate or session id
- [ ] 3.4 Failing integration test in `apps/api/test/integration/vote-secrecy.spec.ts`: with a linked candidate who also voted, `anonymous_votes` and `participations` have no new column and the close still unlinks the votes
- [ ] 3.5 Failing integration test: the operator log entry for a pick keeps the name it had, after a rename
- [ ] 3.6 Emit `round.state` after a rename commits in `patchParticipant`
- [ ] 3.7 Failing service tests in `apps/api/test/unit/room.spec.ts`: a name edit of a delegate who voted is accepted while the assembly is in progress with no open round, is refused with a 409 while a round is open, and setting status `removed` stays refused once the assembly is in progress
- [ ] 3.8 Change `patchParticipant` so name edits are refused only while a round is open, and the in-progress and has-voted refusal applies to status `removed` only

## 4. Data deletion

- [ ] 4.1 Failing integration test in `apps/api/test/integration/assembly-deletion.spec.ts`: deleting a completed assembly with linked candidates leaves no option and no session of it, and the vacuum still runs
- [ ] 4.2 Confirm the deletion order and the foreign key action satisfy 4.1

## 5. Web

- [ ] 5.1 Failing web unit tests in `apps/web/test/unit/roster-search.spec.ts`: any part of the first or last name, case, accents, empty query, exclusions of people who went home and the regional secretary, disabled included, a defined order
- [ ] 5.2 Failing mocked E2E tests in `tests/e2e/mocked/candidate-picker.spec.ts`: search, pick, a typed external name, the same delegate refused twice, and a person who went home not offered
- [ ] 5.3 Failing mocked E2E test: the 3rd vote candidate input uses the same search and still accepts a typed name
- [ ] 5.4 Failing mocked E2E test: a renamed delegate shows the new name on the ballot after the refetch
- [ ] 5.5 Add `roster-search.ts`, the search in `ModeratorNewBallotForm.vue` and the runoff input, send `participantId` or `label`, and keep Spanish text in `apps/web/src/locale/es.ts`
- [ ] 5.6 Keep the decision form without the search

## 6. Docs and verification

- [ ] 6.1 Update `docs/foundation/data-model.md` for the link, the resolver and the secrecy argument, and `docs/foundation/api-and-events.md` for the candidate bodies and the rename notice
- [ ] 6.2 Update `docs/rules.md` where it describes how the mesa nominates
- [ ] 6.3 Run `db:generate`, `typecheck`, API tests on a disposable database, `test:e2e` with `PLAYWRIGHT_WEB_PORT` set
- [ ] 6.4 Scan the branch diff for added code comments and em dashes
