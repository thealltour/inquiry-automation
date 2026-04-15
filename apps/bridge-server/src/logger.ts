export function log(message: string, extra?: unknown): void {
  const line = `[BRIDGE-SERVER] ${message}`;
  if (extra !== undefined) console.log(line, extra);
  else console.log(line);
}
