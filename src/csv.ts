/** RFC 4180 fields, including escaped quotes, commas and newlines inside quoted fields. */
export function csvRows(text: string, limit: number, delimiter = ',', label = 'activities'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let afterQuote = false;
  const pushField = () => { row.push(value); value = ''; afterQuote = false; };
  const pushRow = () => {
    pushField();
    if (row.some(field => field.trim())) rows.push(row);
    row = [];
    if (rows.length > limit + 1) throw new Error(`Import no more than ${limit.toLocaleString('en-GB')} ${label} at a time.`);
  };
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') { value += '"'; index++; }
        else { quoted = false; afterQuote = true; }
      } else value += character;
    } else if (character === delimiter) pushField();
    else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index++;
      pushRow();
    } else if (character === '"') {
      if (value.length || afterQuote) throw new Error(`Malformed CSV quoting near row ${rows.length + 1}.`);
      quoted = true;
    } else {
      if (afterQuote && character.trim()) throw new Error(`Unexpected text after a quoted CSV field near row ${rows.length + 1}.`);
      if (!afterQuote) value += character;
    }
    if (row.length > 256) throw new Error('CSV contains too many columns.');
  }
  if (quoted) throw new Error('CSV contains an unfinished quoted field.');
  if (value.length || row.length || afterQuote) pushRow();
  return rows;
}
