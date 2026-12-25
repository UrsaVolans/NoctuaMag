# look-and-motion Specification

## Purpose

Noctua looks like printed paper with a little magic of its own. Motion is gentle and gives way when the reader asks for less of it.

## Requirements

### Requirement: Paper

The reader SHALL be able to choose between three papers: Cream, Light and Mist. Cream is the first choice. The chosen paper is marked and remembered in the browser.

#### Scenario: The next visit

- **WHEN** the reader has chosen Mist and later opens Noctua again
- **THEN** the paper is Mist

#### Scenario: The device is in dark mode

- **WHEN** the device uses dark mode
- **THEN** Cream becomes a dark paper with light text, while Light and Mist stay light

### Requirement: The living picture

The opening picture SHALL move gently, with drifting fog, changing light and a slight depth that follows the pointer or the tilt of the device. It moves only while it is on the screen.

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** the picture is still

#### Scenario: The effect is not available

- **WHEN** the browser cannot draw the effect
- **THEN** the plain picture is shown

### Requirement: The ink title

The first article title of a visit SHALL appear as if ink were settling on paper. Later titles appear at once, so that the effect stays a surprise.

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** every title appears at once

### Requirement: The turning page

Pages SHALL slide with a passing light when they are turned.

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** the next page appears at once

### Requirement: The drawing of the constellation

The threads of the constellation SHALL be drawn one after another by small comets.

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** the whole constellation is shown at once, without comets

### Requirement: Pictures inside the text

Pictures from the vault inside the text SHALL move slightly and catch a passing light.

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** these pictures are still
