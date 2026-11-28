## Purpose

Defines what the projector shows from the voting flow and on demand, when the mesa can put a view up, and how a view comes down.

## ADDED Requirements

### Requirement: The voting flow drives the projector

The projector SHALL switch by itself between the lobby, the live vote, the result, the annulled state and the completed state as the voting flow moves. An on-demand view SHALL cover the flow's view only while it is up.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Vote closes

- **WHEN** a vote closes and its result is shown
- **THEN** the projector shows the result with no action from the mesa

#### Scenario: Taking a view down

- **WHEN** the mesa presses «Quitar» on an on-demand view
- **THEN** the projector shows the view the flow calls for at that moment

### Requirement: The projector window has no controls except fullscreen

The projector window SHALL show no control except the fullscreen button. It SHALL send no command to the server.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Result is showing

- **WHEN** the projector shows a published result
- **THEN** the window has no «Ver resultado» or «Ver conteo» button

### Requirement: The lobby shows every name in the room

The lobby view SHALL show every name in the room in alphabetical order, in pages that turn by themselves. It SHALL show no «+ N más» line, and it SHALL show each name in full.

The room means everyone in the assembly except people who went home and the regional secretary.

Source: issue #149, settled 27 Nov 2026. The regional secretary is left out because the product owner asked on 27 Nov 2026 that the secretary not be eligible, and `docs/scope.md` section 9 already lists names without the secretaría regional.

#### Scenario: 45 people with 20 per page

- **WHEN** 45 people are in the room and the page setting is 20 items
- **THEN** the lobby shows three pages of 20, 20 and 5 names in alphabetical order
- **AND** every name appears on exactly one page

#### Scenario: Someone went home

- **WHEN** a delegate went home
- **THEN** the lobby does not list that delegate

#### Scenario: Regional secretary present

- **WHEN** the regional secretary is in the assembly
- **THEN** the lobby does not list them and the total does not count them

### Requirement: Alphabetical order

Names SHALL be ordered by last name, then first name, ignoring case and accents under Spanish collation. Names equal under that rule SHALL be ordered by their exact text, so the order never depends on insertion order.

UNCONFIRMED. The issue says «alphabetical order» without naming the key. See the open question on the sort key.

#### Scenario: Accents and case

- **WHEN** the room has «Ángel Zamora», «ana zamora» and «Luis Álvarez»
- **THEN** the order is «Luis Álvarez», «ana zamora», «Ángel Zamora»

### Requirement: Five on-demand views

The «Proyector» screen SHALL offer five on-demand views. Putting one up replaces the one already up.

- «Presentes»
- «Electos»
- «Decisiones»
- «Oficiales»
- Entry QR

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Replacing a view

- **WHEN** «Presentes» is up and the mesa presses «Electos»
- **THEN** the projector shows «Electos» and «Presentes» is no longer up

### Requirement: «Presentes»

«Presentes» SHALL list everyone in the room except people who went home, disabled delegates included, in alphabetical order, in pages that turn by themselves. It SHALL show no sign of who is disabled and no sign of who voted. The regional secretary SHALL NOT appear.

Source: issue #149, settled 27 Nov 2026, and the secretary request above.

#### Scenario: Disabled delegate

- **WHEN** a delegate is disabled and in the room
- **THEN** «Presentes» lists them like everyone else, with no mark

#### Scenario: Entry closed

- **WHEN** entry is closed and no vote is in progress
- **THEN** «Presentes» still lists the room

### Requirement: «Electos»

«Electos» SHALL list only official elections. An election is official when every seat is filled and its result is published. «Electos» SHALL NOT show a preliminary result or an election with seats still open. Elections are grouped by «Cargo» or «Comisión» and ordered by when they were voted, in pages.

UNCONFIRMED parts. The issue does not say whether the mesa must also add the result to the official roster, and it does not say whether the groups are two sections or one tagged sequence. See the open questions.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Committee with seats open

- **WHEN** a committee of five has three elected after its second vote
- **THEN** «Electos» does not list that committee

#### Scenario: Election completed

- **WHEN** a committee's fifth seat is filled and its result is published
- **THEN** «Electos» lists the committee with its members in election order

#### Scenario: Annulled vote

- **WHEN** the vote that filled the last seat is annulled
- **THEN** «Electos» no longer lists that election

#### Scenario: Nothing official yet

- **WHEN** no election is official
- **THEN** «Electos» shows a message that nobody is elected yet. The wording is UNCONFIRMED.

### Requirement: «Decisiones»

«Decisiones» SHALL list each published decision's question and outcome, with no counts, in the order the decisions were voted, in pages. An A favor / En contra decision shows «Aprobada» or «No aprobada». A decision with written options shows the chosen option. An annulled decision and a decision whose latest vote did not settle it SHALL NOT appear.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Decision with counts

