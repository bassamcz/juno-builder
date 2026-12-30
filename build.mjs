// Bundles src into app.js and app.css: npm run build
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
const hash = (...files) => files.reduce((h, f) => h.update(readFileSync(f)), createHash("sha256")).digest("hex").slice(0, 8);
await build({
  entryPoints: { app: "src/app.tsx" }, outdir: ".", bundle: true, minify: true, format: "esm", target: "es2022", jsx: "automatic", legalComments: "linked", external: ["*.woff2", "*.webp"],
  define: { "process.env.NODE_ENV": '"production"', PICTURES: JSON.stringify(hash(...readdirSync("thumbs").sort().map((f) => "thumbs/" + f))) },
});
// Browsers keep app.js and app.css for a while without asking, so their address changes with their content.
writeFileSync("index.html", readFileSync("index.html", "utf8").replace(/(app\.(?:js|css))(\?v=\w+)?"/g, (_, f) => `${f}?v=${hash(f)}"`));
