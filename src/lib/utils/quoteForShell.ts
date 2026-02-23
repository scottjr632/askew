export function quoteForShell(value: string) {
  return `'${value.replaceAll("'", `"'"'"'`)}'`;
}
