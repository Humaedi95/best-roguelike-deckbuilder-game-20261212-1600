// Emberdeep Delve — entrypoint for the make.fun roguelike deckbuilder bounty.
//
// Node 22, standard library only. This program hands the game in: it copies
// the playable static files from game/ and the real screenshots from
// screenshots/ into the hand-in directory, then writes dossier.json there
// with the vendored make.fun library (buildDossier). The judge reads that
// dossier; the game itself never runs here.
//
// Hand-in directory: /output inside the grader. Anywhere else, set
// MAKEFUN_OUTPUT_DIR to a folder of your own, for example:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the result with `node serve.ts` and open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { closeSync, lstatSync, openSync, readdirSync, readSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

// Where the repository lives on disk, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the scorer itself uses. Only text_max_bytes changes how many
// bytes the dossier holds; the rest refuse an entry the scorer would
// refuse anyway: at most 4 screenshots, each at most 256 KiB; game/ at most
// 993 entries or 48 MiB in all; no path under game/ over 1000 bytes.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

handInGame();
writeDossier();

function handInGame(): void {
  mkdirSync(handInDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(handInDir, "game"), { recursive: true });
  mkdirSync(join(handInDir, "screenshots"), { recursive: true });
  if (existsSync(join(repoRoot, "screenshots"))) {
    cpSync(join(repoRoot, "screenshots"), join(handInDir, "screenshots"), {
      recursive: true,
    });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(handInDir, "dossier.json"), buildDossier(handInDir, scorerCaps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at the first thing it refuses. List everything it
    // would refuse, so one local run shows all of it, then exit 1. The
    // grader keeps a run's output, so read this locally before submitting.
    console.error(explainRefusal(handInDir, scorerCaps, err));
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------------------
// Refusal report: every reason buildDossier would refuse this hand-in, one
// line each. It only reads directory listings and the first 8 bytes of each
// screenshot, the same evidence buildDossier itself weighs.
// ---------------------------------------------------------------------------

function explainRefusal(dir: string, caps: DossierCaps, err: Error): string {
  let reasons: string[] = [];
  try {
    reasons = findRefusals(dir, caps);
  } catch {
    // A file vanished mid-walk; buildDossier's own words below still say
    // what it refused, so fall through with whatever was found so far.
  }
  if (reasons.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const lines = [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasons.length} ${reasons.length === 1 ? "reason" : "reasons"}):`,
    ...reasons.map((reason) => `  ${reason}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ];
  return lines.join("\n");
}

function findRefusals(dir: string, caps: DossierCaps): string[] {
  const reasons: string[] = [];
  const pretty = (value: number): string => value.toLocaleString("en-US");

  checkGameTree(dir, caps, reasons, pretty);
  checkScreenshots(dir, caps, reasons, pretty);
  return reasons;
}

function checkGameTree(
  dir: string,
  caps: DossierCaps,
  reasons: string[],
  pretty: (value: number) => string,
): void {
  const gameDir = join(dir, "game");
  let gameStat;
  try {
    gameStat = lstatSync(gameDir);
  } catch {
    reasons.push("dossier: game/ is missing or not a directory (it holds the static files, its index.html at its root)");
    return;
  }
  if (!gameStat.isDirectory()) {
    reasons.push("dossier: game/ is missing or not a directory (it holds the static files, its index.html at its root)");
    return;
  }

  const maxEntries = caps.game_max_files ?? Infinity;
  const maxBytes = caps.game_max_bytes ?? Infinity;
  const maxPathBytes = caps.game_path_max_bytes ?? 1000;
  const files: { rel: string; bytes: number }[] = [];
  const folders: string[] = [];
  const topCounts = new Map<string, number>();
  const overlong: string[] = [];
  let entries = 0;

  const pending: string[] = [""];
  while (pending.length > 0) {
    const rel = pending.pop()!;
    const abs = rel === "" ? gameDir : join(gameDir, rel);
    const shown = rel === "" ? "game/" : `game/${rel}/`;
    let listing;
    try {
      listing = readdirSync(abs, { withFileTypes: true });
    } catch {
      reasons.push(`dossier: ${shown} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const relPath = rel === "" ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(relPath) > maxPathBytes) {
        overlong.push(`dossier cap: game/${relPath} is a path of ${pretty(Buffer.byteLength(relPath))} bytes (max ${pretty(maxPathBytes)})`);
      }
      entries++;
      const top = relPath.split("/")[0]!;
      if (rel !== "") topCounts.set(top, (topCounts.get(top) ?? 0) + 1);
      const stat = lstatSync(join(gameDir, relPath));
      if (stat.isDirectory()) {
        folders.push(relPath);
        pending.push(relPath);
      } else if (stat.isFile()) {
        files.push({ rel: relPath, bytes: stat.size });
      } else {
        reasons.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }

  reasons.push(...overlong.slice(0, 5));
  if (overlong.length > 5) {
    reasons.push(`dossier cap: ... and ${pretty(overlong.length - 5)} more paths under game/ over ${pretty(maxPathBytes)} bytes`);
  }
  if (entries > maxEntries) {
    const biggest = [...topCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([top, count]) => `game/${top}/ (${pretty(count)})`);
    reasons.push(
      `dossier cap: game/ has ${pretty(entries)} files and directories (max ${pretty(maxEntries)})${biggest.length > 0 ? `; the most in ${biggest.join(", ")}` : ""}`,
    );
  }
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  if (totalBytes > maxBytes) {
    const largest = [...files]
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 3)
      .map((file) => `game/${file.rel} (${pretty(file.bytes)} bytes)`);
    reasons.push(`dossier cap: game/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(maxBytes)}); the largest: ${largest.join(", ")}`);
  }
  const index = files.find((file) => file.rel === "index.html");
  if (folders.includes("index.html")) {
    reasons.push("dossier: game/index.html is a directory, not the page");
  } else if (index === undefined) {
    reasons.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
  } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
    reasons.push(`dossier cap: game/index.html is ${pretty(index.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
  }
}

function checkScreenshots(
  dir: string,
  caps: DossierCaps,
  reasons: string[],
  pretty: (value: number) => string,
): void {
  const shotsDir = join(dir, "screenshots");
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  let shotsStat;
  try {
    shotsStat = lstatSync(shotsDir);
  } catch {
    reasons.push("dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)");
    return;
  }
  if (!shotsStat.isDirectory()) {
    reasons.push("dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)");
    return;
  }
  let listing;
  try {
    listing = readdirSync(shotsDir, { withFileTypes: true });
  } catch {
    reasons.push("dossier: screenshots/ cannot be read");
    return;
  }
  const shots = listing
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort();
  if (shots.length === 0) {
    reasons.push("dossier: screenshots/ holds no image (the first by name is the cover)");
  }
  if (shots.length > maxShots) {
    reasons.push(`dossier cap: screenshots/ has ${pretty(shots.length)} files (max ${pretty(maxShots)}): ${shots.join(", ")}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      reasons.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const shotPath = join(shotsDir, name);
    const bytes = lstatSync(shotPath).size;
    if (bytes > maxShotBytes) {
      reasons.push(`dossier cap: screenshots/${name} is ${pretty(bytes)} bytes (max ${pretty(maxShotBytes)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(shotPath, "r");
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      reasons.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
    }
  }
}
