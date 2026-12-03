const placeholderPattern = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;

export function templatePlaceholders(content: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const match of content.matchAll(placeholderPattern)) {
    const name = match[1];
    if (name && !seen.has(name)) {
      seen.add(name);
      result.push(name);
    }
  }
  return result;
}

export function renderTemplate(content: string, variables: Record<string, unknown>): string {
  return content.replace(placeholderPattern, (match, name: string) => {
    const value = variables[name];
    if (value === undefined || value === null || value === "") {
      return match;
    }
    return String(value).trim();
  });
}
