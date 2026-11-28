## Purpose

Defines how the mesa picks delegates from the roster as candidates for a «Cargo» or «Comisión» ballot, who the search offers, how it matches, and how picked and typed candidates coexist.

## ADDED Requirements

### Requirement: The mesa picks candidates from a roster search

«Preparar papeleta» for «Cargo» and «Comisión» SHALL offer a search over the roster. Picking a result SHALL add that delegate as a candidate.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: Pick a delegate

- **WHEN** the mesa prepares a committee ballot and picks Isaías from the search
- **THEN** Isaías is a candidate on the ballot

### Requirement: The search offers the right people

The search SHALL offer every delegate in the assembly except people who went home and the regional secretary. It SHALL include disabled delegates. It SHALL NOT mark anyone as already elected.

Source: issue #150, settled with the product owner on 27 Nov 2026. The server SHALL refuse a pick outside this set with an error, so the rule does not depend on the screen.

#### Scenario: Someone went home

- **WHEN** Jeremías was taken out of the room
- **THEN** the search never offers Jeremías

#### Scenario: Regional secretary

- **WHEN** the regional secretary is in the assembly
- **THEN** the search never offers the regional secretary

#### Scenario: Disabled delegate

- **WHEN** Ezequiel is disabled and still in the room
- **THEN** the search offers Ezequiel

#### Scenario: Server refuses an outside pick

- **WHEN** a request picks a delegate who went home, the regional secretary, or a delegate of another assembly
- **THEN** the system refuses with an error and the ballot is unchanged

### Requirement: The search matches names loosely

The search SHALL match when the query appears in any part of the first or last name, ignoring case and accents. An empty query SHALL offer no one. Results SHALL come in alphabetical order by last name, then first name.

Source: issue #150, settled with the product owner on 27 Nov 2026. The alphabetical order is a design choice that gives a defined order, and the issue does not set it.

#### Scenario: Accent and case

- **WHEN** the mesa types «isaias»
- **THEN** the search offers Isaías

#### Scenario: Middle of a name

- **WHEN** the mesa types «rem» and a delegate is named Jeremías
- **THEN** the search offers Jeremías

### Requirement: The mesa can still type an external candidate

The mesa SHALL be able to type a name for someone outside the meeting, and the system SHALL store it as plain text with no link. Someone who went home is nominated this way.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: External name

- **WHEN** the mesa types «Daniel» for someone who is not in the room
- **THEN** «Daniel» is a candidate with no link to the roster

#### Scenario: Neither or both

- **WHEN** a request names a candidate with both a delegate and a typed name, or with neither
- **THEN** the system refuses with an error

### Requirement: A delegate appears once on a ballot

The system SHALL refuse to add the same delegate to one ballot twice. It SHALL also refuse a typed name equal to a candidate already on the ballot, ignoring case, using the name the ballot shows.

Source: issue #150, settled with the product owner on 27 Nov 2026 for the same delegate. The typed-name check keeps the existing rule that ballot names are distinct.

#### Scenario: Same delegate twice

- **WHEN** Isaías is already on the ballot and the mesa picks Isaías again
- **THEN** the system refuses and the ballot is unchanged

#### Scenario: Typed name of a picked delegate

- **WHEN** Isaías Pérez is on the ballot as a delegate and the mesa types «isaías pérez»
- **THEN** the system refuses

### Requirement: Runoff additions use the same search

Candidates the mesa adds from the 3rd vote of an election on SHALL be picked with the same search and rules, and typing an external name SHALL stay possible.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: Pick for the 3rd vote

- **WHEN** the mesa adds a candidate to the 3rd vote of a committee
- **THEN** the search offers the same people as for a new ballot
- **AND** the picked delegate is marked as a new candidate

### Requirement: A candidate who goes home stays on the ballot

A linked candidate whose delegate goes home later SHALL stay on the ballot, keep the link and keep their votes. The search SHALL stop offering that delegate.

Source: issue #150, settled with the product owner on 27 Nov 2026.

#### Scenario: Goes home after the ballot is prepared

- **WHEN** Isaías is a linked candidate on a prepared ballot
- **AND** the mesa takes Isaías out of the room
- **THEN** Isaías stays on the ballot with the same name

### Requirement: Decisions take no candidates

The roster search SHALL NOT appear for decisions.

Source: issue #150 scopes the picker to «Cargo» and «Comisión», settled with the product owner on 27 Nov 2026.

#### Scenario: Decision ballot

- **WHEN** the mesa prepares a decision
- **THEN** the form offers no roster search

### Requirement: An already-elected delegate in a runoff

UNCONFIRMED. The system SHALL refuse to add to a runoff a delegate who already holds a seat in the same election, as it refuses a typed name today. No source in the issue or in `docs/` backs the refusal for a picked delegate, and the search shows no badge to warn the mesa.
