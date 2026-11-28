## Why

The projector changes screen by itself as votes open and close, but the mesa can put nothing on it except the officials slideshow. Delegates ask to see who is in the room or who has been elected. The lobby lists only the first 20 names behind «+ N más», and the «Ver resultado» / «Ver conteo» switch sits on the projector window, so someone must click on the projector computer. Issue #149 settled on 27 Nov 2026 that the voting flow drives the projector and the mesa puts views up on demand from the «Proyector» screen (#148).

## What Changes

- The projector window loses every control except fullscreen.
- The lobby shows every name in the room in alphabetical order, in pages that turn by themselves.
- The mesa puts up five on-demand views from «Proyector» («Presentes», «Electos», «Decisiones», «Oficiales», entry QR) and takes them down with «Quitar».
- On-demand buttons are unavailable from the moment a vote opens until its result is shown or the vote is annulled. Opening a vote replaces any on-demand view at once.
- «Electos» lists only elections with every seat filled and a published result. «Decisiones» lists each published decision's question and outcome, with no counts.
- Settings per assembly, stored on the server: auto-clear (on or off, with a duration), what appears first after a vote closes (result, count, or both alternating at an interval), items per page and seconds per page.
- «Votación» gets the «Ver resultado» / «Ver conteo» switch for the current vote, and the projector follows it.
- **BREAKING** `POST /moderator/presentation` and the `presentation.state` event go away. «Oficiales» becomes one of the on-demand views.

## Capabilities

### New Capabilities

- `projector-views`: what the projector shows from the flow and on demand, the lock around a vote, the entry QR, taking a view down and auto-clear.
- `projector-settings`: the stored settings, their defaults, paging and the timing rules.
- `projector-vote-display`: the result and count switch for the current vote and what shows first after a close.

### Modified Capabilities

None. `openspec/specs/` has no specs yet.

## Impact

- Database: a `projector_controls` table, one row per assembly, holds the on-demand view, its times, the settings and the current vote's display. `assemblies.presentation_active` is dropped and `presentation_slide` moves to the new table.
- API: a `ProjectorService` and a pure `projector-rules.ts`. New moderator endpoints for views, the slide, settings and the vote display. `GET public-state` and the mesa state gain a `projector` block. `openRound` clears the view in its own transaction.
- Realtime: one `projector.changed` notice to the public and moderator rooms, emitted after commit. State is recovered over HTTP.
- Web: the projector renders what the server says and pages by elapsed time. The mesa gains the «Proyector» controls and the «Votación» switch. Strings go in `apps/web/src/locale/es.ts`.
- Depends on #148 for the «Proyector» screen and «Votación» screen. Related: #76, #150, #151. #151 adds nominations to the projector and relies on the on-demand buttons staying available while nominating.
- Source issue: #149, decisions settled with the product owner on 27 Nov 2026.
