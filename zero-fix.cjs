const fs = require("node:fs");
const path = require("node:path");
const root = process.cwd();
const changes = [];
function edit(file, transform) {
  const p = path.join(root, file);
  const before = fs.readFileSync(p, "utf8");
  const after = transform(before);
  if (after !== before) changes.push({p, before, after, file});
  else console.log("No matching change (check manually): " + file);
}
edit("hooks/useStatistics.ts", s => s.replace(/const startingCash\s*=\s*2300000\s*;/, "const startingCash = 0;"));
edit("hooks/useAssets.ts", s => s.replace(/setAssets\(\[\s*\{\s*id:\s*1,\s*name:\s*"Gold",\s*type:\s*"Gold",\s*value:\s*250000,?\s*\}\s*\]\);/, "setAssets([]);"));
edit("data/dashboard.ts", s => s.replace(/change:\s*"\+2\.1%"/, 'change: "—"'));
if (!changes.length) { console.log("No changes applied. Send the output and current source files."); process.exit(1); }
for (const c of changes) {
  fs.copyFileSync(c.p, c.p + ".before-zero-fix");
  fs.writeFileSync(c.p, c.after);
  console.log("Updated " + c.file);
}
console.log("Done. Review any 'No matching change' lines, then run npm run build.");
