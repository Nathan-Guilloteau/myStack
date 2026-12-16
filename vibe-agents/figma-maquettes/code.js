// ============================================================
// myStack Maquettes Generator — Plugin Figma
// Génère 3 propositions de maquettes dans la page courante.
// ============================================================

// --- Tokens de design (shadcn/ui light theme) ---
const C = {
  bg:        { r: 1,    g: 1,    b: 1 },       // #FFFFFF
  fg:        { r: 0.04, g: 0.04, b: 0.07 },    // #0A0A1A
  muted:     { r: 0.96, g: 0.96, b: 0.96 },    // #F4F4F5
  mutedFg:   { r: 0.44, g: 0.44, b: 0.48 },    // #71717A
  border:    { r: 0.89, g: 0.89, b: 0.91 },    // #E4E4E7
  primary:   { r: 0.09, g: 0.09, b: 0.11 },    // #18181B
  primaryFg: { r: 0.98, g: 0.98, b: 0.98 },    // #FAFAFA
  destructive:{ r: 0.94, g: 0.27, b: 0.27 },   // #EF4444
  green:     { r: 0.13, g: 0.65, b: 0.34 },    // #22C55E
  amber:     { r: 0.96, g: 0.62, b: 0.04 },    // #F59E0B
  blue:      { r: 0.05, g: 0.6,  b: 1 },       // #0D99FF
};

// --- Helpers ---
function rect(name, x, y, w, h, fill, radius = 0, parent) {
  const r = figma.createRectangle();
  r.name = name;
  r.x = x; r.y = y; r.resize(w, h);
  r.fills = [{ type: "SOLID", color: fill }];
  if (radius > 0) r.cornerRadius = radius;
  else r.rectangleCornerRadii = [0, 0, 0, 0];
  if (parent) parent.appendChild(r);
  return r;
}

function text(name, x, y, content, size, color, weight = "Regular", parent, w = 200) {
  const t = figma.createText();
  t.name = name;
  t.x = x; t.y = y;
  t.resize(w, size * 1.5);
  t.characters = content;
  t.fontSize = size;
  t.fills = [{ type: "SOLID", color: color }];
  t.fontName = { family: "Inter", style: weight === "Bold" ? "Bold" : weight === "Medium" ? "Medium" : "Regular" };
  if (parent) parent.appendChild(t);
  return t;
}

function frame(name, x, y, w, h, parent) {
  const f = figma.createFrame();
  f.name = name;
  f.x = x; f.y = y;
  f.resize(w, h);
  f.fills = [{ type: "SOLID", color: C.bg }];
  if (parent) parent.appendChild(f);
  return f;
}

function card(parent, x, y, w, h) {
  const c = frame("Card", x, y, w, h, parent);
  c.fills = [{ type: "SOLID", color: C.bg }];
  c.strokes = [{ type: "SOLID", color: C.border }];
  c.strokeWeight = 1;
  c.cornerRadius = 12;
  c.layoutMode = "VERTICAL";
  c.paddingLeft = 16; c.paddingRight = 16;
  c.paddingTop = 16; c.paddingBottom = 16;
  c.itemSpacing = 8;
  return c;
}

function badge(parent, x, y, label, bgColor, fgColor) {
  const b = frame("Badge", x, y, 28, 22, parent);
  b.fills = [{ type: "SOLID", color: bgColor }];
  b.cornerRadius = 6;
  b.layoutMode = "HORIZONTAL";
  b.primaryAxisAlignItems = "CENTER";
  b.counterAxisAlignItems = "CENTER";
  const t = figma.createText();
  t.characters = label;
  t.fontSize = 11;
  t.fontName = { family: "Inter", style: "SemiBold" };
  t.fills = [{ type: "SOLID", color: fgColor }];
  b.appendChild(t);
  return b;
}

