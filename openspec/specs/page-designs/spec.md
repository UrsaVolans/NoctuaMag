# page-designs Specification

## Purpose

Every note gets a page design that suits its content. The same issue always gives the same result.

## Requirements

### Requirement: Choosing a design

Noctua SHALL choose the design from the content of the note. The first suitable design in this order is used: thought, dossier, poster, asymmetry, classic.

#### Scenario: Full-page thought

- **WHEN** a note has up to 60 words, only paragraphs and quotes, no picture, and most of its words in the first paragraph
- **THEN** the thought fills the page in large type, and the fewer words it has, the larger they are

#### Scenario: Dossier

- **WHEN** a note has at least 4 list items that make up most of its text
- **THEN** the items become numbered cards that keep their nested items, checkboxes and links

#### Scenario: Poster

- **WHEN** a note has an opening picture
- **THEN** the picture opens the article

#### Scenario: Asymmetry

- **WHEN** a note has 300 words or more, no picture, and the screen has room for two columns
- **THEN** a large headline takes the first column and the text begins beside it

#### Scenario: Classic

- **WHEN** no other design suits the note
- **THEN** the headline and the text flow in columns

### Requirement: The opening page adapts to the picture

For a note of 120 words or more, the picture and the headline SHALL share an opening page that depends on the shapes of the picture and the screen. In a shorter note, the picture, headline and text form one flow.

#### Scenario: Similar shapes

- **WHEN** at least 60% of the picture stays visible on a full page
- **THEN** the picture fills the page and the headline lies over it

#### Scenario: A picture much wider than the page

- **WHEN** a landscape picture opens on a phone held upright
- **THEN** the picture and the headline stand one above the other

#### Scenario: A picture much taller than the page

- **WHEN** a portrait picture opens on a computer
- **THEN** the picture and the headline stand side by side

### Requirement: Neighbours look different

Notes that follow each other in an issue SHALL alternate between two compositions of their designs.

#### Scenario: Three thoughts in a row

- **WHEN** three notes in a row are full-page thoughts
- **THEN** the second is composed differently from the first and the third

### Requirement: Columns follow the screen

The text SHALL use one, two or three columns, depending on the width of the page and the length of the note.

#### Scenario: A phone held upright

- **WHEN** the page is narrow
- **THEN** the text has one column
