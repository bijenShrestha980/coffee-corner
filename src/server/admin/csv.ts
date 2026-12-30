import "server-only";

/**
 * Spreadsheets run cells that start with these characters as formulas, and visitors choose what these cells say.
 * A leading apostrophe makes the cell plain text.
 */
const formula = /^[=+\-@\t\r]/;

function cell(value: string | null) {
  const text = value ?? "";
  const safe = formula.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** The mark at the start tells Excel that the file is UTF-8, so Nepali names are readable. */
export function toCsv(header: string[], rows: (string | null)[][]) {
  return `\uFEFF${[header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
}
