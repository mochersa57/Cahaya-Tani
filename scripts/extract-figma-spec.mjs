import fs from "node:fs";

const rawJson = fs.readFileSync(process.argv[2] ?? "figma-nodes-v1.0.json", "utf8").replace(/^\uFEFF/, "");
const data = JSON.parse(rawJson);

const frameOrder = [
  ["48:2", "01_Login"],
  ["48:30", "02_Kasir_Utama (Mode Kasir)"],
  ["48:111", "02_Kasir_Utama (Mode Admin)"],
  ["48:186", "03_Sheet_Berat_Eceran"],
  ["48:211", "04_Sheet_Keranjang_Bayar"],
  ["33:405", "04.1_Sheet_Keranjang_Bayar"],
  ["48:252", "05_Modal_Stok_Terpadu Kasir"],
  ["58:572", "05_Modal_Stok_Terpadu Admin"],
  ["48:289", "06_Modal_Rekap_Harian"],
];

function hex(color, alpha = 1) {
  const to = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
  let h = `#${to(color.r)}${to(color.g)}${to(color.b)}`.toUpperCase();
  if (alpha < 1) h += ` (alpha ${Number(alpha.toFixed(2))})`;
  return h;
}

function colorOf(paint) {
  if (!paint) return "";
  if (paint.visible === false) return "";
  if (paint.type === "SOLID") {
    const a = (paint.opacity ?? 1) * (paint.color?.a ?? 1);
    return hex(paint.color ?? { r: 0, g: 0, b: 0 }, a);
  }
  if (paint.type?.startsWith("GRADIENT")) {
    const stops = (paint.gradientStops ?? [])
      .map((s) => `${hex(s.color)} ${Math.round(s.position * 100)}%`)
      .join(", ");
    return `${paint.type} [${stops}]`;
  }
  if (paint.type === "IMAGE") return `IMAGE (${paint.scaleMode ?? ""})`;
  return paint.type ?? "";
}

function fillsStr(node) {
  const fs = (node.fills ?? []).filter((f) => f.visible !== false);
  if (!fs.length) return "";
  return fs.map(colorOf).filter(Boolean).join(" + ");
}

function strokesStr(node) {
  const ss = (node.strokes ?? []).filter((s) => s.visible !== false);
  if (!ss.length) return "";
  const weight = node.strokeWeight ?? 1;
  return `${ss.map(colorOf).filter(Boolean).join(" + ")} ${weight}px`;
}

function effectsStr(node) {
  const es = (node.effects ?? []).filter((e) => e.visible !== false);
  if (!es.length) return "";
  return es
    .map((e) => {
      const parts = [e.type];
      if (e.radius != null) parts.push(`r=${e.radius}`);
      if (e.offset) parts.push(`@${Math.round(e.offset.x)},${Math.round(e.offset.y)}`);
      if (e.color) parts.push(hex(e.color));
      return parts.join(" ");
    })
    .join("; ");
}

function layoutStr(node) {
  const parts = [];
  if (node.layoutMode && node.layoutMode !== "NONE") {
    parts.push(node.layoutMode);
    if (node.itemSpacing != null) parts.push(`gap ${node.itemSpacing}`);
    const p = [node.paddingTop, node.paddingRight, node.paddingBottom, node.paddingLeft];
    if (p.some((v) => v != null && v !== 0)) {
      parts.push(`pad ${p.map((v) => v ?? 0).join("/")}`);
    }
    if (node.primaryAxisAlignItems) parts.push(`justify ${node.primaryAxisAlignItems}`);
    if (node.counterAxisAlignItems) parts.push(`align ${node.counterAxisAlignItems}`);
  } else {
    parts.push("absolute");
  }
  if (node.cornerRadius) parts.push(`radius ${node.cornerRadius}`);
  else if (node.rectangleCornerRadii) parts.push(`radius ${node.rectangleCornerRadii.join("/")}`);
  const f = fillsStr(node);
  if (f) parts.push(`fill ${f}`);
  const s = strokesStr(node);
  if (s) parts.push(`stroke ${s}`);
  const e = effectsStr(node);
  if (e) parts.push(`effect ${e}`);
  if (node.opacity != null && node.opacity !== 1) parts.push(`opacity ${node.opacity}`);
  if (node.visible === false) parts.push("HIDDEN");
  return parts.join(", ");
}

