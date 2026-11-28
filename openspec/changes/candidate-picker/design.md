## Context

A ballot option is a row in `ballot_options` with a text `label`. The mesa types each label in `ModeratorNewBallotForm.vue`, and `createRound` and `addCandidate` store it. Every later surface reads the stored label: ballots, counts, `official_result_options`, the positions chart, the acta, the CSV and XLSX exports, the projector and the realtime payloads. Runoff and repeat copy the label to the next vote's options.

The roster is `participant_sessions`. «Asistencia» edits names through `patchParticipant`, takes people out and returns them, and disables voting. Taking out, returning and disabling are refused while a vote is open. The regional secretary is a participant with `is_regional_secretary`.

Issue #150 asks for a link from a candidate to a delegate, so the name follows the roster. Decisions were settled with the product owner on 27 Nov 2026.

## Goals / Non-Goals

**Goals:**

- Let the mesa pick delegates and keep the link.
- Show one current name on every surface that names a candidate.
- Keep typed external candidates as they are.
- Keep the vote secrecy rules intact.

**Non-Goals:**

- Changing who is elected or how results are computed. The results engine takes option ids and stays as it is.
- Showing an already-elected badge in the search.
- Linking decision options. Decisions have no candidates.
- Projector nominations (#151) and the screen split (#148).

## Decisions

### D1. A nullable link on the ballot option

`ballot_options` gains `participant_session_id uuid null`, a foreign key to `participant_sessions` with `ON DELETE SET NULL`.

| Column | Meaning |
|---|---|
| `label` | Typed name, or for a linked candidate the name at the time of picking, used only if the link is lost |
| `participant_session_id` | The delegate the candidate is, or null for a typed name |

- A partial unique index on `(round_id, participant_session_id) WHERE participant_session_id IS NOT NULL` keeps one delegate off a ballot twice, in the database as well as the service.
- A check that the delegate belongs to the same assembly as the round cannot be a plain constraint. The service checks it under the assembly lock.
- Runoff creation and repeat copy both columns, so the link survives every vote of the election.

Alternative: a join table `ballot_option_candidates`. Rejected because the link is one optional value per option and a join table adds a second lookup everywhere.

Alternative: keep only the text label and update it when the delegate is renamed. Rejected because the label would hold two truths, and every future rename path would need to remember the update.

### D2. One resolver for every candidate name

New free-function module `voting/candidate-name.ts`.

- `candidateLabel(option)` returns `firstName lastName` of the linked delegate when the link is set, and `label` otherwise.
- A shared Prisma `select` fragment brings the delegate's names along with the option.
- Every read of `ballotOption.label` in `voting.service.ts`, `official-roster.service.ts` and the positions query goes through it. That covers round state, results, runoff candidates, `final` and `continuing`, official results, the chart, and `rankedCounts`.
- The results engine, the explanation builder and the web helpers keep working on option ids and the labels they receive. They never see the link.
- Realtime `round.opened`, `results.published` and the state payloads send the resolved name as `label`, as today.
- A unit test over the voting source fails when a file outside the resolver reads `ballotOption.label` directly.

The name format is `firstName lastName`, the same as `personName` in the operator log.

### D3. Roster search is a pure web helper

The mesa already holds the roster in its state. `searchRoster(people, query)` in `apps/web/src/roster-search.ts` takes plain data and returns people.

- It keeps people with status `active` and not the regional secretary. Disabled delegates stay in.
- It normalizes the query and the names with Unicode NFD, drops combining marks and lowercases them.
- A person matches when the query appears in the first name or the last name. An empty query returns no one.
- Results come in alphabetical order by last name, then first name, then id, so the order never depends on incidental order.

The server enforces eligibility again (D4), so the helper is a convenience and never the rule.

Alternative: a server search endpoint. Rejected because the roster is at most about 70 people and already on the mesa, and an endpoint adds a route with no gain.

### D4. API accepts a delegate or a typed name

Each candidate in `POST /moderator/assemblies/:assemblyId/rounds` (`options`) and in `POST /moderator/rounds/:roundId/candidates` is exactly one of `{ participantId }` or `{ label }`. Both or neither is a 422.

For a `participantId` the service checks, under the assembly lock:

- the delegate belongs to this assembly
- the status is `active`
- the delegate is not the regional secretary
- the delegate is not already on the ballot

A violation is a 422 with a Spanish message, never a silent correction. Disabled delegates pass.

The label of a linked option is stored as the delegate's name at that moment.

Duplicate checks compare the resolved names, case-insensitive, as the existing check does, and the unique index compares delegates. A typed name equal to a picked delegate's name is refused as a duplicate.

Runoff additions from the 3rd vote on keep the existing refusal of someone already elected in the election. For a linked candidate the check compares the delegate, and the typed check still compares names. UNCONFIRMED, see the question on elected delegates.

### D5. Renames reach every surface

The name is read live, so no data is rewritten when a delegate is renamed. After the transaction commits, `patchParticipant` emits `round.state` for each round that has an option linked to that delegate, in addition to the `participant.updated` it emits today. Clients already refetch authoritative state on `round.state`.

Name edits are refused today once the assembly is `in_progress` or the delegate has voted, which would stop a rename from reaching results and the acta. Issue #150 expects it to reach them, so `patchParticipant` accepts a name edit whenever no round is open and still refuses it while one is. The existing refusal stays for the `removed` status,. Take-out refuses only while a round is open, as D6 says. The resolver reads the name live either way.

### D6. A delegate who goes home stays a candidate

Taking a delegate out changes `participant_sessions.status` and nothing in `ballot_options`. The option keeps its link, so the name and the vote counts stay. The search hides the delegate from then on. Returning the delegate changes nothing on the ballot.

Taking out is refused while a vote is open, so a ballot never changes under an open vote. Picking and typing happen only on a draft, and `createRound` and `lockDraft` already refuse while any vote is open.

### D7. Assembly data deletion

«Borrar datos» deletes rounds first, then participant sessions, then the assembly. Deleting a round deletes its options, so the link row goes with the option. `ON DELETE SET NULL` also lets a session delete succeed when a round is somehow still present, and then the stored label survives only until the round is deleted by the same transaction. Nothing outlives the transaction. `VACUUM FULL` rewrites the tables as today.

A test deletes a completed assembly with linked candidates and checks that no option and no session of it remains.

### D8. Why the link cannot identify a voter

- The link joins an option to a delegate who is the candidate. It sits on `ballot_options`, which is written when the ballot is prepared, long before and apart from any vote.
- `anonymous_votes` still references only `(round_id, option_id)`. `participations` still references only the round and the session. Neither gains a column.
- A delegate who is a candidate and also voted has a `participations` row and a linked option. Neither row says which option the delegate chose, and the shuffle at close still breaks the `xmin` and physical order link between votes and receipts.
- The option row is inserted at preparation, so its `xmin` and position say nothing about when or by whom a vote was recorded.
- No event, payload or log gains the link. Realtime payloads carry the resolved name only. Moderator HTTP responses may carry the delegate id so the form can mark someone as already picked. Audit metadata for candidates keeps the label as typed or picked, as `personName` does for people.
- The ballot is a public list of candidates. Showing that a candidate is a delegate reveals nothing about who voted for whom.

### D9. Roster rules during an open vote

Picking and typing need a draft, so they never run during an open vote. The link adds no new way to change the roster. Renames, take-out, return and disable keep their existing refusals during an open vote. Joining stays closed during an open vote.

## Findings

Mismatches between this change and the current code:

- Candidates are plain text everywhere. `ballot_options` has no link to a delegate, and `createRound` and `addCandidate` accept only labels.
- Runoff and repeat copy `label` only.
- `patchParticipant` refuses name edits once the assembly is `in_progress` or the delegate has voted, so a rename cannot reach results or the acta as issue #150 expects.
- `patchParticipant` with `status: 'removed'` is allowed on a draft ballot's delegate. The issue covers going home, not removal.
- `addCandidate` refuses someone already elected in the election by comparing names. Issue #150 says the search shows no already-elected badge and says nothing about refusing the pick.
- `createRound` demands distinct labels, so two delegates with the same name cannot both be picked.
- The form `ModeratorNewBallotForm.vue` and the `newRunoffCandidate` input in `useMesa.ts` send `{ label }` only.
- `Position.elected` and `official_result_options` read labels directly and would not follow a rename.

## Risks / Trade-offs

- [A reader of `label` bypasses the resolver and shows a stale name] -> One resolver, a source test that fails on direct reads, and API tests that rename a delegate and read every surface.
- [Two delegates share a name and the ballot shows two identical lines] -> See the question on duplicate names.
- [Renaming after results changes what the acta says about a past vote] -> The issue asks for this. The operator log keeps the name each event had.
- [The mesa picks someone, who then leaves, and a phone shows the name of someone absent] -> Intended by the issue. The ballot is about nominations, not attendance.

## Migration Plan

One Prisma migration adds the column, the foreign key and the partial unique index. Existing options keep a null link and behave as typed names. No backfill, because no assembly data survives between assemblies.
