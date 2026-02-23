export function parseTomlScalar(rawValue: string) {
  const value = rawValue.trim();

  if (value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }

  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1);
  }

  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return value;
}

export function stripTomlComments(line: string) {
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let escaped = false;
  let result = '';

  for (const char of line) {
    if (char === '#' && !inSingleQuote && !inDoubleQuote) {
      break;
    }

    result += char;

    if (char === "'" && !inDoubleQuote && !escaped) {
      inSingleQuote = !inSingleQuote;
    } else if (char === '"' && !inSingleQuote && !escaped) {
      inDoubleQuote = !inDoubleQuote;
    }

    if (char === '\\' && inDoubleQuote && !escaped) {
      escaped = true;
      continue;
    }

    escaped = false;
  }

  return result;
}
