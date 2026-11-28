## Purpose

Defines how a linked candidate's name follows the roster on every screen and record, what happens when assembly data is deleted, and why the link cannot connect a voter to a vote.

## ADDED Requirements

### Requirement: A linked candidate shows the current roster name

A candidate picked from the roster SHALL show the delegate's current roster name on the mesa ballot, the phone ballot, the count, the result, the official roster, the positions chart, the acta, the exports and the projector. A typed candidate SHALL show the typed text.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: Name corrected in «Asistencia»

- **WHEN** Isaías Peres is a linked candidate and the mesa corrects the name to Isaías Pérez in «Asistencia»
- **THEN** every ballot, result, official entry and acta line for that candidate shows Isaías Pérez

#### Scenario: Typed name

- **WHEN** a candidate was typed as «Daniel»
- **THEN** every surface shows «Daniel»

### Requirement: Clients learn of a rename

After a rename commits, the system SHALL notify clients of each ballot that has a candidate linked to that delegate, so phones, the projector and the mesa refetch. The notice SHALL carry no name.

Source: design, to meet the requirement that every screen shows the current name. Realtime events are notices without delivery guarantees, so clients also recover state over HTTP.

#### Scenario: Open screens

- **WHEN** a delegate who is a candidate on a published ballot is renamed
- **THEN** the projector and the mesa show the new name after refetching

### Requirement: Name edits after the assembly starts

The mesa SHALL be able to edit a delegate's first and last name at any time before the assembly completes, except while a vote is open, so a rename reaches results and the acta. The refusal that blocks name edits once the assembly is in progress or the delegate has voted SHALL apply to setting the status `removed` only and SHALL NOT apply to name edits. Take-out SHALL keep refusing only while a vote is open.

Source: issue #150, which expects an edit in «Asistencia» to update every ballot, result and acta, and the open-vote rule recorded in the project memory of 8 Nov 2026.

#### Scenario: Rename between votes

- **WHEN** the assembly is in progress, no vote is open, and the mesa corrects the name of a delegate who already voted
- **THEN** the edit is accepted
- **AND** every result and the acta show the new name

#### Scenario: Rename during an open vote

- **WHEN** a vote is open and the mesa edits a delegate's name
- **THEN** the edit is refused with a 409 and the name is unchanged

### Requirement: Links connect candidates to delegates only

The link SHALL join a ballot option to the delegate it names and nothing else. The system SHALL NOT add any reference from a vote or a participation receipt to a candidate link, and SHALL NOT put the link in any broadcast, log or export.

Source: issue #150, settled with the product owner on 27 Nov 2026, and the vote secrecy rules in `docs/foundation/data-model.md`.

#### Scenario: Candidate who also voted

- **WHEN** a linked candidate also voted in that ballot
- **THEN** no row says which option that delegate chose
- **AND** the votes are still shuffled and unlinked from receipts at close

#### Scenario: Broadcasts

- **WHEN** a ballot with linked candidates is announced
- **THEN** the payloads carry the candidate names and option ids and no delegate id or session id

### Requirement: Roster rules during an open vote stay as they are

Picking, typing and removing candidates SHALL happen only while the ballot is a draft, so the roster and the ballot never change under an open vote. Renames, take-out, return and disabling SHALL stay refused while a vote is open.

Source: existing open-vote rule, recorded in the project memory of 8 Nov 2026 and enforced in `room.service.ts` and `voting.service.ts`.

#### Scenario: Open vote

- **WHEN** a vote is open
- **THEN** the mesa cannot add candidates and cannot rename, take out or disable a delegate

### Requirement: Assembly data deletion removes the links

Deleting a completed assembly's data SHALL remove every candidate, every link and every roster name of it, and the existing physical rewrite SHALL still run.

Source: Secretaría decision of October 2026 recorded in `docs/foundation/data-model.md`.

#### Scenario: Delete with linked candidates

- **WHEN** a completed assembly with linked candidates is deleted
- **THEN** no ballot option and no participant session of that assembly remains

### Requirement: Names in the operator log

The operator log SHALL keep the candidate name as it was at the time of each event, as it keeps `personName` for people today, and SHALL NOT be rewritten by a later rename.

Source: design. The issue says nothing about the log, and `docs/foundation/data-model.md` says log entries about a person keep the name they had then.

#### Scenario: Rename after a pick

- **WHEN** a delegate was picked as a candidate and later renamed
- **THEN** the log entry for the pick still shows the earlier name
