export interface ParsedRecipient {
  phone: string;
  variables: Record<string, string>;
  rowNumber: number;
}

export interface ParseRecipientsResult {
  recipients: ParsedRecipient[];
  headers: string[];
  errors: string[];
  duplicatePhones: string[];
}

function parseLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function phoneKey(value: string): string {
  if (value.includes("@")) {
    return value.toLowerCase();
  }
  let digits = value.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (digits.startsWith("8")) {
    digits = `62${digits}`;
  }
  return digits;
}

export function parseRecipients(input: string, placeholders: readonly string[] = []): ParseRecipientsResult {
  const errors: string[] = [];
  const duplicatePhones: string[] = [];
  const recipients: ParsedRecipient[] = [];
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { recipients, headers: [], errors: ["Recipients are required."], duplicatePhones };
  }

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const firstCells = parseLine(lines[0], delimiter);
  const hasHeader = firstCells.some((cell) => cell.trim().toLowerCase() === "phone");

  if (!hasHeader && placeholders.length > 0) {
    return {
      recipients,
      headers: [],
      errors: ["A header row with a phone column is required when the template has variables."],
      duplicatePhones,
    };
  }

  const headers = hasHeader ? firstCells : ["phone"];
  const phoneIndex = headers.findIndex((header) => header.trim().toLowerCase() === "phone");
  if (phoneIndex < 0) {
    return {
      recipients,
      headers,
      errors: ["The header row must include a phone column."],
      duplicatePhones,
    };
  }

  const seen = new Set<string>();
  const startIndex = hasHeader ? 1 : 0;
  for (let index = startIndex; index < lines.length; index += 1) {
    const cells = parseLine(lines[index], delimiter);
    const phone = (cells[phoneIndex] ?? "").trim();
    const rowNumber = index + 1;
    if (!phone) {
      errors.push(`Row ${rowNumber}: phone is required.`);
      continue;
    }
    const key = phoneKey(phone);
    if (seen.has(key)) {
      duplicatePhones.push(phone);
    } else {
      seen.add(key);
    }
    const variables: Record<string, string> = {};
    for (let column = 0; column < headers.length; column += 1) {
      if (column === phoneIndex) {
        continue;
      }
      const name = headers[column].trim();
      if (name) {
        variables[name] = (cells[column] ?? "").trim();
      }
    }
    recipients.push({ phone, variables, rowNumber });
  }

  if (recipients.length === 0 && errors.length === 0) {
    errors.push("At least one recipient is required.");
  }

  return { recipients, headers, errors, duplicatePhones };
}
