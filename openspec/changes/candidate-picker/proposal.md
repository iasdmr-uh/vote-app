## Why

Commissions are made up of people at the assembly, and most «Cargo» candidates are in the room too. Today the mesa types every candidate by hand, although the roster already holds each delegate's name. A typed name can drift from the roster, and a correction in «Asistencia» never reaches the ballot. Issue #150 asks the mesa to pick delegates from the roster and keep the link, so one name is shown everywhere. Decisions were settled with the product owner on 27 Nov 2026.

## What Changes

- «Preparar papeleta» for «Cargo» and «Comisión» offers a roster search. Picking a result adds that delegate as a candidate.
- The search matches any part of the first or last name, ignoring case and accents. It leaves out people who went home and the regional secretary, and it includes disabled delegates. It shows no already-elected badge.
- A picked candidate stays linked to the delegate. Ballots, results, the official roster, the acta, exports and the projector always show the delegate's current roster name.
- A typed name stays plain text, as today. Someone who went home is nominated this way.
- The same delegate cannot be added twice to one ballot.
- Runoff candidates added from the 3rd vote on use the same search.
- A linked candidate who goes home later stays on the ballot and keeps the link.
- The link connects a candidate to a delegate and never a voter to a vote.

## Capabilities

### New Capabilities

- `candidate-picker`: who the mesa can pick, how the search matches, how linked and typed candidates coexist, duplicate handling, and runoff additions.
- `candidate-names`: how a linked candidate's name follows the roster on every screen and record, what survives data deletion, and why the link cannot identify a voter.

### Modified Capabilities

None. `openspec/specs/` has no specs yet.

## Impact

- Database: `ballot_options` gains a nullable `participant_session_id` with a partial unique index per round. `label` stays as the name for typed candidates and as a fallback for linked ones.
- API: `POST /moderator/assemblies/:id/rounds` and `POST /moderator/rounds/:roundId/candidates` accept `participantId` or `label` for each candidate. One module resolves every candidate name. Runoff and repeat copy the link. Renaming a delegate notifies clients of the ballots it touches.
- Realtime: no new event and no new payload field. Public and participant payloads carry the resolved name only, never the link.
- Web: `ModeratorNewBallotForm.vue` and the runoff candidate input gain the roster search, backed by a pure matching helper. New Spanish strings go in `apps/web/src/locale/es.ts`.
- Docs: `docs/foundation/data-model.md` and `docs/foundation/api-and-events.md`.
- Source issue: #150. Related: #148, #149, #151. #151 shows nominations on the projector and reads names through the same resolver.
