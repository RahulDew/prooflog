import type { DocSection } from "../types/docs.types";

function tableRow(cells: string[]) {
  return (
    "| " +
    cells
      .map((cell) => cell.replaceAll("|", "\\|").replace(/\r?\n/g, "<br>"))
      .join(" | ") +
    " |"
  );
}

export function docMarkdown(section: DocSection) {
  const { title, description, callout, table, codeBlock, codeLanguage } =
    section;
  const blocks = [`# ${title}`, description];
  if (callout) {
    blocks.push(
      `> **${callout.type.toUpperCase()}** ${callout.text.replace(/\n/g, "\n> ")}`,
    );
  }
  if (table) {
    blocks.push(
      [
        tableRow(table.headers),
        tableRow(table.headers.map(() => "---")),
        ...table.rows.map(tableRow),
      ].join("\n"),
    );
  }
  if (codeBlock) {
    const language =
      codeLanguage === "terminal" ? "console" : (codeLanguage ?? "typescript");
    blocks.push(["```" + language, codeBlock, "```"].join("\n"));
  }
  return blocks.join("\n\n") + "\n";
}
