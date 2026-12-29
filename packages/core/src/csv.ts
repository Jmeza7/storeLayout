export interface CsvRow {
  /** 1-based line of the file where the row starts. */
  line: number;
  fields: string[];
}

export interface CsvResult {
  rows: CsvRow[];
  /** Line of a quoted field that is never closed. */
  unclosedQuoteLine: number | null;
}

/** Minimal CSV reader: quoted fields, escaped quotes, CRLF or LF, blank lines skipped. */
export function parseCsv(text: string, delimiter: string): CsvResult {
  const rows: CsvRow[] = [];
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  let quoteLine = 1;

  const endRow = () => {
    fields.push(field);
    if (fields.some((f) => f.trim() !== '')) rows.push({ line: rowLine, fields });
    fields = [];
    field = '';
  };

  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (char === '\n') line++;
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && field.trim() === '') {
      field = '';
      quoted = true;
      quoteLine = line;
    } else if (char === delimiter) {
      fields.push(field);
      field = '';
    } else if (char === '\n') {
      endRow();
      rowLine = line;
    } else if (char !== '\r') {
      field += char;
    }
  }
  endRow();
  return { rows, unclosedQuoteLine: quoted ? quoteLine : null };
}
