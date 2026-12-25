# contents Specification

## Purpose

The contents page shows what is in the vault and leads to a note. The notes of one folder form an issue, which is read in order.

## Requirements

### Requirement: Browsing folders

The contents page SHALL show the subfolders and the notes of one folder, together with the path to it.

#### Scenario: A folder is opened

- **WHEN** the reader chooses a folder
- **THEN** its subfolders and its own notes are shown, and the path leads back to every folder above

#### Scenario: A folder without notes of its own

- **WHEN** a folder holds only subfolders
- **THEN** a message points to the folders above

### Requirement: Entries

Each entry SHALL show its section, title and date, and its number in the issue. Search results have no numbers. A known type in brackets at the end of a file name, such as `(idea)`, is shown as a label instead of a part of the title.

#### Scenario: A note with a type

- **WHEN** a file is named `Patience (idea).md`
- **THEN** its title is "Patience" and its label is "Idea"

#### Scenario: Other words in brackets

- **WHEN** a file is named `Rome (Italy).md`
- **THEN** its title is "Rome (Italy)"

#### Scenario: Section names

- **WHEN** a note lies in the top folder `Atlas`, `Calendar`, `Efforts`, `+` or `x`
- **THEN** its section is Knowledge, Chronicle, Projects, Inbox or System; any other top folder gives its own name

### Requirement: Order of notes

The reader SHALL be able to sort notes by date, newest first, or alphabetically. The date comes from the `created` property of the note, or else from the file. The choice is remembered in the browser.

#### Scenario: Newest first

- **WHEN** the order is **Newest first** and indexing has finished
- **THEN** notes with a later date come first

#### Scenario: The next visit

- **WHEN** the reader has chosen **Alphabetical** and later opens Noctua again
- **THEN** the notes are in alphabetical order

### Requirement: Finding a note

The reader SHALL be able to search the whole vault by title and by the other names (`aliases`) of a note. The search starts with two characters and shows up to 40 notes.

#### Scenario: Search by another name

- **WHEN** the reader types a name listed in the `aliases` of an indexed note
- **THEN** that note is found

#### Scenario: A found note is opened

- **WHEN** the reader opens a note from the search results
- **THEN** its folder becomes the current issue

### Requirement: The Read button

**Read** SHALL lead from the contents straight to a note.

#### Scenario: Nothing is open yet

- **WHEN** no note has been opened in this vault
- **THEN** the first note of the folder opens, or the newest note of the vault if the folder has no notes of its own

#### Scenario: A note is already open

- **WHEN** the reader looked at the contents while reading a note
- **THEN** **Read** returns to that note

### Requirement: A note as an issue

A note whose text links to at least four other notes SHALL offer to read them as an issue, in the order of the links.

#### Scenario: A list of letters

- **WHEN** a note links to four letters and the reader chooses **Read as an issue**
- **THEN** the contents page lists the four letters in the order in which the note mentions them
