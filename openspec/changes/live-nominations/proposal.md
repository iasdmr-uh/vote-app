## Why

While the mesa prepares a «Cargo» or «Comisión» ballot, the person leading the assembly looks at the projector to see who has been nominated, and it shows nothing about the ballot until the vote opens. For a long list, such as a 7-name commission, the room talks over itself and loses count of how many names are in. The list lives only in the mesa's browser until «Preparar papeleta», so no other screen can show it. Issue #151 settled on 27 Nov 2026 that the projector shows the nominations live, numbered, with a count. The server must therefore hold the names while the mesa builds the list.

## What Changes

- The server holds the draft nominations of the ballot the mesa is preparing, one list per assembly. The mesa form reads and writes that list, so a reloaded mesa and the projector agree.
- When the list for a «Cargo» or «Comisión» ballot has its first name, the projector switches to the nominations on its own. It shows the ballot's title, the names numbered in the order added, and a count such as «4 nominados».
- Each name added or removed reaches the projector at once, and the numbers close up after a removal.
- The nominations stay up after «Preparar papeleta», showing the ballot's own candidates, until the mesa opens the vote. Opening the vote replaces them with the live vote.
- The on-demand views from #149 stay available while nominating. Taking one down returns the projector to the nominations.
- A «Desempate» shows the candidates who continue, and a candidate the mesa adds from the 3rd vote on appears like any other nomination.
- Discarding the list returns the projector to what the voting flow shows. Decision ballots keep today's behavior.
- A projector that reloads or reconnects recovers the current nominations over HTTP. Socket.IO only sends a notice.
- The regional secretary is never nominated and never appears in the list.

## Capabilities

### New Capabilities

- `draft-nominations`: the server-held list, how names are added and removed, who may be nominated, how the list ends, and how it respects vote secrecy.
- `nominations-view`: when the projector shows the nominations, what it shows, how it yields to the vote and to on-demand views, and how it recovers after a reload.

### Modified Capabilities

None. `openspec/specs/` has no specs yet.

## Impact

- Database: `nomination_lists` (one row per assembly) and `nomination_names`, both cascading with the assembly. A name carries an optional link to a delegate and a partial unique index per list, built on the link from #150.
- API: a `NominationsService` and a pure `nominations-rules.ts`. Four moderator endpoints write the list. `GET public-state` gains a `nominations` block and the mesa state gains the full list. `createRound` and `completeAssembly` end the list in their own transactions.
- Realtime: one `nominations.changed` notice to the public and moderator rooms, emitted after commit with an empty payload. Changes to prepared and runoff drafts already ride on `round.state`.
- Web: `ModeratorNewBallotForm.vue` and `useMesa.ts` write names through the API. `Proyector.vue` gains a nominating view in its flow. New Spanish strings go in `apps/web/src/locale/es.ts`.
- Depends on #149 for the on-demand views and the lock, and on #150 for linked candidates, the name resolver and the eligibility check. Related: #148.
- Source issue: #151, decisions settled with the product owner on 27 Nov 2026.
