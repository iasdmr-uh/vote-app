## Purpose

Defines the list of nominations the server holds while the mesa builds a ballot, who may be on it, when it can change, how it ends, and how it respects vote secrecy.

## ADDED Requirements

### Requirement: The server holds the draft list

The system SHALL keep one list of draft nominations per assembly, with the ballot's category, its position or title, and the names in the order they were added. A reloaded mesa SHALL show the same list as the projector.

Source: issue #151, settled with the product owner on 27 Nov 2026.

#### Scenario: Mesa reloads while nominating

- **WHEN** the mesa has added four names and reloads the page
- **THEN** the form shows the same four names in the same order

### Requirement: Names are added and removed one at a time

The mesa SHALL add a name as a delegate picked from the roster or as typed text, and SHALL remove any name. Each name SHALL be exactly one of the two.

Source: issue #151 for adding and removing, and issue #150 for the two kinds of name.

#### Scenario: Both kinds at once

- **WHEN** a request carries both a delegate and a typed text
- **THEN** the system refuses it as invalid

### Requirement: List limits

UNCONFIRMED. No decision backs these limits. A name already on the list, compared case-insensitively by its resolved text, SHALL be refused, and the list SHALL hold at most 40 names. Both mirror the ballot's current behavior, so «Preparar papeleta» cannot fail on an accepted list.

#### Scenario: Duplicate

- **WHEN** «Daniel» is on the list and the mesa types «daniel»
- **THEN** the system refuses the name and the list does not change

### Requirement: The regional secretary is never nominated

The system SHALL NOT accept the regional secretary as a linked name and SHALL NOT offer her in the roster search for nominations. She is a secret voter on a tie from the 4th vote on and is not a candidate.

Source: product owner, 27 Nov 2026 ("secretary should not be eligible"), and `docs/scope.md` section 8, rule 17. This change reads the decision as covering nominations only. #149 reads it as covering the lobby and «Presentes».

#### Scenario: Picking her

- **WHEN** the mesa tries to add the regional secretary as a delegate
- **THEN** the system refuses the name and the list does not change

### Requirement: Only eligible delegates may be linked

A linked name SHALL belong to a delegate of the same assembly who has not gone home. A disabled delegate SHALL be allowed. A delegate already on the list SHALL be refused, and the database SHALL enforce it as well.

Source: issue #150, settled with the product owner on 27 Nov 2026, and `docs/scope.md` section 8, rule 15 on disabled delegates.

#### Scenario: Delegate who went home

- **WHEN** the mesa tries to nominate a delegate who went home
- **THEN** the system refuses the name

### Requirement: Names can change only between votes

The system SHALL refuse every change to the list while a round is open and once the assembly is completed. It SHALL allow changes while entry is open or closed and during the closed state of a round.

Source: `docs/scope.md` section 8, rule 5 (8 Nov 2026, #78), which bars preparing a ballot during an open vote. Allowing writes before entry closes keeps today's form working.

#### Scenario: Open vote

- **WHEN** a vote is open and the mesa adds a name
- **THEN** the system refuses it with the same message as «Preparar papeleta» during an open vote

#### Scenario: Concurrent open

- **WHEN** a name is added at the same moment the mesa opens a vote
- **THEN** both take the assembly lock, so the write is either applied before the vote opens or refused

### Requirement: Names follow the roster

A linked name SHALL show the delegate's current name. A delegate who goes home SHALL stay on the list.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: Rename

- **WHEN** a nominated delegate's name is corrected in «Asistencia»
- **THEN** the mesa form and the projector show the new name after refetching

### Requirement: The list ends with the ballot

The system SHALL delete the list when «Preparar papeleta» creates the draft round, when the mesa discards it, and when the assembly completes. The candidates of a prepared ballot SHALL stay those the form sends to «Preparar papeleta».

Source: issue #151 for discarding and for the nominations ending with the vote. The rest is design, so the list never outlives the stage it belongs to.

#### Scenario: Prepare

- **WHEN** the mesa prepares the ballot
- **THEN** the draft round exists and the list is gone in the same commit

#### Scenario: Discard

- **WHEN** the mesa discards the list
- **THEN** the list is gone and a second discard also succeeds

### Requirement: Decision ballots keep today's behavior

A decision ballot SHALL NOT be shown as nominations. Switching the form to a decision SHALL delete the list.

Source: issue #151, settled with the product owner on 27 Nov 2026.

#### Scenario: Category switch

- **WHEN** the mesa has three names for a commission and switches the form to a decision
- **THEN** the list is gone and the form keeps its local state as it does today

### Requirement: A missing title

UNCONFIRMED. The system SHALL show nothing for a list with no position or title yet. The issue does not say what the projector shows between the first name and the title.

### Requirement: Nominations respect vote secrecy

The nomination tables SHALL hold names only. They SHALL NOT reference a participation, a vote or a voter, and no vote table SHALL reference them. The system SHALL emit the change notice after the transaction commits with an empty payload. Deleting the assembly's data SHALL delete the list.

Source: `docs/foundation/data-model.md` and the vote secrecy rules in `CLAUDE.md`.

#### Scenario: Delete data

- **WHEN** the mesa deletes the assembly's data
- **THEN** no row remains in either nomination table
