import { expect, test } from "bun:test";
import { memoryFile as file, scanned } from "../../fixtures/practice-vault";
import { folderIssue } from "./issue";

const vault = () =>
  scanned(
    [
      file("Root.md"),
      file("F/Beta.md", "---\ncreated: 2026-01-03\n---\n"),
      file("F/Alpha.md", "---\ncreated: 2026-01-01\n---\n"),
      file("F/Gamma.md", "", +new Date("2026-01-02")),
      file("F/Deeper/Delta.md"),
    ],
    "My notes",
  );

test("newest notes come first; a note without a date uses the file's date", async () => {
  const issue = folderIssue(await vault(), "F", "date");
  expect(issue.order).toEqual(["F/Beta.md", "F/Gamma.md", "F/Alpha.md"]);
});
test("alphabetical order", async () => {
  const issue = folderIssue(await vault(), "F", "abc");
  expect(issue.order).toEqual(["F/Alpha.md", "F/Beta.md", "F/Gamma.md"]);
});
test("an issue is named after its folder, or after the vault", async () => {
  const v = await vault();
  expect(folderIssue(v, "F/Deeper", "date").title).toBe("Deeper");
  expect(folderIssue(v, "", "date")).toEqual({
    title: "My notes",
    order: ["Root.md"],
    folder: "",
  });
});
