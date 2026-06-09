import sharp from "sharp";
import { readFileSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const svg = readFileSync(join(__dirname, "../public/icons/icon.svg"));

mkdirSync(join(__dirname, "../public/icons"), { recursive: true });

for (const size of [192, 512]) {
  await sharp(svg).resize(size, size).png().toFile(join(__dirname, `../public/icons/icon-${size}.png`));
}

console.log("Icons generated!");
