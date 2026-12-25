# turning-pages Specification

## Purpose

A note is read page by page, and the notes of an issue follow one another as in a magazine.

## Requirements

### Requirement: Turning a page

The reader SHALL be able to turn pages with the arrow buttons, a swipe and the keyboard. The number of the page and the number of pages are always shown.

#### Scenario: Keyboard

- **WHEN** the reader presses Right Arrow, Page Down or Space
- **THEN** the next page opens; Left Arrow and Page Up open the previous page

#### Scenario: Swipe

- **WHEN** the reader swipes to the left
- **THEN** the next page opens; a swipe to the right opens the previous page

### Requirement: From note to note

Turning past the last page SHALL open the next note of the issue, and turning back from the first page SHALL open the previous note.

#### Scenario: The end of a note

- **WHEN** the reader turns past the last page and the issue has another note
- **THEN** the first page of that note opens

#### Scenario: The end of the issue

- **WHEN** the reader turns past the last page of the last note
- **THEN** the page stays as it is

### Requirement: The last page

The last page of a note SHALL show the note's links and the titles of the previous and next notes of the issue.

#### Scenario: The middle of an issue

- **WHEN** the reader reaches the last page of a note with neighbours on both sides
- **THEN** both neighbours can be opened by their titles

### Requirement: Going back

Each opened note SHALL have its own place in the browser history.

#### Scenario: A link was followed

- **WHEN** the reader opens a note from another one and goes back in the browser
- **THEN** the first note opens again

#### Scenario: Back to the contents

- **WHEN** the reader chooses **Contents** or the Noctua name in the top bar
- **THEN** the contents page of the current issue opens
