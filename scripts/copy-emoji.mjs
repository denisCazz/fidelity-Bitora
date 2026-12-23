/** Copia i disegni delle emoji (Twemoji, CC BY 4.0) in public/emoji. Gira da solo prima di dev e build. */
import fs from "node:fs";
import path from "node:path";

const from = path.resolve("node_modules/@twemoji/svg");
const to = path.resolve("public/emoji");
fs.mkdirSync(to, { recursive: true });
const files = fs.readdirSync(from).filter((file) => file.endsWith(".svg"));
for (const file of files) fs.copyFileSync(path.join(from, file), path.join(to, file));
console.log(`[emoji] ${files.length} disegni in public/emoji`);