function button(parent, x, y, label, w = 100, variant = "primary") {
  const bg = variant === "primary" ? C.primary : variant === "destructive" ? C.destructive : C.muted;
  const fg = variant === "primary" ? C.primaryFg : variant === "destructive" ? C.bg : C.fg;
  const b = frame("Button · " + label, x, y, w, 36, parent);
  b.fills = [{ type: "SOLID", color: bg }];
  b.cornerRadius = 8;
  if (variant === "outline") {
    b.fills = [{ type: "SOLID", color: C.bg }];
    b.strokes = [{ type: "SOLID", color: C.border }];
    b.strokeWeight = 1;
  }
  b.layoutMode = "HORIZONTAL";
  b.primaryAxisAlignItems = "CENTER";
  b.counterAxisAlignItems = "CENTER";
  const t = figma.createText();
  t.characters = label;
  t.fontSize = 13;
  t.fontName = { family: "Inter", style: "Medium" };
  t.fills = [{ type: "SOLID", color: variant === "outline" ? C.fg : fg }];
  b.appendChild(t);
  return b;
}

function input(parent, x, y, placeholder, w = 300) {
  const i = frame("Input", x, y, w, 36, parent);
  i.fills = [{ type: "SOLID", color: C.bg }];
  i.strokes = [{ type: "SOLID", color: C.border }];
  i.strokeWeight = 1;
  i.cornerRadius = 8;
  i.layoutMode = "HORIZONTAL";
  i.primaryAxisAlignItems = "CENTER";
  i.paddingLeft = 12;
  const t = figma.createText();
  t.characters = placeholder;
  t.fontSize = 13;
  t.fontName = { family: "Inter", style: "Regular" };
  t.fills = [{ type: "SOLID", color: C.mutedFg }];
  i.appendChild(t);
  return i;
}

// ============================================================
// MAQUETTE A — Dashboard sidebar
// ============================================================
function createMaquetteA(page, startX) {
  const W = 1440, H = 900;
  const f = frame("A — Dashboard sidebar", startX, 0, W, H, page);
  f.fills = [{ type: "SOLID", color: C.muted }];

  // Sidebar
  const sb = frame("Sidebar", 0, 0, 240, H, f);
  sb.fills = [{ type: "SOLID", color: C.bg }];
  sb.strokes = []; 
  rect("border-r", 239, 0, 1, H, C.border, 0, sb);
  text("logo", 16, 16, "🚀 myStack", 18, C.fg, "Bold", sb, 200);
  
  const navItems = ["📋 Items", "📊 Dashboard", "👥 Équipe", "⚙️ Paramètres"];
  navItems.forEach((item, i) => {
    const y = 64 + i * 40;
    if (i === 0) rect("nav-active", 8, y - 4, 224, 32, C.muted, 6, sb);
    text("nav-" + i, 16, y, item, 13, i === 0 ? C.fg : C.mutedFg, i === 0 ? "Medium" : "Regular", sb, 200);
  });
  
  // Avatar
  const av = frame("Avatar", 16, H - 48, 32, 32, sb);
  av.fills = [{ type: "SOLID", color: C.muted }];
  av.cornerRadius = 16;
  const avT = figma.createText();
  avT.characters = "NG"; avT.fontSize = 11;
  avT.fontName = { family: "Inter", style: "Medium" };
  avT.fills = [{ type: "SOLID", color: C.fg }];
  av.appendChild(avT);
  av.layoutMode = "HORIZONTAL";
  av.primaryAxisAlignItems = "CENTER";
  av.counterAxisAlignItems = "CENTER";
  text("username", 56, H - 40, "Nathan", 13, C.fg, "Regular", sb, 100);

  // Contenu principal
  const main = frame("Main", 240, 0, W - 240, H, f);
  main.fills = [{ type: "SOLID", color: C.muted }];
  main.layoutMode = "VERTICAL";
  main.paddingLeft = 24; main.paddingRight = 24;
  main.paddingTop = 24;
  main.itemSpacing = 16;

  // Stats row
  const statsRow = frame("Stats", 0, 0, W - 240 - 48, 80, main);
  statsRow.fills = [];
  statsRow.layoutMode = "HORIZONTAL";
  statsRow.itemSpacing = 16;
  [["Total items", "6", C.fg], ["En cours", "3", C.amber], ["Terminés", "12", C.green]].forEach(([label, val, color], i) => {
    const sc = card(statsRow, 0, 0, (W - 240 - 48 - 32) / 3, 80);
    text("stat-label", 0, 0, label, 12, C.mutedFg, "Regular", sc, 150);
    text("stat-val", 0, 24, val, 24, color, "Bold", sc, 100);
  });

  // Quick add
  const qa = frame("QuickAdd", 0, 0, W - 240 - 48, 52, main);
  qa.fills = [{ type: "SOLID", color: C.bg }];
  qa.cornerRadius = 12;
  qa.strokes = [{ type: "SOLID", color: C.border }];
  qa.strokeWeight = 1;
  qa.layoutMode = "HORIZONTAL";
  qa.primaryAxisAlignItems = "CENTER";
  qa.paddingLeft = 16; qa.paddingRight = 16;
  qa.itemSpacing = 8;
  const qaInput = figma.createText();
  qaInput.characters = "Nouvel item..."; qaInput.fontSize = 13;
  qaInput.fontName = { family: "Inter", style: "Regular" };
  qaInput.fills = [{ type: "SOLID", color: C.mutedFg }];
  qaInput.resize(300, 20);
  qa.appendChild(qaInput);
  button(qa, 0, 0, "+ Ajouter", 100, "primary");

  // Item cards
  const items = ["Configurer CI/CD", "Page d'atterrissage", "Authentification", "Dashboard analytics"];
  items.forEach((name, i) => {
    const ic = card(main, 0, 0, W - 240 - 48, 64);
    ic.layoutMode = "HORIZONTAL";
    ic.primaryAxisAlignItems = "CENTER";
    ic.counterAxisAlignItems = "CENTER";
    ic.paddingLeft = 16; ic.paddingRight = 16;
    const col = frame("col", 0, 0, 400, 40, ic);
    col.fills = [];
    col.layoutMode = "VERTICAL";
    col.itemSpacing = 2;
    text("item-name", 0, 0, name, 14, C.fg, "Medium", col, 300);
    text("item-desc", 0, 20, "Description de l'item...", 12, C.mutedFg, "Regular", col, 300);
    button(ic, 0, 0, "✏️", 36, "outline");
    button(ic, 0, 0, "🗑️", 36, "destructive");
  });

  return f;
}

