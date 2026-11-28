## Purpose

Defines the projector settings, where they live, their defaults, and the rules for paging and auto-clear timing.

## ADDED Requirements

### Requirement: Settings belong to the assembly

The system SHALL store the projector settings on the server, one set per assembly. A reload of the mesa or the projector SHALL NOT change them. A new assembly SHALL start with the defaults, not with another assembly's values.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Reload

- **WHEN** the mesa changes items per page to 12 and reloads
- **THEN** the «Proyector» screen shows 12
- **AND** the projector pages 12 items at a time

#### Scenario: New assembly

- **WHEN** the mesa creates an assembly after changing settings in a finished one
- **THEN** the new assembly has the defaults

### Requirement: Settings and defaults

The settings SHALL be these.

| Setting | Default |
|---|---|
| Auto-clear switch | off |
| Auto-clear duration | 60 seconds |
| First after a vote closes | result |
| Items per page | 20 |
| Seconds per page | 10 |

«First after a vote closes» SHALL be one of result, count, or the two alternating at a set interval. The interval SHALL be a setting of its own.

Source: issue #149, settled 27 Nov 2026. UNCONFIRMED. The default alternating interval, and the allowed range of every number. See the open questions.

#### Scenario: Fresh assembly

- **WHEN** an assembly has just been created
- **THEN** auto-clear is off at 60 seconds, the result shows first, and pages hold 20 items for 10 seconds

### Requirement: Invalid settings are refused

The system SHALL refuse a setting that is not a whole number in range or not one of the allowed choices, with an error. It SHALL NOT correct the value silently. A refused request SHALL change nothing.

Source: project rule «Reject invalid input with an error». The ranges are UNCONFIRMED.

#### Scenario: Zero items per page

- **WHEN** the mesa sends 0 items per page
- **THEN** the request is refused and the stored value is unchanged

### Requirement: Paging is a function of elapsed time

The page shown SHALL be computed from the item count, items per page, seconds per page and the elapsed time passed in as an argument. The same inputs SHALL give the same page. The pages SHALL turn in order and return to the first page after the last. A list that fits one page SHALL NOT turn.

Source: issue #149, settled 27 Nov 2026 («pages that turn by themselves»). Returning to the first page is the reading of that wording.

#### Scenario: Turning

- **WHEN** 45 items are paged by 20 at 10 seconds per page
- **THEN** elapsed 0 to 9.999 seconds shows page 1, 10 to 19.999 shows page 2, 20 to 29.999 shows page 3, and 30 seconds shows page 1

#### Scenario: Fits one page

- **WHEN** 12 items are paged by 20
- **THEN** every elapsed time shows page 1

#### Scenario: Empty list

- **WHEN** the list has no items
- **THEN** the page is empty and nothing divides by zero

#### Scenario: List shrinks while showing

- **WHEN** the list drops from 45 to 15 items while page 3 is showing
- **THEN** the next page computed from the elapsed time is valid and no page is blank

### Requirement: Page clock origin

The page clock of an on-demand view SHALL start when the server recorded the view going up, so a reload keeps the page. The page clock of the lobby SHALL start when the lobby view began on that projector.

The projector SHALL convert the server's time to its own clock with the server time sent in the same state response, so a skewed clock does not move the page.

Source: design decision. The issue does not set the origin.

#### Scenario: Skewed projector clock

- **WHEN** the projector clock runs 3 minutes ahead of the server
- **THEN** the page it shows equals the page for the server's elapsed time

### Requirement: Auto-clear is a function of time

Whether a view has expired SHALL be computed from the stored expiry and a time passed in as an argument. The server SHALL compute the expiry when the view goes up, from the duration then set. Every read of state SHALL apply the same check, so an expired view never shows.

Source: issue #149, settled 27 Nov 2026.

#### Scenario: Exactly at expiry

- **WHEN** the passed time equals the expiry
- **THEN** the view is expired

#### Scenario: Auto-clear off

- **WHEN** the view went up with auto-clear off
- **THEN** it has no expiry and never expires by time

### Requirement: Timer after a restart

When the API starts, it SHALL clear every on-demand view whose expiry has passed, notify the rooms, and arm a timer for each view still up.

Source: design decision, so the projector never waits on a timer that died with the process.

#### Scenario: Restart while a view is up

- **WHEN** the API restarts 30 seconds into a 60 second view
- **THEN** the view comes down 30 seconds after the restart
