# links-between-notes Specification

## Purpose

Links lead from one note to another in the text and on the constellation, which shows the notes around the open one.

## Requirements

### Requirement: Links in the text

Wiki links and Markdown links to notes SHALL open those notes. A link without its own label shows the title of the note, without its folder and type.

#### Scenario: A wiki link

- **WHEN** the text contains `[[Atlas/Ideas/Patience (idea)]]`
- **THEN** the reader sees "Patience", and choosing it opens that note

#### Scenario: A link to a missing note

- **WHEN** the vault has no such note
- **THEN** the label is shown with a dotted line and does not open anything

### Requirement: Finding the note behind a link

A link SHALL find its note by the full path, then by the file name in any letter case, then by another name of the note.

#### Scenario: Two notes with the same name

- **WHEN** two folders hold a note with the same name
- **THEN** a full path opens the exact note, and a short link opens the first one found

#### Scenario: A name and another name

- **WHEN** a link matches the file name of one note and the `aliases` of another
- **THEN** the note with that file name opens

### Requirement: The constellation

The last page SHALL show the open note as a star, with up to 10 notes around it: those it links to and those that link to it. Up to two further notes are shown behind each of them, and no more than 16 in all. Links come from the text and from the `up` and `related` properties; links in code and comments do not count.

#### Scenario: A star is chosen

- **WHEN** the reader chooses a star with a click, a tap or the Enter key
- **THEN** that note opens at its first page

#### Scenario: A note without links

- **WHEN** no links lead from or to the note
- **THEN** the last page has no constellation

#### Scenario: Links are still being indexed

- **WHEN** the reader reaches the constellation before indexing has finished
- **THEN** a note beside it says that links are being indexed
