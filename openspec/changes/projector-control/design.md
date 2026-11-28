## Context

The projector decides its own view in `Proyector.vue` from the public state. The mesa can drive only the officials slideshow, through `POST /moderator/presentation` and two columns on `assemblies`. The result and count switch is a local `ref` on the projector window. The lobby names come from `public-state`, only while entry is open, in join order, capped at 21 slots.

Issue #149 settled on 27 Nov 2026 that the flow keeps driving the projector, the mesa adds on-demand views and settings, and the projector window becomes read-only except fullscreen. This change designs how the server stores that, how the projector learns it, and how time enters.

## Goals / Non-Goals

**Goals:**

- One place owns what is up on the projector, who may change it, and when it expires.
- The projector recovers its state over HTTP and treats Socket.IO as notices.
- Paging, auto-clear and alternation are pure functions of data and a time passed in.

**Non-Goals:**

- Nominations on the projector. #151 builds on the buttons staying available while nominating.
- The «Proyector» and «Votación» screens themselves. #148 builds them. This change adds their controls.
- The candidate search. #150.
- Changing who is elected or how a result is computed.
- A control channel from the projector window. It stays read-only.

## Decisions

### D1. The flow view stays on the client, the on-demand view comes from the server

The projector keeps computing its flow view from the public state, as it does today. The server adds one block that says whether an on-demand view covers it.

```
projector: {
  serverTime,
  onDemand: { view, shownAt, expiresAt, slide? } | null,
  settings: { autoClear, autoClearSeconds, afterClose, alternateSeconds, itemsPerPage, pageSeconds },
  voteDisplay: { roundId, face } | null,
  content?: ...
}
```

Alternative: move flow resolution to the server. Rejected because it rewrites a working view selector for no stated need, and the project prefers slow change in place.

### D2. One table, one pure rules module

A `projector_controls` table holds one row per assembly. It replaces `assemblies.presentation_active` and `presentation_slide`.

| Column | Meaning |
|---|---|
| `assembly_id` | Primary key, cascades with the assembly |
| `view` | `present`, `elected`, `decisions`, `officers`, `qr`, or null |
| `view_shown_at` | When the view went up. Page clock origin |
| `view_expires_at` | Null with auto-clear off |
| `officers_slide` | 0, 1 or 2 |
| `auto_clear_enabled`, `auto_clear_seconds` | Auto-clear |
| `after_close` | `result`, `count` or `alternate` |
| `alternate_seconds` | Alternation interval |
| `items_per_page`, `page_seconds` | Paging |
| `vote_display_round_id`, `vote_display` | The mesa's choice for one vote, `result` or `count` |

The migration inserts a row for every existing assembly and copies `presentation_active` into `view = 'officers'` and the slide into `officers_slide`. New assemblies get a row in the transaction that creates them.

`apps/api/src/voting/projector-rules.ts` holds the pure rules and imports no Prisma, Nest or Socket.IO. It exports named functions.

| Function | Rule |
|---|---|
| `effectiveView(control, voteInProgress, now)` | The on-demand view that counts. Null when a vote is in progress or `expiresAt <= now` |
| `expiryOf(shownAt, settings)` | `shownAt + seconds`, or null with auto-clear off |
| `canShowView(rounds)` | False while any round is `open` or `closed` |
| `parseSettings(input)` | Validates and returns settings or throws. Never clamps |
| `alphabetical(people)` | Order by last name, first name, then exact text |
| `electedGroups(rounds)` | Official elections only, grouped and ordered |
| `decisionRows(rounds)` | Question and outcome, no counts |

`ProjectorService` owns the writes and calls these. The layers spec already forbids free-function modules from importing providers, so `projector-rules.ts` falls under it.

### D3. Endpoints

All under the moderator bearer token. All take `assemblyId` in the path, as the mesa already knows it.

