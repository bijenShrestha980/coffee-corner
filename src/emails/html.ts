const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Markup that is already safe to include as it is. Only the html tag below creates it. */
export class Html {
  constructor(readonly value: string) {}
}

type Value = string | number | Html | Html[] | null | undefined | false;

const render = (value: Value): string => {
  if (value === null || value === undefined || value === false) return "";
  if (value instanceof Html) return value.value;
  if (Array.isArray(value)) return value.map(render).join("");
  return String(value).replace(/[&<>"']/g, (character) => entities[character]!);
};

/** Builds email markup. Every inserted value is escaped, so visitors' text cannot add markup to an email. */
export function html(strings: TemplateStringsArray, ...values: Value[]) {
  return new Html(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
}
