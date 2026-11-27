#!/usr/bin/env node
/**
 * Verifies that every static translation key used in the source exists in
 * both messages/ar.json and messages/en.json, and that both files have the
 * same key set. Dynamic keys (template literals) are checked by prefix only.
 *
 * Usage: node scripts/check-i18n.mjs
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const messages = {
  ar: JSON.parse(fs.readFileSync(path.join(root, "messages/ar.json"), "utf8")),
  en: JSON.parse(fs.readFileSync(path.join(root, "messages/en.json"), "utf8")),
};

function flatten(obj, prefix = "", out = new Set()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key, out);
    else out.add(key);
  }
  return out;
}
const flat = { ar: flatten(messages.ar), en: flatten(messages.en) };

function walk(dir, files = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, files);
    else if (/\.(tsx?|mts)$/.test(e.name)) files.push(p);
  }
  return files;
}

const problems = [];
const used = new Set();
const prefixes = new Set();

for (const file of walk(path.join(root, "src"))) {
  const src = fs.readFileSync(file, "utf8");
  /** Declarations in source order: a call uses the closest preceding declaration of that name. */
  const decls = [];
  const decl =
    /(?:const|let)\s+(?:\[\s*)?(\w+)(?:\s*,\s*(\w+))?(?:\s*\])?\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:"([^"]*)"|\{[^}]*namespace:\s*"([^"]*)"[^}]*\})?\s*\)/g;
  let m;
  while ((m = decl.exec(src))) decls.push({ name: m[1], ns: m[3] ?? m[4] ?? "", at: m.index });
  // Promise.all destructuring: const [a, t] = await Promise.all([..., getTranslations("ns")])
  const all = /const\s+\[([^\]]+)\]\s*=\s*await\s+Promise\.all\(\[([\s\S]*?)\]\)/g;
  while ((m = all.exec(src))) {
    const names = m[1].split(",").map((s) => s.trim());
    const calls = m[2].split(/,(?![^(]*\))/).map((s) => s.trim());
    names.forEach((n, i) => {
      const c = calls[i] ?? "";
      const nm = /(?:getTranslations)\(\s*(?:"([^"]*)"|\{[^}]*namespace:\s*"([^"]*)"[^}]*\})?\s*\)/.exec(c);
      if (nm) decls.push({ name: n, ns: nm[1] ?? nm[2] ?? "", at: m.index });
    });
  }
  const names = [...new Set(decls.map((d) => d.name))];
  for (const name of names) {
    const call = new RegExp(`\\b${name}(?:\\.has)?\\(\\s*(["\`])([^"\`]+)\\1`, "g");
    while ((m = call.exec(src))) {
      const raw = m[2];
      const at = m.index;
      const owner = decls.filter((d) => d.name === name && d.at <= at).pop();
      if (!owner) continue;
      const ns = owner.ns;
      const full = ns ? `${ns}.${raw}` : raw;
      if (m[1] === "`") {
        const prefix = full.split("${")[0];
        prefixes.add(`${prefix}|${path.relative(root, file)}`);
        continue;
      }
      if (src.slice(m.index, m.index + name.length + 5).includes(".has(")) continue;
      used.add(full);
      for (const l of ["ar", "en"]) {
        if (!flat[l].has(full)) problems.push(`[${l}] missing "${full}" (${path.relative(root, file)})`);
      }
    }
  }
}

for (const entry of prefixes) {
  const [prefix, file] = entry.split("|");
  for (const l of ["ar", "en"]) {
    if (![...flat[l]].some((k) => k.startsWith(prefix))) problems.push(`[${l}] no keys under dynamic prefix "${prefix}" (${file})`);
  }
}
for (const k of flat.ar) if (!flat.en.has(k)) problems.push(`[en] missing "${k}" (present in ar)`);
for (const k of flat.en) if (!flat.ar.has(k)) problems.push(`[ar] missing "${k}" (present in en)`);

const unique = [...new Set(problems)];
if (unique.length) {
  console.error(unique.join("\n"));
  console.error(`\n${unique.length} i18n problem(s).`);
  process.exit(1);
}
console.log(`i18n OK: ${used.size} static keys checked, ${flat.ar.size} messages per locale.`);
