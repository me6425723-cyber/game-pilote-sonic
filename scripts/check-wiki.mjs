// Valida o schema da base de conhecimento: toda página de entidade em
// openwiki/<game>/ precisa de um bloco ```yaml (Dados) com os campos
// obrigatórios do seu type e sem IDs duplicados no mesmo jogo+type.
// Aceita `--game=<slug>` (ou `game=<slug>`) para validar apenas um jogo.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const ROOT = "openwiki";
const META_PAGES = new Set([
  "INSTRUCTIONS.md",
  "quickstart.md",
  "index.md",
  "schema.md",
  "world-map.md",
]);

const REQUIRED = {
  area: ["id", "name", "order", "unlocks"],
  level: ["id", "name", "area", "kind", "exits", "prerequisites", "rewards", "boss"],
  "switch-palace": ["id", "name", "unlocks"],
  "power-up": ["id", "name", "effect", "recommended-for"],
  boss: ["id", "name", "castle", "defeated-unlocks"],
  checkpoint: ["id", "name", "area", "level", "role"],
};

const args = process.argv.slice(2);
const gameArg = args.find((a) => a.startsWith("--game=") || a.startsWith("game="));
const targetGame = gameArg ? gameArg.split("=").slice(1).join("=") : null;

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (entry.endsWith(".md") && !META_PAGES.has(entry)) out.push(p);
  }
  return out;
}

function yamlBlock(text) {
  const fenced = text.match(/```yaml\n([\s\S]*?)\n```/);
  const raw = fenced ? fenced[1] : text.match(/^---\n([\s\S]*?)\n---/)?.[1];
  if (!raw) return null;
  const data = {};
  let listKey = null;
  for (const line of raw.split("\n")) {
    if (listKey) {
      if (/^\s+- /.test(line)) data[listKey].push(line.replace(/^\s+- /, "").trim());
      else listKey = null;
    }
    const pair = line.match(/^(\w[\w-]*):\s*(.*)$/);
    if (!pair) continue;
    const [, key, rawValue] = pair;
    if (rawValue === "") data[key] = [];
    else if (/^\[.*\]$/.test(rawValue)) {
      data[key] = rawValue
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    } else data[key] = rawValue;
    if (data[key] instanceof Array) listKey = key;
  }
  return data;
}

function gameOf(file) {
  const parts = file.split(sep);
  return parts[1] ?? "unknown";
}

const scanRoot = targetGame ? join(ROOT, targetGame) : ROOT;
const failures = [];
if (!existsSync(scanRoot)) {
  console.error(`check:wiki — diretório "${scanRoot}" não encontrado`);
  process.exit(1);
}

const pages = walk(scanRoot);
const seenIds = new Set();
const perGameCount = new Map();

for (const file of pages) {
  const text = readFileSync(file, "utf8");
  const data = yamlBlock(text);
  if (!data) {
    failures.push(`${file}: sem bloco \`\`\`yaml (Dados)`);
    continue;
  }
  const type = data.type;
  const required = REQUIRED[type];
  if (!required) {
    failures.push(`${file}: type desconhecido "${type}"`);
    continue;
  }
  for (const field of required) {
    if (data[field] === undefined || data[field] === "") {
      failures.push(`${file}: campo obrigatório "${field}" ausente`);
    }
  }
  const game = gameOf(file);
  if (data.id) {
    const key = `${game}:${type}:${data.id}`;
    if (seenIds.has(key)) {
      failures.push(`${file}: id duplicado "${data.id}" para type "${type}" em "${game}"`);
    }
    seenIds.add(key);
  }
  perGameCount.set(game, (perGameCount.get(game) ?? 0) + 1);
}

if (pages.length === 0) failures.push(`${scanRoot}: nenhuma página de entidade encontrada`);
if (failures.length > 0) {
  console.error(`check:wiki — ${failures.length} problema(s):\n${failures.join("\n")}`);
  process.exit(1);
}

const summary = [...perGameCount.entries()]
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([game, count]) => `${game}: ${count}`)
  .join(", ");
console.log(`check:wiki — ${pages.length} páginas de entidade com schema completo (${summary}) ✓`);
