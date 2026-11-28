## Purpose

Defines when the projector shows the nominations, what it shows, how it yields to the live vote and to on-demand views, and how a projector recovers.

## ADDED Requirements

### Requirement: The first name switches the projector

When a «Cargo» or «Comisión» ballot has at least one name and a title, the projector SHALL show the nominations in place of the lobby or a result. The projector SHALL NOT wait for «Preparar papeleta».

Source: issue #151, settled with the product owner on 27 Nov 2026.

#### Scenario: First name

- **WHEN** the projector shows the lobby and the mesa adds the first name to a commission list
- **THEN** the projector shows the commission nominations


### Requirement: Entry still open

UNCONFIRMED. The issue names no entry condition, so the projector SHALL show the nominations from the first name whatever the entry state. The mesa may mean to hold the lobby until entry closes.

### Requirement: The view shows title, numbered names and a count

The nominating view SHALL show the ballot's title, the names numbered from 1 in the order they were added, and a count in the form «N nominados».

Source: issue #151, settled with the product owner on 27 Nov 2026. The singular and the empty wording are UNCONFIRMED.

#### Scenario: Four names

- **WHEN** four names are on the list
- **THEN** the view shows them numbered 1 to 4 and «4 nominados»

#### Scenario: Removal

- **WHEN** the mesa removes the second of four names
- **THEN** the view shows three names numbered 1 to 3 and «3 nominados»

### Requirement: Seats

UNCONFIRMED. No decision covers a commission's seat count. The view SHALL NOT show it until the product owner says otherwise.

### Requirement: Names appear and disappear live

The projector SHALL show each added or removed name without a reload. After a notice it SHALL refetch the public state over HTTP.

Source: issue #151, and the realtime rule that events are notices with no delivery guarantee (`apps/api/src/realtime/README.md`).

#### Scenario: Missed notice

- **WHEN** the socket drops while a name is added
- **THEN** the projector shows the name after it reconnects or after its next poll

### Requirement: The nominations stay until the vote opens

After «Preparar papeleta» the projector SHALL keep showing the nominations from the prepared ballot. When the mesa opens the vote, the live vote SHALL replace them. No name SHALL be sent to the projector while a round is open or closed.

Source: issue #151, settled with the product owner on 27 Nov 2026, and the secrecy rules in `CLAUDE.md`.

#### Scenario: Open

- **WHEN** the mesa opens the vote
- **THEN** the projector shows the live vote and the public state has no nominations

### Requirement: On-demand views cover the nominations

An on-demand view from #149 SHALL cover the nominations while it is up, and the system SHALL withhold the names while it does. When the mesa takes it down or it expires, the projector SHALL return to the nominations.

Source: issue #151, settled with the product owner on 27 Nov 2026, and #149.

#### Scenario: «Presentes» during nominations

- **WHEN** the mesa puts «Presentes» up and later removes it
- **THEN** the projector shows «Presentes», then the current nominations

### Requirement: A view already up when the first name arrives

UNCONFIRMED. The issue says the first name switches the projector, and #149 says an on-demand view stays until the mesa takes it down. When both apply, the view SHALL stay. The mesa may mean the other order.

### Requirement: An emptied list

UNCONFIRMED. When the mesa removes the last name, the projector SHALL return to what the voting flow shows. The issue does not say whether it stays on a zero count.

### Requirement: Discarding returns the projector to the flow

When the mesa discards the list, the projector SHALL show what the voting flow shows.

Source: issue #151, settled with the product owner on 27 Nov 2026.

#### Scenario: Discard

- **WHEN** the mesa discards a list of three names while a result is the last thing shown
- **THEN** the projector shows that result again

### Requirement: Discarding a prepared ballot

UNCONFIRMED. The issue asks that the projector return to the flow when the mesa discards a ballot without opening it. No control discards a prepared draft round today. When one exists, the nominations from that draft SHALL end and the projector SHALL show what the flow shows. This change adds no such control.

### Requirement: «Desempate» shows the continuing candidates

A runoff with at least one candidate added by the mesa SHALL show its candidates in ballot order, those who continue first, with the «Desempate» tag. A runoff with no added candidate SHALL keep showing the result. The regional secretary SHALL NOT appear.

Source: issue #151 for the continuing candidates, `docs/scope.md` section 8, rules 16 and 17 for the tag and the secretary, and #76 for the result staying up. UNCONFIRMED is when the runoff takes the screen. This requirement follows recommendation A, the first added candidate.

#### Scenario: Added candidate

- **WHEN** a «Desempate» exists and the mesa adds a new candidate from the 3rd vote on
- **THEN** the projector shows the continuing candidates and the new one with «Desempate»

#### Scenario: No addition

- **WHEN** a «Desempate» exists and nobody was added
- **THEN** the projector keeps showing the result

### Requirement: The public state exposes names only

The nominations block SHALL carry the title, the runoff flag, the count and the resolved names. It SHALL NOT carry ids, session ids, participation marks, disabled marks or any vote state.

Source: `docs/foundation/data-model.md` and the vote secrecy rules in `CLAUDE.md`.

#### Scenario: Block shape

- **WHEN** the projector fetches the public state during nominating
- **THEN** the block lists names and a count and nothing about any delegate's vote or status
