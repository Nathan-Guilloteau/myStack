// ============================================================
// scripts/generate-docs.mjs — Génère la doc MD auto (MYS-14)
//
// Usage (depuis la racine du repo, après `npm run build` et
// `node scripts/export-openapi.mjs`) :
//   node scripts/generate-docs.mjs
//
// Produit dans docs/ :
//   - README.md      → index de la doc
//   - API.md         → générée depuis openapi.json (routes, méthodes, résumés)
//   - STRUCTURE.md   → arborescence de src/ et frontend/src/ avec la 1re ligne
//                      de commentaire de chaque fichier (son "rôle")
//
// Commitée automatiquement par le workflow openapi-export.yml à chaque
// push sur main → la doc est toujours à jour du code.
// ============================================================

import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const DOCS = "docs";
mkdirSync(DOCS, { recursive: true });

// ---------- 1. docs/API.md depuis openapi.json ----------
const spec = JSON.parse(readFileSync("openapi.json", "utf8"));
const apiLines = [
  "# 📖 API — myStack",
  "",
  `> Généré automatiquement depuis \`openapi.json\` (OpenAPI ${spec.openapi}) — ne pas éditer à la main.`,
  "",
  `**Titre** : ${spec.info.title} — ${spec.info.version}`,
  "",
  `**Serveurs** : ${spec.servers.map((s) => `\`${s.url}\` (${s.description})`).join(", ")}`,
  "",
  "## Endpoints",
  "",
];
for (const [path, ops] of Object.entries(spec.paths)) {
  for (const [method, op] of Object.entries(ops)) {
    apiLines.push(`### \`${method.toUpperCase()} ${path}\``, "");
    if (op.summary) apiLines.push(`**${op.summary}**`, "");
    if (op.description) apiLines.push(op.description, "");
    const responses = Object.entries(op.responses ?? {})
      .map(([code, r]) => `\`${code}\` — ${r.description ?? ""}`)
      .join(" · ");
    if (responses) apiLines.push(`Réponses : ${responses}`, "");
    apiLines.push("");
  }
}
writeFileSync(join(DOCS, "API.md"), apiLines.join("\n"));

// ---------- 2. docs/STRUCTURE.md — arborescence + rôle des fichiers ----------
function firstCommentLine(file) {
  const content = readFileSync(file, "utf8");
  // 1er commentaire contenant des lettres (on saute les séparateurs ====)
  const m = content.match(/\/\/\s*([A-Za-zÀ-ÿ].*)/);
  return m ? m[1].trim().replace(/—.*$/, "").trim() : "";
}
function tree(dir, base) {
  const out = [];
  for (const entry of readdirSync(dir).sort()) {
    if (entry === "node_modules" || entry === "dist" || entry.startsWith(".")) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(`- \`${relative(base, full)}/\``, ...tree(full, base).map((l) => "  " + l));
    } else if (/\.(ts|tsx)$/.test(entry)) {
      const role = firstCommentLine(full);
      out.push(`- \`${relative(base, full)}\`${role ? ` — ${role}` : ""}`);
    }
  }
  return out;
}
const structLines = [
  "# 🗂️ Structure du code — myStack",
  "",
  "> Généré automatiquement — ne pas éditer à la main. Le rôle de chaque fichier est lu dans son 1er commentaire.",
  "",
  "## API (backend, racine du repo)",
  "",
  ...tree("src", "."),
  "",
  "## Front (frontend/)",
  "",
  ...tree("frontend/src", "frontend"),
  "",
];
writeFileSync(join(DOCS, "STRUCTURE.md"), structLines.join("\n"));

// ---------- 3. docs/README.md — index ----------
writeFileSync(
  join(DOCS, "README.md"),
  [
    "# 📚 Documentation myStack (auto-générée)",
    "",
    "Cette doc est **régénérée automatiquement à chaque push sur main** (workflow `openapi-export.yml`) :",
    "",
    "- [USER-GUIDE.md](./USER-GUIDE.md) — 👋 guide **visiteurs/utilisateurs** (manuel, à jour de l'IHM)",
    "- [API.md](./API.md) — endpoints REST générés depuis la spec OpenAPI",
    "- [STRUCTURE.md](./STRUCTURE.md) — arborescence du code et rôle des fichiers",
    "",
    `Dernière génération : ${new Date().toISOString().slice(0, 10)}`,
    "",
  ].join("\n")
);

console.log("✅ docs/ générées : docs/README.md, docs/API.md, docs/STRUCTURE.md");
