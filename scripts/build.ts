// Validates every entry under mcps/ and writes index.json.
//   bun run scripts/build.ts          rebuild index.json
//   bun run scripts/build.ts --check  validate and fail if index.json is stale
import { Glob } from "bun";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const KEY = /^[A-Z][A-Z0-9_]*$/;
const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;
const COMMANDS = ["npx", "uvx", "uv", "docker"];
// Strings that look like real credentials.
const SECRETS = /(sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_\w{20,}|xox[abp]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|eyJ[A-Za-z0-9_-]{20,}\.|:\/\/[^/\s"{}:]+:[^/\s"{}@]+@)/;

const errors: string[] = [];
const entries: any[] = [];

function check(path: string, entry: any) {
  const fail = (message: string) => errors.push(`${path}: ${message}`);
  const only = (value: object, allowed: string[], where: string) => {
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(`${where} has unknown field "${key}"`);
  };
  only(entry, ["schema_version", "id", "name", "publisher", "description", "category", "docs_url", "verified_at", "notes", "options"], "entry");
  if (entry.schema_version !== 1) fail("schema_version must be 1");
  for (const key of ["id", "name", "publisher", "description", "category", "docs_url", "verified_at"]) {
    if (typeof entry[key] !== "string" || !entry[key].trim()) fail(`${key} is required`);
  }
  if (!ID.test(entry.id ?? "")) fail("id must be 1-64 lowercase letters, digits, hyphens or underscores");
  const expected = `mcps/${entry.category}/${entry.id?.[0]}/${entry.id}.json`;
  if (path !== expected) fail(`must be stored at ${expected}`);
  if (!entry.docs_url?.startsWith("https://")) fail("docs_url must use https");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.verified_at ?? "")) fail("verified_at must be YYYY-MM-DD");
  if (SECRETS.test(JSON.stringify(entry))) fail("looks like it contains a credential");
  if (!Array.isArray(entry.options) || !entry.options.length) return fail("at least one option is required");

  const optionIds = new Set<string>();
  for (const option of entry.options) {
    const where = `option "${option.id}"`;
    only(option, ["id", "label", "transport", "auth", "url", "headers", "command", "args", "env", "inputs"], where);
    if (!ID.test(option.id ?? "") || optionIds.has(option.id)) fail(`${where} needs a unique id`);
    optionIds.add(option.id);
    if (!option.label) fail(`${where} needs a label`);
    if (!["none", "api_key", "oauth"].includes(option.auth)) fail(`${where} has an unknown auth value`);

    const inputs = new Map<string, any>();
    for (const input of option.inputs ?? []) {
      only(input, ["key", "label", "secret", "required", "default"], `${where} input`);
      if (!KEY.test(input.key ?? "") || inputs.has(input.key)) fail(`${where} has a bad or repeated input key`);
      if (!input.label || typeof input.secret !== "boolean" || typeof input.required !== "boolean") fail(`${where} input ${input.key} is incomplete`);
      if (input.secret && input.default !== undefined) fail(`${where} secret input ${input.key} must not have a default`);
      inputs.set(input.key, input);
    }

    const templates: string[] = [];
    if (option.transport === "http") {
      if (!option.url?.startsWith("https://")) fail(`${where} url must use https`);
      if (option.command !== undefined || option.args !== undefined || option.env !== undefined) fail(`${where} is http but has stdio fields`);
      templates.push(option.url ?? "", ...Object.values<string>(option.headers ?? {}));
    } else if (option.transport === "stdio") {
      if (!COMMANDS.includes(option.command)) fail(`${where} command must be one of ${COMMANDS.join(", ")}`);
      if (option.url !== undefined || option.headers !== undefined) fail(`${where} is stdio but has http fields`);
      templates.push(...(option.args ?? []), ...Object.values<string>(option.env ?? {}));
    } else fail(`${where} transport must be http or stdio`);

    const used = new Set<string>();
    for (const template of templates) {
      // ${VAR} would let a catalog entry read the user's environment.
      if (template.includes("${")) fail(`${where} must not reference environment variables with \${...}`);
      for (const [, key] of template.matchAll(PLACEHOLDER)) {
        used.add(key!);
        if (!inputs.has(key!)) fail(`${where} uses {{${key}}} without declaring it`);
      }
    }
    for (const [key, input] of inputs) {
      if (!used.has(key)) fail(`${where} declares unused input ${key}`);
      const inArgsOrUrl = [option.url ?? "", ...(option.args ?? [])].some((t: string) => t.includes(`{{${key}}}`));
      if (!input.required && inArgsOrUrl) fail(`${where} optional input ${key} may only be used in headers or env`);
    }
    for (const [name, value] of Object.entries<string>({ ...option.headers, ...option.env })) {
      if (/authorization|key|token|secret|password/i.test(name) && !value.includes("{{")) {
        fail(`${where} ${name} must be filled from an input`);
      }
    }
  }
}

for await (const found of new Glob("mcps/**/*.json").scan(root)) {
  const path = found.replaceAll("\\", "/");
  try {
    const entry = await Bun.file(join(root, path)).json();
    check(path, entry);
    entries.push(entry);
  } catch (error) {
    errors.push(`${path}: ${(error as Error).message}`);
  }
}

entries.sort((a, b) => String(a.id).localeCompare(String(b.id), "en"));
for (let i = 1; i < entries.length; i++) {
  if (entries[i].id === entries[i - 1].id) errors.push(`duplicate id "${entries[i].id}"`);
}
if (errors.length) {
  console.error(errors.sort().join("\n"));
  process.exit(1);
}

const index = JSON.stringify({ schema_version: 1, entries }, null, 2) + "\n";
const target = Bun.file(join(root, "index.json"));
if (process.argv.includes("--check")) {
  if (!(await target.exists()) || (await target.text()) !== index) {
    console.error("index.json is stale. Run: bun run scripts/build.ts");
    process.exit(1);
  }
} else {
  await Bun.write(target, index);
}
console.log(`${entries.length} entries OK`);
