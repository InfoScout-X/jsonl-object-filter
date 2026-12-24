import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Keep only the lines that are JSON objects (RFC 8259), byte for byte.
// A line ends at LF and nowhere else: a CR is a byte of its line, a last
// line with no LF is still a line, and a trailing LF starts no new line.
// JSON.parse takes exactly what the RFC grammar takes, so it decides every
// case (duplicate keys, __proto__, lone-surrogate escapes, 1e400, raw
// control characters in strings); the original bytes are written back
// unchanged, never re-serialised. A cheap pre-filter (first non-whitespace
// byte must be '{', last must be '}') skips the parse for lines that cannot
// be objects; JSON whitespace is only space, tab and CR within a line.
const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
const buf = readFileSync(join(inDir, name));
const kept = [];
let start = 0;
for (let i = 0; i <= buf.length; i++) {
  if (i < buf.length && buf[i] !== 0x0a) continue;
  if (i === buf.length && start === buf.length) break; // trailing LF / empty file
  const line = buf.subarray(start, i);
  start = i + 1;
  let a = 0;
  let b = line.length - 1;
  while (a <= b && (line[a] === 0x20 || line[a] === 0x09 || line[a] === 0x0d)) a++;
  while (b >= a && (line[b] === 0x20 || line[b] === 0x09 || line[b] === 0x0d)) b--;
  if (a > b || line[a] !== 0x7b || line[b] !== 0x7d) continue;
  let value;
  try {
    value = JSON.parse(line.toString("utf8"));
  } catch {
    continue;
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    kept.push(line, Buffer.from("\n"));
  }
}
writeFileSync(join(outDir, name.replace(/\.in$/, ".out")), Buffer.concat(kept));