function textStr(node) {
  if (node.type !== "TEXT") return "";
  const st = node.style ?? {};
  const parts = [];
  if (node.characters) parts.push(JSON.stringify(node.characters));
  const font = [st.fontFamily, st.fontWeight ?? st.fontPostScriptName, st.fontSize ? `${st.fontSize}px` : null]
    .filter(Boolean)
    .join(" ");
  if (font) parts.push(font);
  if (st.lineHeightPx) parts.push(`lh ${Math.round(st.lineHeightPx)}px`);
  if (st.letterSpacing) parts.push(`ls ${st.letterSpacing}`);
  if (st.textAlignHorizontal) parts.push(`align ${st.textAlignHorizontal}`);
  const f = fillsStr(node);
  if (f) parts.push(`color ${f}`);
  return parts.join(" | ");
}

function instanceStr(node) {
  if (node.type !== "INSTANCE") return "";
  const parts = [];
  if (node.componentId) parts.push(`instance of ${node.componentId}`);
  const props = node.componentProperties ?? {};
  const keys = Object.keys(props);
  if (keys.length) {
    parts.push(`props { ${keys.map((k) => `${k}=${JSON.stringify(props[k].value)}`).join(", ")} }`);
  }
  return parts.join(" ");
}

function walk(node, depth, lines) {
  const box = node.absoluteBoundingBox ?? {};
  const w = Math.round(box.width ?? node.size?.x ?? 0);
  const h = Math.round(box.height ?? node.size?.y ?? 0);
  const pos = box.x != null ? ` @ (${Math.round(box.x)},${Math.round(box.y)})` : "";
  lines.push(`${"  ".repeat(depth)}- [${node.type}] ${JSON.stringify(node.name)} (${node.id}) ${w}x${h}${pos}`);
  const details = [layoutStr(node), textStr(node), instanceStr(node)].filter(Boolean);
  if (details.length) lines.push(`${"  ".repeat(depth + 1)}· ${details.join(" · ")}`);
  for (const child of node.children ?? []) walk(child, depth + 1, lines);
}

const out = [];
out.push("# Spesifikasi Figma — Page v1.0");
out.push("");
out.push("File: IMKUAS (W6MD6bCQJOhik9kOaAkb82)");
out.push("");

for (const [id, label] of frameOrder) {
  const doc = data.nodes?.[id]?.document;
  if (!doc) {
    out.push(`## ${label} (${id}) — TIDAK DITEMUKAN`);
    out.push("");
    continue;
  }
  const box = doc.absoluteBoundingBox ?? {};
  out.push(`## ${label}`);
  out.push("");
  out.push(`- Node: \`${id}\``);
  out.push(`- Nama: ${JSON.stringify(doc.name)}`);
  out.push(`- Ukuran: ${Math.round(box.width ?? 0)} x ${Math.round(box.height ?? 0)}`);
  out.push(`- Posisi: (${Math.round(box.x ?? 0)}, ${Math.round(box.y ?? 0)})`);
  out.push(`- Background: ${fillsStr(doc) || (doc.backgroundColor ? hex(doc.backgroundColor) : "—")}`);
  out.push("");
  const lines = [];
  walk(doc, 0, lines);
  out.push(...lines);
  out.push("");
}

const target = process.argv[3] ?? "figma-spec-v1.0.md";
fs.writeFileSync(target, out.join("\n"), "utf8");
console.log(`Wrote ${target} (${out.length} lines)`);