- **WHEN** a decision was approved 40 to 10
- **THEN** «Decisiones» shows its question and «Aprobada» and shows no number

#### Scenario: Repeated decision

- **WHEN** a decision was annulled and repeated, and the repeat is published
- **THEN** «Decisiones» lists the question once with the outcome of the repeat

### Requirement: «Oficiales»

«Oficiales» SHALL show the officials slideshow. The mesa keeps previous, next and stop controls on «Proyector». Stop is the same as «Quitar».

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Stepping through

- **WHEN** «Oficiales» is up and the mesa presses next
- **THEN** the projector shows the next slide

### Requirement: Entry QR

The entry QR view SHALL show the QR and the join address. Outside a vote it SHALL work whether entry is open or closed, and showing it SHALL NOT open entry.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Entry closed

- **WHEN** entry is closed and the mesa presses the QR button
- **THEN** the projector shows the QR and the join address
- **AND** entry stays closed

### Requirement: Buttons lock around a vote

The server SHALL refuse every request to put an on-demand view up from the moment a vote opens until its result is shown or the vote is annulled. The mesa SHALL show the buttons unavailable over the same span. «Quitar» SHALL stay available.

The issue words the end of the lock as the mesa publishing or annulling the vote. Results now show by themselves when the votes are separated (#76), so the lock ends at that moment. See the finding.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Vote open

- **WHEN** a vote is open
- **THEN** the on-demand buttons are unavailable
- **AND** a request to put a view up is refused with a conflict

#### Scenario: Result being prepared

- **WHEN** a vote has closed and its votes are not yet separated
- **THEN** the on-demand buttons stay unavailable

#### Scenario: Result shown

- **WHEN** the vote's result is shown
- **THEN** the on-demand buttons are available again

#### Scenario: Vote annulled

- **WHEN** the mesa annuls a vote that was open or being prepared
- **THEN** the on-demand buttons are available again

#### Scenario: Nominating

- **WHEN** a ballot is a draft
- **THEN** the on-demand buttons are available

### Requirement: Opening a vote replaces any view

Opening a vote SHALL take any on-demand view down in the same transaction, so no request can put a view up between the check and the open. The projector SHALL show the live vote at once.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Vote opens over «Presentes»

- **WHEN** «Presentes» is up and the mesa opens a vote
- **THEN** the projector shows the live vote
- **AND** the stored view is empty

#### Scenario: Late request loses

- **WHEN** a request to put a view up arrives after the vote opened
- **THEN** it is refused and the view stays empty

### Requirement: Staying up and auto-clear

With auto-clear off, an on-demand view SHALL stay until the mesa takes it down or a vote opens. With auto-clear on, the view SHALL also come down once the set duration has passed since it went up. Putting a view up while another is up restarts the duration.

Source: issue #149, settled 27 Nov 2026. UNCONFIRMED parts. Whether auto-clear covers «Oficiales», and whether a change of settings reaches a view already up. See the open questions.

#### Scenario: Auto-clear off

- **WHEN** auto-clear is off and a view has been up for ten minutes
- **THEN** the view is still up

#### Scenario: Auto-clear on

- **WHEN** auto-clear is 60 seconds and a view went up at 12:00:00
- **THEN** at 12:00:59 the view is up
- **AND** at 12:01:00 the projector shows the flow's view

#### Scenario: Recovery after the time passed

- **WHEN** a projector reconnects after the duration passed
- **THEN** its recovered state shows no on-demand view, even if no notice reached it

### Requirement: State survives reload and reconnect

The projector SHALL recover the current view, its page position and its settings over HTTP after it connects or reconnects. The projector and the mesa SHALL show the same view after a reload.

Source: issue #149, settled 27 Nov 2026, and `apps/api/src/realtime/README.md`.

#### Scenario: Projector reloads mid-view

- **WHEN** the projector reloads while «Presentes» has been up for 25 seconds with 10 seconds per page
- **THEN** it shows «Presentes» on the page the elapsed time calls for, not on page one

## Vote secrecy

- No view carries a voter's selection, who voted or who has not. «Presentes» and the lobby carry names only, with no participation or disabled mark.
- Names reach the public state only while the lobby or «Presentes» is the effective view, and never while a vote is open or its result is being prepared, which keeps the rule in `apps/api/src/realtime/README.md`.
- «Electos» and «Decisiones» read only published rounds, so they carry nothing that is not already public. «Decisiones» carries no counts.
- The `projector.changed` notice carries the view name only and is emitted after commit. It carries no names, tokens or session ids.
- No `AnonymousVote` or `Participation` row is read or written by this capability.
