# reading-a-note Specification

## Purpose

An everyday note becomes an article. Obsidian and Markdown syntax turns into typography, and all of the text is there.

## Requirements

### Requirement: The head of the article

An article SHALL open with its section, title, date and reading time, and with up to three tags of the note.

#### Scenario: A note with a description

- **WHEN** the note has a `description` property
- **THEN** the description is the introduction under the title

#### Scenario: A note without a description

- **WHEN** a note of more than 120 words begins with a short paragraph
- **THEN** that paragraph becomes the introduction and is not repeated in the text

### Requirement: Obsidian syntax

Links, highlights, callouts and embedded notes SHALL be shown as parts of the article. Metadata, comments, and query and task blocks SHALL be left out.

#### Scenario: A callout

- **WHEN** the note has a callout, open or folded
- **THEN** it is shown as an aside with its title and its full text

#### Scenario: An embedded note

- **WHEN** the note embeds another note
- **THEN** a card with the title of that note is shown and opens it

#### Scenario: A comment

- **WHEN** the note has text between `%%` marks
- **THEN** that text is not shown

### Requirement: Code stays as written

Text inside inline code and code blocks SHALL be shown exactly as written.

#### Scenario: A link inside code

- **WHEN** a code block contains `[[Tea at four]]`
- **THEN** the brackets are shown and no link is made

### Requirement: Pictures

Pictures of the vault SHALL be found by file name and shown with their captions. The first picture near the start of the note becomes the opening picture.

#### Scenario: The opening picture

- **WHEN** a picture stands near the start of the note
- **THEN** it moves from the text to the opening of the article

#### Scenario: A missing picture

- **WHEN** a picture is not in the vault
- **THEN** the text continues without it, and no empty frame is shown

#### Scenario: A picture from the web

- **WHEN** a note shows a picture with an `https` address
- **THEN** the browser loads it from that site

### Requirement: A pull quote

A note of more than 500 words SHALL show one of its highlighted, quoted or bold phrases as a pull quote, when the note has such a phrase of 40 to 180 characters.

#### Scenario: A long essay with a highlight

- **WHEN** a long note highlights one sentence
- **THEN** the sentence is repeated in large type between the paragraphs

### Requirement: Safe content

A note SHALL NOT run scripts in the page. Links to websites open in a new tab.

#### Scenario: A script in a note

- **WHEN** a note contains a script or a link with script code
- **THEN** the script does not run and the rest of the text is shown

### Requirement: Every word can be read

Every word of a note SHALL be fully visible on one of its pages, on a phone, a tablet and a computer.

#### Scenario: A phone held sideways

- **WHEN** the screen is low and the opening page has no room for the design
- **THEN** the note opens in the classic columns and its text continues on the next page

#### Scenario: Text over a picture

- **WHEN** the headline lies over the opening picture
- **THEN** a dark shade behind the text keeps it readable