// ============================================================
// MAQUETTE B — Vue centrée
// ============================================================
function createMaquetteB(page, startX) {
  const W = 1440, H = 900;
  const f = frame("B — Vue centrée", startX, 0, W, H, page);
  f.fills = [{ type: "SOLID", color: C.muted }];

  // Header
  rect("header", 0, 0, W, 56, C.bg, 0, f);
  rect("header-border", 0, 55, W, 1, C.border, 0, f);
  text("logo", 24, 16, "myStack", 18, C.fg, "Bold", f, 100);
  button(f, W - 120, 10, "Connexion", 100, "outline");

  // Hero
  text("hero-title", 320, 100, "Gérez vos items simplement", 36, C.fg, "Bold", f, 800);
  text("hero-sub", 320, 150, "Un CRUD rapide, propre et efficace.", 18, C.mutedFg, "Regular", f, 600);

  // Form card
  const fc = card(f, 464, 200, 512, 220);
  text("form-title", 0, 0, "➕ Nouvel item", 16, C.fg, "Bold", fc, 200);
  input(fc, 0, 0, "Nom", 480);
  input(fc, 0, 0, "Description", 480);
  button(fc, 0, 0, "Créer l'item", 480, "primary");

  // Grid of cards
  const gridX = 120, gridY = 460, cw = 380, ch = 140, gap = 16;
  const names = ["Configurer CI/CD", "Page d'atterrissage", "Authentification", "Dashboard analytics", "API rate limiting", "Dark mode"];
  names.forEach((name, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const cc = card(f, gridX + col * (cw + gap), gridY + row * (ch + gap), cw, ch);
    text("g-name", 0, 0, name, 15, C.fg, "Medium", cc, 300);
    text("g-desc", 0, 24, "Description...", 12, C.mutedFg, "Regular", cc, 300);
    button(cc, 0, 0, "Modifier", 80, "outline");
    button(cc, 0, 0, "Suppr.", 70, "destructive");
  });

  return f;
}

