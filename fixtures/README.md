# Practice vault

`vault/` is a small collection of invented notes for tests, screenshots and demonstrations. All people, places, books and events in it are fictitious. Keep it that way: real notes never belong here.

To try it, open Noctua, choose **Open vault** and pick `fixtures/vault`.

## What it covers

| Case                                          | Where to look                                                          |
| --------------------------------------------- | ---------------------------------------------------------------------- |
| One-line thoughts                             | `Atlas/Ideas/Patience (idea).md`, `Silence (idea).md`                  |
| Long essay                                    | `Atlas/Sources/The lighthouse that kept a diary (note).md`             |
| Nested and numbered lists, checkboxes         | `Efforts/Winter garden (list).md`, `How to fold a map`                 |
| Table and code block                          | `Atlas/Sources/Paper sizes (reference).md`                             |
| Open and folded callouts                      | `Atlas/Sources/The Slow Harbour (book).md`                             |
| Portrait pictures                             | `Atlas/Ideas/Night garden.md`, `Efforts/Tea at four.md`                |
| Landscape picture and a longer text           | `Atlas/Ideas/The road in October.md`                                   |
| Landscape picture with a relative path        | `Calendar/Morning fog.md`                                              |
| Daily notes                                   | `Calendar/Daily/`                                                      |
| Aliases, links in metadata, section links     | `Blank spaces on the map`, `The lighthouse that kept a diary`          |
| Links to notes that do not exist              | `Three kinds of light` (Lamp oil), `Winter garden` (Unplanned flowers) |
| Links in tables, code and with a percent sign | `Atlas/Sources/How we write things down (reference).md`                |
| Markdown links to notes                       | `Atlas/Sources/How we write things down (reference).md`                |
| Reading order from links                      | `Letters/Letters from the harbour (list).md`                           |
| Russian notes and folder name                 | `Дневник/`                                                             |
| Top folder without a built-in section name    | `Letters/`, `Дневник/`                                                 |

Notes are left out of automatic formatting, so that their Markdown stays exactly as written.

## Pictures

All pictures are released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) and were reduced in size.

| File                | Author      | Source                                                                                                        |
| ------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| `misty-path.jpg`    | Alessio Lin | [Misty path](<https://commons.wikimedia.org/wiki/File:Misty_path_(Unsplash).jpg>)                             |
| `misty-creek.jpg`   | Alex Iby    | [Misty forest creek](<https://commons.wikimedia.org/wiki/File:Misty_forest_creek_(Unsplash).jpg>)             |
| `autumn-forest.jpg` | Alessio Lin | [Autumn in a misty forest](<https://commons.wikimedia.org/wiki/File:Autumn_in_a_misty_forest_(Unsplash).jpg>) |
| `cup-of-tea.jpg`    | Fitrah 9131 | [A cup of warm tea](https://commons.wikimedia.org/wiki/File:A_cup_of_warm_tea.jpg)                            |

## In tests

`practice-vault.ts` reads the vault from disk for unit tests (`bun run test`). It also builds small vaults in memory for single cases.

The screen tests (`bun run test:e2e`) open the vault in WebKit on a phone, a tablet and a computer, and check that every word of every note can be read. Install the browser once with `bunx playwright install webkit`.
