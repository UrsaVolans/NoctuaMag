# opening-a-vault Specification

## Purpose

The reader opens a folder of Markdown notes, such as an Obsidian vault, in the browser. The notes stay on the reader's device.

## Requirements

### Requirement: Opening a folder

The reader SHALL be able to choose a folder on their device and read its Markdown notes. Noctua asks for read access only and never changes the files.

#### Scenario: A vault is chosen

- **WHEN** the reader chooses **Open vault** and picks a folder
- **THEN** the contents page of that folder opens, named after the folder

#### Scenario: The choice is cancelled

- **WHEN** the reader closes the folder dialog without choosing
- **THEN** nothing changes and no error is shown

#### Scenario: The folder cannot be read

- **WHEN** reading the folder fails
- **THEN** a message says that the vault could not be opened and why

#### Scenario: The folder holds no notes

- **WHEN** the folder contains no Markdown files
- **THEN** the contents page explains which files Noctua reads and suggests opening another vault

### Requirement: Notes stay on the device

Noctua SHALL read notes and pictures in the browser and SHALL NOT send them to its server or save them. The browser remembers only the chosen paper and the sort order.

#### Scenario: A note is read

- **WHEN** the reader opens a vault and reads its notes
- **THEN** no text, title or picture of the vault is sent to the server

#### Scenario: The page is reloaded

- **WHEN** the reader reloads the page
- **THEN** the start page appears and the vault has to be opened again

### Requirement: Service files are left out

Noctua SHALL skip hidden files and folders, the trash folder and other service folders.

#### Scenario: An Obsidian vault

- **WHEN** the vault contains `.obsidian` and `.trash`
- **THEN** nothing from these folders appears in the magazine

### Requirement: Reading starts at once

The contents SHALL appear before all notes have been read. Dates, other names and links are collected in the background, beginning with the open note and its issue.

#### Scenario: A large vault

- **WHEN** links are still being indexed
- **THEN** the reader can already open notes, and on wider screens the top bar shows how many notes are indexed

### Requirement: Changing the vault

The reader SHALL be able to open another vault from the contents page.

#### Scenario: Another vault is opened

- **WHEN** the reader chooses **Open another vault** and picks a folder
- **THEN** a clean contents page of the new vault opens, with an empty search

#### Scenario: Going back in the browser

- **WHEN** the reader goes back to an address from the previous vault
- **THEN** the contents page of the open vault is shown