// ============================================================
// MAQUETTE C — Kanban
// ============================================================
function createMaquetteC(page, startX) {
  const W = 1440, H = 900;
  const f = frame("C — Kanban board", startX, 0, W, H, page);
  f.fills = [{ type: "SOLID", color: C.muted }];

  // Header
  rect("header", 0, 0, W, 56, C.bg, 0, f);
  rect("header-border", 0, 55, W, 1, C.border, 0, f);
  text("logo", 24, 16, "🚀 myStack — Board", 18, C.fg, "Bold", f, 200);
  button(f, W - 160, 10, "+ Nouvelle tâche", 140, "primary");

  // Columns
  const cols = [
    { title: "📝 À faire", count: "2", badgeBg: C.muted, badgeFg: C.fg, items: ["Configurer CI/CD", "Page d'atterrissage"] },
    { title: "🔨 En cours", count: "2", badgeBg: C.amber, badgeFg: C.bg, items: ["Authentification", "Dashboard analytics"] },
    { title: "✅ Terminé", count: "2", badgeBg: C.green, badgeFg: C.bg, items: ["API rate limiting", "Dark mode"] },
  ];
  cols.forEach((col, ci) => {
    const cx = 24 + ci * 336;
    const colF = frame("Colonne · " + col.title, cx, 80, 320, H - 104, f);
    colF.fills = [{ type: "SOLID", color: C.bg }];
    colF.cornerRadius = 12;
    colF.strokes = [{ type: "SOLID", color: C.border }];
    colF.strokeWeight = 1;
    colF.layoutMode = "VERTICAL";
    colF.paddingLeft = 12; colF.paddingRight = 12;
    colF.paddingTop = 12; colF.paddingBottom = 12;
    colF.itemSpacing = 8;

    // Col header
    const hdr = frame("col-header", 0, 0, 296, 28, colF);
    hdr.fills = [];
    hdr.layoutMode = "HORIZONTAL";
    hdr.primaryAxisAlignItems = "CENTER";
    hdr.counterAxisAlignItems = "CENTER";
    hdr.itemSpacing = 8;
    const ht = figma.createText();
    ht.characters = col.title; ht.fontSize = 14;
    ht.fontName = { family: "Inter", style: "Bold" };
    ht.fills = [{ type: "SOLID", color: C.fg }];
    ht.resize(200, 20);
    hdr.appendChild(ht);
    // spacer
    rect("spacer", 0, 0, 200, 1, { r: 1, g: 1, b: 1, a: 0 }, 0, hdr);
    badge(hdr, 0, 0, col.count, col.badgeBg, col.badgeFg);

    // Cards
    col.items.forEach((itemName) => {
      const cc = card(colF, 0, 0, 296, 80);
      cc.fills = [{ type: "SOLID", color: C.muted }];
      cc.cornerRadius = 8;
      cc.paddingLeft = 12; cc.paddingRight = 12;
      cc.paddingTop = 12; cc.paddingBottom = 12;
      text("k-name", 0, 0, itemName, 13, C.fg, "Medium", cc, 260);
      text("k-desc", 0, 20, "Description...", 11, C.mutedFg, "Regular", cc, 260);
    });

    // Drop zone
    const dz = frame("drop-zone", 0, 0, 296, 40, colF);
    dz.fills = [];
    dz.strokes = [{ type: "SOLID", color: C.border }];
    dz.strokeWeight = 2;
    dz.strokeDashPattern = [4, 4];
    dz.cornerRadius = 8;
    dz.layoutMode = "HORIZONTAL";
    dz.primaryAxisAlignItems = "CENTER";
    dz.counterAxisAlignItems = "CENTER";
    const dt = figma.createText();
    dt.characters = "+ Ajouter ici"; dt.fontSize = 12;
    dt.fontName = { family: "Inter", style: "Regular" };
    dt.fills = [{ type: "SOLID", color: C.mutedFg }];
    dz.appendChild(dt);
  });

  return f;
}

// ============================================================
// Main — réception du message UI
// ============================================================
figma.showUI(__html__, { width: 280, height: 320 });

figma.ui.onmessage = async (msg) => {
  if (msg.type !== "generate") return;
  
  const page = figma.currentPage;
  let count = 0;
  let x = 0;
  
  // Charger la police Inter
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  await figma.loadFontAsync({ family: "Inter", style: "Medium" });
  await figma.loadFontAsync({ family: "Inter", style: "SemiBold" });
  await figma.loadFontAsync({ family: "Inter", style: "Bold" });

  if (msg.opts.a) { createMaquetteA(page, x); x += 1480; count++; }
  if (msg.opts.b) { createMaquetteB(page, x); x += 1480; count++; }
  if (msg.opts.c) { createMaquetteC(page, x); x += 1480; count++; }

  figma.ui.postMessage({ type: "done", count });
  figma.notify("✅ " + count + " maquette(s) générée(s) !");
};