| Endpoint | Does |
|---|---|
| `PUT /moderator/assemblies/:assemblyId/projector/view` `{view}` | Puts a view up. `409` while a vote is open or closed, for every view. Restarts the clock |
| `DELETE /moderator/assemblies/:assemblyId/projector/view` | «Quitar». Idempotent |
| `PUT /moderator/assemblies/:assemblyId/projector/slide` `{slide}` | Moves «Oficiales». `409` unless `officers` is up |
| `PATCH /moderator/assemblies/:assemblyId/projector/settings` | Partial update, validated whole. `400` on bad values |
| `PUT /moderator/rounds/:roundId/projector/display` `{face}` | Result or count for that vote. `409` unless its result is shown |

`GET /assemblies/:assemblyCode/public-state` and `GET /moderator/assemblies/:assemblyId` return the `projector` block. `POST /moderator/presentation` goes away.

Each write takes `lockAssembly`, the same lock `openRound` takes, so a view cannot go up between the open check and the open. `openRound` sets `view = null` in its own transaction.

### D4. Lock rule

`canShowView` is false while any round of the assembly is `open` or `closed`. A `closed` round becomes `published` when its votes are separated (#76), so the lock ends at the same moment the result shows. A `draft` does not lock, which keeps #151's nominating state working.

«Quitar» is allowed at any time.

### D5. Content comes with the view

`public-state` includes content only for the view in effect, so the public room never receives more than it shows.

| View | Content |
|---|---|
| Lobby (flow) | `participants`, alphabetical, all of them |
| `present` | `participants`, the same query |
| `elected` | Groups of elected names from `electedGroups` |
| `decisions` | Rows of question and outcome |
| `officers` | Today's `positions` and `officers_slide` |
| `qr` | `joinUrl` |

`participants` is included only when the effective view is the lobby or `present`. It is never included while a round is open or closed, which keeps the rule in `apps/api/src/realtime/README.md`. The names carry no id, no participation state and no disabled mark.

The people query is `status = 'active'`. Disabled delegates stay in. People who went home (`left`) and removed people are out. Whether the regional secretary is listed is an open question. The query follows the issue's words and includes them until the product owner answers.

`electedGroups` reads, per election root, whether the seats are filled and the settling round is `published`. A committee needs `memberCount` elected, an office needs one. The members keep their `seat_order`. Elections order by the root round's `opened_at`.

### D6. How the projector learns state

State is authoritative over HTTP. The projector fetches `public-state` on connect and on reconnect, as it does today. Socket.IO adds one notice, `projector.changed`, sent after the transaction commits to the public and moderator rooms. The payload is `{ view }`. It carries no names, tokens or session ids. A client that receives it refetches.

Auto-clear works two ways. Every read applies `effectiveView(control, ..., now)`, so an expired view never shows even if the notice was missed. A timer per assembly, armed when a view goes up, calls `ProjectorService.clearIfExpired(assemblyId, now)` and emits the notice. On startup the service clears the views already past their expiry and arms timers for the rest. The projector also schedules one refetch at `expiresAt` converted to its clock.

`presentation.state` and its optimistic client update go away. The notice replaces them.

### D7. Time enters as an argument

- `ProjectorService` methods take `now: Date`. Controllers pass `new Date()`. Tests pass fixed dates.
- `projector-rules.ts` never calls `Date.now()`.
- The web side has `apps/web/src/projector-paging.ts` with pure functions. They take elapsed milliseconds, not a clock.

| Function | Rule |
|---|---|
| `pageCount(total, perPage)` | At least 1 |
| `pageIndexAt(total, perPage, pageMs, elapsedMs)` | `floor(elapsed / pageMs) mod pages`, 0 when one page or empty |
| `pageItems(items, perPage, index)` | The slice |
| `faceAt(display, elapsedMs)` | `result` or `count` for the alternation, or the pinned choice |

The projector takes `serverTime` from each state response and keeps `offset = serverTime - clientNow`. Elapsed for an on-demand view is `clientNow + offset - shownAt`. The lobby has no server origin and starts its clock when the view began on that projector.

### D8. The vote display

`voteDisplay` stores the mesa's choice for one round. The projector uses it only when `roundId` equals the current round, so a new vote starts from `after_close` by construction. Alternation counts from the round's `published_at`. What a vote with no result view shows is an open question, see Findings.

The mesa switch moves from the projector window to «Votación» and writes through the display endpoint. Writing it emits `projector.changed`.

### D9. Operator log

Today `presentation.changed` is in the operator log catalogue, so the mesa log and its CSV show each slideshow start and stop. Removing the endpoint must not drop that history.

- `projector.view_changed` joins the catalogue and `LOGGED_ACTIONS`, kind «Resultados», with the view name. It replaces `presentation.changed` for new rows. Auto-clear writes it with `reason: 'auto_clear'`.
- `presentation.changed` stays in the catalogue so rows already written keep showing.
- `projector.settings_changed` is an audit row outside `LOGGED_ACTIONS`, because nothing says the mesa log should show settings. UNCONFIRMED.
- The CSV gains the new rows, so its tests change.

### D10. Vote secrecy

| Rule | How this change respects it |
|---|---|
| `AnonymousVote` has no participant reference | No new link. The switch stores a round id and a word |
| Votes unlinked before any result | The display endpoint and the state carry counts only for a round that is shown |
| Notices after commit, with no tokens, selections or session ids | `projector.changed` carries a view name and is emitted after the transaction |
| Names hidden during a vote | `participants` is withheld while a round is open or closed |
| Roster names carry no vote state | The people query selects first and last name only |
| Backups refuse while a ballot is open | The new table holds no vote data. The script does not change |

### D11. Spanish strings

All new on-screen text goes in `apps/web/src/locale/es.ts`. Labels from the issue are fixed. The empty-state messages for «Electos» and «Decisiones» are UNCONFIRMED until the product owner words them.

## Findings

Mismatches between the issue and the current code.

- The issue ends the lock when the mesa publishes or annuls the vote. #76 removed the publish action, and a vote becomes `published` by itself on separation. The change locks until `published` or `annulled`.
- The lobby sorts by join order, caps at 21 slots, shows «+ N más» and truncates each name with an ellipsis. The issue wants every name, alphabetical, in full.
- `public-state` includes names only while the assembly is `lobby_open`. «Presentes» needs them between votes with entry closed.
- The result and count switch is a local `ref` (`showCount`) on the projector window, per browser. The issue wants it on «Votación» and shared.
- The projector window has a count toggle as well as fullscreen. The issue allows only fullscreen.
- The officials slideshow lives in `assemblies.presentation_active` and `presentation_slide` with its own endpoint and event. It is not one of several on-demand views and takes no part in a lock or an auto-clear. It is refused only while a round is `open`, not while one is `closed`.
- The slideshow state has no clock, so «Oficiales» has no expiry today.
- «Electos» in the issue needs a complete election with a published result. The code's notion of official is `official_results.registered_at`, set by «Agregar a oficiales». The two differ for an election that is complete and published but not yet registered.
- The mesa state exposes no projector settings, and no setting exists in the schema.
- The projector shows the count when a vote has no result view, such as one that sends candidates to a runoff. The issue does not say what the switch and the settings do for such a vote. UNCONFIRMED, and the change builds no rule for it.
- The projector shows the entry QR only inside the lobby view, so it cannot show it with entry closed.

## Risks / Trade-offs

- [Dropping `presentation_active` changes a shipped endpoint] → The web moves in the same change, and nothing deploys before the next assembly.
- [A timer per assembly can die with the process] → Every read applies the expiry, and startup rearms timers.
- [Projector and mesa clocks differ] → The projector offsets by `serverTime`. The tests include a skewed clock.
- [Names reach the public state between votes] → Only while the lobby or «Presentes» is up, never during a vote, with no vote state attached.
- [Two lanes edit `voting.service.ts`] → The new logic lives in `ProjectorService` and `projector-rules.ts`. `voting.service.ts` changes only `publicState`, `moderatorAssembly` and `openRound`.

## Migration Plan

One Prisma migration creates `projector_controls`, inserts a row per existing assembly with the copied presentation state, and drops the two presentation columns. No backfill beyond that.

## Open Questions

The UNCONFIRMED items above are returned as questions to the product owner. The change does not build the affected behavior until each is answered.
