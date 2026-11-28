## Context

The mesa builds a ballot in `ModeratorNewBallotForm.vue`. The names sit in a local `ballotCandidates` array in `useMesa.ts`, shared by all three categories, until «Preparar papeleta» sends them to `createRound`, which writes a `draft` round with its options. `publicState` reads only `open`, `closed`, `published` and `annulled` rounds, so a draft never reaches the projector. A runoff is prepared as a `draft` when a vote closes, and from the 3rd vote on the mesa may add candidates to it (`addCandidate`).

Issue #151 settled on 27 Nov 2026 that the projector shows the nominations live. #149 gives the projector on-demand views and a lock that leaves `draft` unlocked on purpose. #150 gives candidates an optional link to a delegate and one resolver for names.

## Goals / Non-Goals

**Goals:**

- Hold the nominations on the server from the first name until the vote opens.
- Show them on the projector through the same recovery path as every other projector state.
- Keep one source of truth for each stage of the ballot.
- Keep the vote secrecy rules intact.

**Non-Goals:**

- Showing seats, such as «4 de 7». The issue asks for the names, the title and the count of names, and no decision covers seats (UNCONFIRMED, see the question on seats).
- Changing who may be elected or how a result is computed.
- Editing the candidates of a prepared ballot. The mesa cannot do that today and the issue does not ask for it.
- A new control that discards a prepared draft round. The issue assumes one exists and none does. See the question on discarding a prepared ballot.
- The roster search itself (#150), the on-demand views and settings (#149), and the screen split (#148).
- Nominations for decisions. A decision keeps today's behavior.

## Decisions

### D1. A list on the server, kept apart from rounds

Two tables hold the draft. A round is not used because `createRound` has validations, an audit row and a `draft` status that the mesa and the results flow read, and a half-built list would trip them.

`nomination_lists`, one row per assembly:

| Column | Meaning |
|---|---|
| `assembly_id` | Primary key, cascades with the assembly |
| `category` | `office`, `committee` or `decision`, the category the form is on |
| `position_id` | The «Cargo» position, null otherwise. Must belong to the assembly |
| `title` | The committee name or decision question, null for an office |
| `updated_at` | Last write |

`nomination_names`, many per list:

| Column | Meaning |
|---|---|
| `id` | Primary key |
| `assembly_id` | Foreign key to the list, cascades |
| `seq` | Identity column. The order the names were added |
| `label` | The typed name, or for a linked name the name at the time of picking |
| `participant_session_id` | Nullable link to a delegate, `ON DELETE SET NULL`, from #150 |

- A partial unique index on `(assembly_id, participant_session_id) WHERE participant_session_id IS NOT NULL` keeps a delegate off the list twice, in the database as well as the service.
- Numbers are never stored. A name's number is its place in `seq` order, so a removal closes the numbers up by construction.
- The list holds names for all three categories because the form shares one array today. Only `office` and `committee` lists are ever shown (D4).
- A list with no title shows nothing (D4), so the first name may arrive before the title.

Alternative: keep the names in the browser and send the whole list on every change. Rejected because two mesa tabs or a reload would lose or overwrite names, and the projector would depend on the browser that happened to send last.

Alternative: create the draft round at the first name and edit it. Rejected for the reason above, and because it would put an unprepared ballot in the mesa's round list.

### D2. Endpoints

All under the moderator bearer token. Each write takes `lockAssembly`, the lock `openRound` and `createRound` take, so a write cannot slip between an open check and the open.

| Endpoint | Does |
|---|---|
| `PUT /moderator/assemblies/:assemblyId/nominations` `{category, positionId?, title?}` | Creates or updates the header and keeps the names. `422` for a position outside the assembly or a title that is blank when present |
| `POST /moderator/assemblies/:assemblyId/nominations/names` `{participantId}` or `{label}` | Adds one name. `409` when no list exists. Returns the list |
| `DELETE /moderator/assemblies/:assemblyId/nominations/names/:nameId` | Removes one name. `404` for an unknown id. Returns the list |
| `DELETE /moderator/assemblies/:assemblyId/nominations` | Discards the list. Idempotent |

- Each name is exactly one of `participantId` or `label`, as in #150. Both or neither is a `422`.
- A write is refused with `409` while a round is `open` and once the assembly is `completed`, with the same messages `createRound` uses. A write during `closed` is allowed, because `createRound` allows it.
- A linked name goes through the same eligibility check as #150, extracted to a free function so `NominationsService` does not import `VotingService`. It refuses a delegate of another assembly, one who went home, the regional secretary and one already on the list. It allows a disabled delegate.
- A typed name is checked for blank and for a duplicate, comparing resolved names case-insensitively (UNCONFIRMED, see the question on list limits). The list holds at most 40 names (UNCONFIRMED, see the question on list limits).
- A write that changes anything emits `nominations.changed` after the commit (D6).

### D3. The list ends in three places

| Event | Effect on the list |
|---|---|
| `createRound` | Deletes the list in the same transaction that writes the draft round |
| `DELETE .../nominations` | Deletes it. This is the discard control |
| `completeAssembly` | Deletes it in the same transaction |

The ballot's candidates are the ones the form sends to `createRound`, as today. The form fills that array from the list, so the two agree. The server does not compare them, because the body stays authoritative for a round and a second rule would add a way for «Preparar papeleta» to fail.

«Borrar datos» needs no code. The list cascades with the assembly, and a test checks nothing of it remains.

### D4. What the projector shows, as a pure function

`apps/api/src/voting/nominations-rules.ts` holds one function and imports no Prisma, Nest or Socket.IO.

`nominationsOf(input)` takes plain data and returns `{ title, runoff, names } | null`. The input holds the assembly status, the rounds with their status, category, counting rule, title and ordered options (each with `isNew`), the list, and whether an on-demand view from #149 is in effect.

It returns null unless all of these hold, in this order.

1. The assembly is `lobby_open`, `lobby_closed` or `in_progress`. Entry state does not matter (UNCONFIRMED, see the question on entry still open).
2. No round is `open` or `closed`.
3. No on-demand view is in effect.
4. A source below yields at least one name and a title.

The source is the first that applies.

| Order | Source | Names | `runoff` |
|---|---|---|---|
| 1 | The list, when its category is `office` or `committee` and it has a name | The list in `seq` order | false |
| 2 | The latest `draft` round of the assembly, when it is an office or committee ballot made by «Preparar papeleta» | Its options in `order` | false |
| 3 | The latest `draft` round, when it is a runoff with at least one option marked `isNew` | Its options in `order`: those that continue, then the new ones | true |

- A repeat draft and a runoff with no new candidate give null. The flow keeps showing what it shows today.
- The title is the position label for an office and the list or round title otherwise. A list without a title gives null (UNCONFIRMED, see the question on a missing title).
- The latest draft means the draft with the newest `created_at`. When it does not qualify the function returns null and does not look at older drafts.
- The list wins over a draft round, so a mesa that starts a new list while an older prepared ballot waits sees the new list.
- A list that has lost its last name gives null (UNCONFIRMED, see the question on an empty list).
- Nothing in the function reads a clock.

Stage by stage, each stage has one source.

| Stage | Source |
|---|---|
| Building the list | `nomination_names` |
| Prepared, not open | The draft round's options |
| «Desempate» with an addition | The runoff draft's options |
| Open | None. The vote takes over |

Alternative: copy the round's options into the list at «Preparar papeleta» and again for runoffs. Rejected because it makes two copies of the same names that can drift, and every later edit of a runoff draft would need to remember the copy.

### D5. How the projector learns state

State is authoritative over HTTP. `GET /assemblies/:assemblyCode/public-state` gains a `nominations` block, present only when `nominationsOf` returns a value.

```
nominations: { title, runoff, count, names: string[] }
```

- Names are resolved through `candidateLabel` from #150, so a rename shows at once. The block carries no id, no participant id, no participation mark and no disabled mark.
- Because `nominationsOf` returns null while an on-demand view is in effect, the public room receives the names only when they are on screen. The same rule #149 applies to its own content.
- `GET /moderator/assemblies/:assemblyId` gains the full list for any category, with `id` and `participantId` per name, so the form can render it and remove a name. Moderator responses may carry the delegate id, as in #150.
- The projector's flow gains one branch. When the state holds `nominations`, the view is the nominating view. The branch sits after the completed and voting views and before the lobby, result and annulled views. The server already withholds the block while a round is `open` or `closed`, so the order cannot show nominations over a live vote.
- The nominating view numbers the names by position, shows `count` as «N nominados», and adds the «Desempate» tag when `runoff` is true.

### D6. Realtime

One new event, `nominations.changed`, sent to the public and moderator rooms after the transaction commits. The payload is empty. A client that receives it refetches state, as for every other notice.

- `useAssembly.ts` adds the event to the list that schedules a refresh.
- A prepared ballot, a runoff addition, a runoff removal, opening a vote and an annulment that discards a runoff already emit `round.state` after commit, and the projector already refetches on it. No second notice is needed for them.
- The notice is best effort, as `announceRound` is. A missed notice is corrected by the next poll or reconnect, and a test covers the projector recovering by HTTP with no socket.
- Taking an on-demand view down or letting it expire already sends `projector.changed` (#149). The refetch then returns the nominations.

### D7. Interaction with #149

| Case | Behavior |
|---|---|
| Nominating, no on-demand view | Nominations show |
| An on-demand view is put up | It covers the nominations. The server withholds the block |
| «Quitar», or auto-clear expires it | The next refetch brings the nominations back |
| A vote opens | #149 clears the view and the vote takes over |
| The first name arrives while an on-demand view is up | The view stays (UNCONFIRMED, see the question on a covering view) |

#149's lock leaves `draft` unlocked, so the buttons stay available all through nominating. This change adds no state to `projector_controls`.

### D8. Interaction with #150

- A linked name is stored with the delegate's id and the name at picking time. Every read goes through `candidateLabel`, so a correction in «Asistencia» shows on the projector after the next refetch.
- A rename that touches a nominated delegate emits `nominations.changed` after it commits, next to the `round.state` that #150 emits for prepared ballots.
- Taking a delegate out leaves the name and the link in the list, as #150 does for a ballot. Only the picker stops offering the delegate.
- Deleting a delegate's session sets the link to null, and the stored label stays as the fallback.
- #150's source test that fails on a direct read of an option label also covers `nomination_names.label`.

### D9. «Desempate»

The runoff draft exists as soon as a vote closes, but the result keeps showing until the next vote opens (#76). The nominations take over only once the mesa adds a candidate, which is allowed from the 3rd vote on. That addition is the moment the mesa is nominating, so it matches the first-name rule of this issue. Before it, the result already says who goes to the next vote. Removing the last added candidate ends the nominations and the result shows again. UNCONFIRMED, see the question on when a «Desempate» takes the screen.

The regional secretary added from the 4th vote on is a voter, not a candidate. She is not an option, so she is not in the list or the count.

### D10. Vote secrecy

| Rule | How this change respects it |
|---|---|
| `AnonymousVote` has no participant reference | No column is added to `anonymous_votes` or `participations` |
| `AnonymousVote` and `Participation` are inserted in one transaction | Not touched. Nomination writes are refused while a round is `open`, so no nomination row shares a transaction or a time window with a vote |
| Closing reinserts votes in random order, then `VACUUM FULL` | Not touched. The two tables hold no vote data, and `votes_unlinked_at` logic is unchanged |
| Settled rounds stay unpublished until unlinked | The block is withheld while a round is `closed`, so nothing about the next ballot replaces the «Preparando el resultado» state |
| Notices carry no tokens, selections or session ids, and come after commit | `nominations.changed` has an empty payload and is emitted after the transaction. The public block has names only |
| Names are hidden during a vote | The block is withheld while a round is `open` or `closed` |
| Names carry no vote state | The block has no participation, disabled or status mark. The link to a delegate stays on the server |
| Backups refuse while a ballot is open | The tables hold no vote data. `scripts/candidate-backup.sh` does not change |

A delegate who is nominated and also votes has a `nomination_names` row, now gone or never joined to any option, and a `participations` row. Nothing joins the two, and the name rows are deleted when the ballot is prepared.

### D11. Spanish strings

All new on-screen text goes in `apps/web/src/locale/es.ts`. «N nominados» comes from the issue. The singular, «1 nominado», is UNCONFIRMED wording. The discard control label «Descartar» is UNCONFIRMED. The tag reuses the existing `runoffTag`, «Desempate».

## Findings

Mismatches between the issue and the current code.

- The nominations exist only in the browser. `ballotCandidates` in `useMesa.ts` holds them until `createRound`, and no endpoint stores a name before the round exists.
- `publicState` selects only `open`, `closed`, `published` and `annulled` rounds. A draft never reaches the projector, so the prepared ballot and a runoff draft are invisible to it.
- The projector's flow in `Proyector.vue` has no nominating view. It falls to lobby, result, annulled, voting or completed.
- #76 says a prepared vote does not replace the shown result. The issue replaces the result at the first name. This change treats the names being built as separate from preparing a vote, and keeps the result up for a runoff until a candidate is added.
- No control discards a prepared draft. `resetBallotForm` runs only after `createRound`, no «Descartar» exists, and the only discarded draft is a runoff dropped by annulment (`round.runoff_discarded`). The issue assumes the mesa can discard.
- A draft round cannot lose candidates once prepared. Only a runoff from the 3rd vote on takes `addCandidate` and `removeCandidate`, and `lockCandidateDraft` refuses the first and second runoff. The issue's «Desempate shows the candidates who continue» can therefore show names only from the 3rd vote on.
- `createRound` refuses until entry is closed, but the mesa form takes names before that. A write to the list must work then, so it does not follow `createRound`'s entry check. Whether the projector waits for entry to close is UNCONFIRMED. The issue says the first name switches the projector and names no entry condition.
- The issue's discard criterion assumes a control that discards a prepared ballot. The code has none, so the criterion is covered here only for the list (D3) and is UNCONFIRMED for a prepared draft round.
- `useAssembly.ts` refreshes on a fixed list of events. `nominations.changed` is not in it.
- `apps/api/src/realtime/README.md` says the public state carries names only while the lobby is open. The nominating view adds a second case, candidate names, with no vote state.
- The code holds no check that keeps the regional secretary's name off a typed candidate. She is a voter and not an option today, so a typed name equal to hers goes through.

## Risks / Trade-offs

- [The form and the list diverge when two mesa tabs edit] → The server is the one list, the form renders the response, and the lock serializes writes. A duplicate is a `422`.
- [A missed notice leaves the projector on old names] → HTTP recovery on connect and the existing poll. A test runs with no socket.
- [The mesa types names while entry is still open and the projector leaves the lobby QR] → UNCONFIRMED. The recommendation shows the nominations whatever the entry state, so the lobby gives way at the first name. The product owner may decide that entry gates the view.
- [An old prepared ballot with an older list shadows a new one] → The list wins over a draft round, and the latest draft round wins over earlier ones.
- [A 40-name list does not fit on the screen] → The view lays names out in columns and a test checks 40 names with no scroll. Paging is not added.
- [Two lanes edit `voting.service.ts`] → The new logic lives in `NominationsService` and `nominations-rules.ts`. `voting.service.ts` changes `publicState`, `moderatorAssembly`, `createRound` and `completeAssembly`, each by a few lines.

## Migration Plan

One Prisma migration creates the two tables and the partial unique index. No backfill, because no assembly data survives between assemblies. The migration runs after #150's migration, which adds the delegate link on `ballot_options`.

## Open Questions

Each UNCONFIRMED item is returned to the product owner. The spec states the recommended behavior so the tests and tasks have a target. The affected tasks (1.1, 3.1) build that recommendation and change with the answer. Docs in group 4 state an item as a rule only after it is answered.

- **Discarding a prepared ballot.** The issue asks that the projector return to the flow when the mesa discards a ballot without opening it. The code has no control that discards a prepared draft round. Recommendation: this change covers discarding the list only, and a control for a prepared round is a separate issue.
- **Entry still open.** The issue says the first name switches the projector and names no entry condition. Recommendation: show the nominations on the first name whatever the entry state. The alternative keeps the lobby until entry closes.
- **List limits.** The 40-name limit and the case-insensitive duplicate check mirror the ballot's current behavior. No decision backs them. Recommendation: keep them so «Preparar papeleta» cannot fail on an accepted list.
- **Seats.** The issue asks for title, names and count. No decision says whether a commission's seat count appears. Recommendation: leave it out.
- **Missing title.** Recommendation: show nothing until the list has a title.
- **Emptied list.** Recommendation: when the last name is removed, return to what the flow shows.
- **A covering view.** Recommendation: an on-demand view already up when the first name arrives stays.
- **When a «Desempate» takes the screen.** Recommendation: when the mesa adds the first new candidate.
- **Wording.** «1 nominado» and «Descartar» are not given by the issue.
