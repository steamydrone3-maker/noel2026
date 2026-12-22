import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { coverSvg, pageSvg, type Variant } from "../lib/art/svg";

const [nameA = "Toi", nameB = "Moi"] = process.argv.slice(2);
mkdirSync("public/art", { recursive: true });

async function out(svg: string, file: string, width = 1200) {
  await sharp(Buffer.from(svg)).resize({ width }).png().toFile(`public/art/${file}`);
  console.log("✓", file);
}

async function main() {
  await out(coverSvg({ nameA, nameB, year: 2026 }), "couverture.png", 1600);
  for (const variant of ["neige", "miel", "guirlande", "etoiles"] as Variant[]) {
    await out(pageSvg(variant, 4), `page-${variant}.png`);
  }
  await out(coverSvg({ nameA, nameB, year: 2026 }), "og.png", 630);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
