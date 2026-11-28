## Purpose

Defines the «Ver resultado» / «Ver conteo» switch on «Votación» and what the projector shows first after a vote closes.

## ADDED Requirements

### Requirement: Switch on «Votación»

«Votación» SHALL offer the «Ver resultado» / «Ver conteo» switch next to the current vote's result. The projector SHALL follow it. The switch SHALL be available only once the vote's result is shown.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Mesa switches to the count

- **WHEN** the result of the current vote shows and the mesa presses «Ver conteo»
- **THEN** the projector shows the count

#### Scenario: Result being prepared

- **WHEN** the vote has closed and its result is not yet shown
- **THEN** the switch is unavailable and a request to change it is refused

### Requirement: First view after a close

When a vote's result is shown, the projector SHALL start on the view the «first after a vote closes» setting names. With the alternating choice it SHALL alternate between result and count at the set interval, counted from when the result was shown.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Count first

- **WHEN** the setting is count and a vote's result is shown
- **THEN** the projector starts on the count

#### Scenario: Alternating

- **WHEN** the setting alternates every 10 seconds and the result was shown at 12:00:00
- **THEN** the projector shows the result from 12:00:00 to 12:00:09, the count from 12:00:10 to 12:00:19, and the result again at 12:00:20

### Requirement: The switch belongs to one vote

A choice made with the switch SHALL apply only to the vote it was made on. The next vote SHALL start from the setting again.

Source: issue #149 says the switch controls «the current vote». Reading it as per vote is UNCONFIRMED only in how it meets alternation. See the open questions.

#### Scenario: Next vote

- **WHEN** the mesa chose «Ver conteo» on one vote and the next vote's result is shown
- **THEN** the projector starts on the view the setting names

### Requirement: Votes with no result view

A vote that has only a count to show, such as a vote that sends candidates to a runoff, SHALL show the count whatever the switch and the setting say.

Source: current behavior of the result slide, kept so the room never sees an empty result. Not a new product rule.

#### Scenario: Runoff vote

- **WHEN** the setting is result and the vote did not settle its election
- **THEN** the projector shows the count

### Requirement: No counts before the result is shown

The state sent to any screen SHALL carry a vote's counts only once its result is shown. The switch SHALL NOT change that.

Source: `result-flow` (#76) and the vote secrecy rules in `CLAUDE.md`.

#### Scenario: Open vote

- **WHEN** a vote is open
- **THEN** no state carries counts for it, whatever the switch holds

## Vote secrecy

- The switch stores a vote id and the word result or count. It stores no selection.
- The count it shows is the published count already public after #76.
