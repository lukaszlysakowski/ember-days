// Ember Days — a triptych closed for most of the year. One sheet, plotted on both sides and
// folded: the inside holds Gather's field (one ground, three moments, the wings book-matched so
// each lies on the part of the centre it shows); the outside shows only what escapes it, the next
// four solstices and equinoxes, and the colophon.
// Geometry: sheet.js · outside marks: traces.js · sky days: sky.js · ground: engine.js · letters: lettering.js

const PAPER = '#F7E6D4';
const INK = '#1A1613';
const RED = '#A93B2A';
const PX_PER_MM = 4;                 // screen scale
const MOMENTS = [0.22, 1.20, 2.60];  // erosion aggression: early (left), middle (centre), late (right)
const THREAD_CHAINS = { left: 1, centre: 5, right: 1 };
const PAPER_KEYS = Object.keys(SHEETS);
const PAPER_STORE = 'emberDays-paper';
const OFFSET_STORE = 'emberDays-backOffset';
const PRESETS_KEY = 'emberDaysPresets';

const CONTROL_DEFS = [
    { key: 'paper',    label: 'Paper',         opts: PAPER_KEYS.map(k => SHEETS[k].label), def: 0, setting: true },
    { key: 'view',     label: 'View',          opts: ['Inside', 'Outside', 'Closed'],    def: 0, display: true },
    { key: 'scale',    label: 'Scale',         opts: ['Fine', 'Med', 'Broad'],           def: 1 },
    { key: 'strength', label: 'Strength',      opts: ['Low', 'Med', 'High'],             def: 1 },
    { key: 'count',    label: 'Count',         opts: ['Low', 'Med', 'High'],             def: 0 },
    { key: 'balance',  label: 'Balance',       opts: ['More-eroders', 'Even', 'More-depositors'], def: 1 },
    { key: 'seeding',  label: 'Seeding',       opts: ['Scattered', 'Edge', 'Clustered'], def: 0 },
    { key: 'settle',   label: 'Settle',        opts: ['Off', 'Light', 'Full'],           def: 1 },
    { key: 'wobble',   label: 'Wobble',        opts: ['Off', 'On'],                      def: 0, display: true },
    { key: 'borders',  label: 'Borders',       opts: ['On', 'Off'],                      def: 0, display: true },
    { key: 'fringe',   label: 'Fringe',        opts: ['Off', 'Sparse', 'Full'],          def: 1, display: true },
    { key: 'guides',   label: 'Crease guides', opts: ['On', 'Off'],                      def: 0, display: true }
];

const ui = {};
for (const d of CONTROL_DEFS) ui[d.key] = d.def;
try { const i = PAPER_KEYS.indexOf(localStorage.getItem(PAPER_STORE)); if (i >= 0) ui.paper = i; } catch (e) { /* private mode */ }

const lettering = { font: LETTER_FONTS[0].id, capMm: 2.5 };
let letterFont = null;
let backOffset = { dx: 0, dy: 0 };
try {
    const o = JSON.parse(localStorage.getItem(OFFSET_STORE) || '{}');
    backOffset = { dx: clampOffset(o.dx), dy: clampOffset(o.dy) };
} catch (e) { /* keep zero */ }

const state = { masterSeed: 1, ground: null, inside: null, plotDate: new Date() };
const ctrlButtons = {};
let L = layout(PAPER_KEYS[ui.paper]);

// --- the inside -------------------------------------------------------------------------------

function chainLength(c) { let s = 0; for (let i = 1; i < c.length; i++) s += Math.hypot(c[i].x - c[i - 1].x, c[i].y - c[i - 1].y); return s; }
function orientLR(c) { return c.length >= 2 && c[c.length - 1].x < c[0].x ? c.slice().reverse() : c; }

// The drawn inside: each panel's strokes in sheet mm, wings reflected about their crease and
// clipped to their box. Also the red thread, stitched left → right across the three panels.
function computeInside() {
    const panels = [
        { wing: 'left',   moment: 0, map: p => reflectX(p, L.c1) },
        { wing: 'centre', moment: 1, map: p => p },
        { wing: 'right',  moment: 2, map: p => reflectX(p, L.c2) }
    ];
    const black = [], pieces = [], threadParts = [];
    for (const pn of panels) {
        const box = L.boxes[pn.wing], src = state.ground.panels[pn.moment];
        for (const seg of src.segments) {
            for (const pc of clipPolyline(seg.pts.map(pn.map), box)) {
                black.push({ pts: pc.pts, cls: seg.cls });
                pieces.push({ ...pc, wing: pn.wing });
            }
        }
        const chains = [];
        for (const fr of src.frontier) for (const pc of clipPolyline(fr.map(pn.map), box)) chains.push(pc.pts);
        const longest = chains.sort((a, b) => chainLength(b) - chainLength(a)).slice(0, THREAD_CHAINS[pn.wing]);
        const part = longest.map(orientLR).sort((a, b) => a[0].x - b[0].x).flat();
        if (part.length) threadParts.push(part);
    }
    return { black, pieces, thread: threadParts.flat() };
}

// --- the outside (back of the sheet, offset applied) ---------------------------------------------

function closedHalfCentre(wing) {
    const mid = (L.c1 + L.c2) / 2;
    return wing === 'left' ? (L.c1 + mid) / 2 : (mid + L.c2) / 2;
}

function colophon() {
    const d = state.plotDate;
    return `Ember Days · seed ${state.masterSeed} · ${d.getMonth() + 1}.${d.getDate()}.${String(d.getFullYear()).slice(-2)}`;
}

function skyLine() { return nextSkyDays(state.plotDate).map(formatSkyDay).join(' · '); }

// The cap height actually used: the chosen one, made smaller if either line would not fit its
// half of the closed face with LETTER_MARGIN_MM to spare on each side.
const LETTER_MARGIN_MM = 12;
function effectiveCapMm() {
    const room = (L.c2 - L.c1) / 2 - 2 * LETTER_MARGIN_MM;
    let cap = lettering.capMm;
    for (const text of [skyLine(), colophon()]) {
        const w = textWidthMm(letterFont, text, cap);
        if (w > room) cap = cap * room / w;
    }
    return cap;
}

// Lettering laid out on the closed object (reads upright there), carried to the back of its wing.
function letteringStrokes() {
    const out = [], baseline = L.H - 12, cap = effectiveCapMm();
    const lines = [['left', L.c1, skyLine()], ['right', L.c2, colophon()]];
    for (const [wing, c, text] of lines) {
        for (const st of layoutText(letterFont, text, cap, closedHalfCentre(wing), baseline)) {
            out.push(st.map(p => { const b = backFromClosed(p, c, L.H); return { x: b.x + backOffset.dx, y: b.y + backOffset.dy }; }));
        }
    }
    return out;
}

function outsideStrokes() {
    const ins = state.inside;
    const red = threadTraces(threadCrossings(ins.thread, L), L, backOffset);
    const black = [
        ...fringeTicks(ins.pieces, L, ui.fringe, backOffset),
        ...(ui.guides === 0 ? creaseGuides(L, backOffset) : []),
        ...letteringStrokes()
    ];
    return { black, red };
}

// --- regenerate and draw ------------------------------------------------------------------------

function applyPaper() {
    L = layout(PAPER_KEYS[ui.paper]);
    setGroundBox(L.boxes.centre);
    const w = Math.round(L.W * PX_PER_MM), h = Math.round(L.H * PX_PER_MM);
    if (typeof width !== 'undefined' && width && (width !== w || height !== h)) resizeCanvas(w, h);
    try { localStorage.setItem(PAPER_STORE, PAPER_KEYS[ui.paper]); } catch (e) { /* private mode */ }
}

function regenerate(newSeed) {
    if (newSeed) state.masterSeed = Math.floor(Math.random() * 1e9);
    state.plotDate = new Date();
    applyPaper();
    updateSeedDisplay();
    rollField();
    runGround(MOMENTS);
    state.inside = computeInside();
    renderAll();
    updateCapLabel();
}

function wobblePts(pts) {
    if (!ui.wobble) return pts;
    randomSeed(Math.round(pts[0].x * 100) + 50);
    return pts.map(p => ({ x: p.x + random(-0.12, 0.12), y: p.y + random(-0.12, 0.12) }));
}

function polyline(pts) { beginShape(); for (const p of pts) vertex(p.x, p.y); endShape(); }

function creaseLines() {
    stroke(0, 0, 0, 40);
    strokeWeight(0.15);
    drawingContext.setLineDash([1.5, 1.5]);
    line(L.c1, 0, L.c1, L.H);
    line(L.c2, 0, L.c2, L.H);
    drawingContext.setLineDash([]);
}

function boxPath(b) { return [{ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x1, y: b.y1 }, { x: b.x0, y: b.y1 }, { x: b.x0, y: b.y0 }]; }

function renderAll() {
    if (!state.inside) return;
    push();
    scale(PX_PER_MM);
    noFill();
    const view = CONTROL_DEFS[1].opts[ui.view];
    if (view === 'Inside') {
        background(PAPER);
        creaseLines();
        stroke(INK);
        for (const s of state.inside.black) { strokeWeight(s.cls ? 0.32 : 0.2); polyline(wobblePts(s.pts)); }
        if (state.inside.thread.length >= 2) { stroke(RED); strokeWeight(0.7); polyline(wobblePts(state.inside.thread)); }
        if (ui.borders === 0) { stroke(INK); strokeWeight(0.45); for (const b of Object.values(L.boxes)) polyline(boxPath(b)); }
    } else {
        const out = outsideStrokes();
        if (view === 'Outside') {
            background(PAPER);
            creaseLines();
            stroke(INK); strokeWeight(0.25); for (const st of out.black) polyline(st);
            stroke(RED); strokeWeight(0.5); for (const st of out.red) polyline(st);
        } else {
            background('#0d0c0a');
            noStroke(); fill(PAPER); rect(L.c1, 0, L.c2 - L.c1, L.H); noFill();
            stroke(0, 0, 0, 40); strokeWeight(0.15); line(L.W / 2, 0, L.W / 2, L.H);   // the seam
            const toClosed = st => {
                const back = st.map(p => ({ x: p.x - backOffset.dx, y: p.y - backOffset.dy }));
                const x = back.reduce((s, p) => s + p.x, 0) / back.length;   // which wing it is on
                if (x < L.c1 - 1e-6) return back.map(p => closedFromBack(p, L.c1, L.H));
                if (x > L.c2 + 1e-6) return back.map(p => closedFromBack(p, L.c2, L.H));
                return null;   // crease guides and anything on the centre's back are not seen
            };
            stroke(INK); strokeWeight(0.25); for (const st of out.black) { const c = toClosed(st); if (c) polyline(c); }
            stroke(RED); strokeWeight(0.5); for (const st of out.red) { const c = toClosed(st); if (c) polyline(c); }
        }
    }
    pop();
}

// --- SVG ----------------------------------------------------------------------------------------

function pathD(pts) { return 'M ' + pts.map(p => `${p.x.toFixed(3)} ${p.y.toFixed(3)}`).join(' L '); }

function svgGroup(id, color, paths) {
    if (!paths.length) return '';
    return `  <g id="${id}" inkscape:groupmode="layer" inkscape:label="${id}" stroke="${color}" stroke-width="0.3" fill="none" stroke-linecap="round" stroke-linejoin="round">\n` +
        paths.map(d => `    <path d="${d}"/>\n`).join('') + '  </g>\n';
}

function svgDoc(blackPaths, redPaths, label) {
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
        `<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" ` +
        `width="${L.W}mm" height="${L.H}mm" viewBox="0 0 ${L.W} ${L.H}">\n` +
        `  <title>${label}</title>\n` +
        `  <rect width="${L.W}" height="${L.H}" fill="${PAPER}"/>\n` +
        svgGroup('Black', INK, blackPaths) + svgGroup('Red', RED, redPaths) + '</svg>\n';
}

// side: 'inside' | 'outside'
function buildSVG(side = currentSide() || 'inside') {   // no side given: the one in view
    if (side === 'outside') {
        const out = outsideStrokes();
        return svgDoc(out.black.map(pathD), out.red.map(pathD), `${colophon()} · outside`);
    }
    const ins = state.inside;
    const black = ins.black.map(s => pathD(wobblePts(s.pts)));
    if (ui.borders === 0) for (const b of Object.values(L.boxes)) black.push(pathD(boxPath(b)));
    const red = ins.thread.length >= 2 ? [pathD(wobblePts(ins.thread))] : [];
    return svgDoc(black, red, `${colophon()} · inside`);
}

// Crosshairs at every panel-box corner and both crease ends; the back is the front mirrored.
function buildRegistrationSVG(side) {
    const pts = [];
    for (const b of Object.values(L.boxes)) pts.push({ x: b.x0, y: b.y0 }, { x: b.x1, y: b.y0 }, { x: b.x0, y: b.y1 }, { x: b.x1, y: b.y1 });
    for (const c of [L.c1, L.c2]) pts.push({ x: c, y: 3 }, { x: c, y: L.H - 3 });
    const at = side === 'outside' ? pts.map(p => toBack(p, L.H, backOffset)) : pts;
    const paths = [];
    for (const p of at) { paths.push(pathD([{ x: p.x - 3, y: p.y }, { x: p.x + 3, y: p.y }])); paths.push(pathD([{ x: p.x, y: p.y - 3 }, { x: p.x, y: p.y + 3 }])); }
    return svgDoc(paths, [], `Ember Days registration test · ${side}`);
}

// The side in view, for the plot buttons and the svg button (null on Closed).
function currentSide() {
    const v = CONTROL_DEFS[1].opts[ui.view];
    return v === 'Inside' ? 'inside' : v === 'Outside' ? 'outside' : null;
}

function plotSVG() {
    const side = currentSide();
    if (!side) { alert('Pick Inside or Outside to plot.'); return null; }
    return buildSVG(side);
}

function downloadBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportSVG() {
    const svg = plotSVG();
    if (svg) downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `ember-days-seed${state.masterSeed}-${currentSide()}.svg`);
}

function exportPNG(s) {
    pixelDensity(s);
    renderAll();
    saveCanvas(`ember-days-seed${state.masterSeed}-${(CONTROL_DEFS[1].opts[ui.view]).toLowerCase()}-${s}x`, 'png');
    pixelDensity(1);
    renderAll();
}

function exportRegistration() {
    for (const side of ['inside', 'outside']) {
        downloadBlob(new Blob([buildRegistrationSVG(side)], { type: 'image/svg+xml' }), `ember-days-registration-${PAPER_KEYS[ui.paper]}-${side}.svg`);
    }
}

// --- controls -----------------------------------------------------------------------------------

function syncControlButtons() {
    for (const d of CONTROL_DEFS) if (ctrlButtons[d.key]) ctrlButtons[d.key].value = String(ui[d.key]);
    const f = document.getElementById('letterFont'); if (f) f.value = lettering.font;
    const c = document.getElementById('letterCap'); if (c) c.value = String(lettering.capMm);
    updateCapLabel();
}

function randomizeAll() {
    for (const d of CONTROL_DEFS) if (!d.display && !d.setting) ui[d.key] = Math.floor(Math.random() * d.opts.length);
    syncControlButtons();
    regenerate(true);
}

function makeRow(label, control) {
    const row = document.createElement('div');
    row.className = 'ctrl';
    const lab = document.createElement('span');
    lab.className = 'ctrl-name';
    lab.textContent = label;
    row.append(lab, control);
    return row;
}

// "2.5 mm", or "4.0 → 2.2 mm" when the lines had to be made smaller to fit.
function updateCapLabel() {
    const el = document.getElementById('letterCapVal');
    if (!el) return;
    const eff = state.inside ? effectiveCapMm() : lettering.capMm;
    el.textContent = Math.abs(eff - lettering.capMm) < 0.05 ? `${lettering.capMm.toFixed(1)} mm` : `${lettering.capMm.toFixed(1)} → ${eff.toFixed(1)} mm`;
    el.title = Math.abs(eff - lettering.capMm) < 0.05 ? '' : 'Made smaller so the lines fit the closed face';
}

function sectionLabel(text) {
    const el = document.createElement('div');
    el.className = 'section-label';
    el.textContent = text;
    return el;
}

async function setLetterFont(name) {
    try { letterFont = await loadLetterFont(name); lettering.font = name; }
    catch (e) { console.warn('Font not loaded:', e.message); }
    syncControlButtons();
    renderAll();
}

function setupControls() {
    const panel = document.getElementById('controls');
    for (const d of CONTROL_DEFS) {
        if (d.key === 'fringe') panel.append(sectionLabel('Outside'));
        const sel = document.createElement('select');
        sel.className = 'ctrl-val ctrl-select';
        sel.setAttribute('aria-label', d.label);
        d.opts.forEach((o, i) => sel.add(new Option(o, String(i))));
        sel.value = String(ui[d.key]);
        sel.addEventListener('change', () => {
            ui[d.key] = +sel.value;
            if (d.display) renderAll(); else regenerate(false);
        });
        ctrlButtons[d.key] = sel;
        panel.append(makeRow(d.label, sel));
    }
    // lettering
    const font = document.createElement('select');
    font.id = 'letterFont';
    font.className = 'ctrl-val ctrl-select';
    font.setAttribute('aria-label', 'Lettering font');
    for (const f of LETTER_FONTS) font.add(new Option(f.label, f.id));
    font.addEventListener('change', () => setLetterFont(font.value));
    panel.append(makeRow('Font', font));
    const capWrap = document.createElement('span');
    capWrap.className = 'range-wrap';
    const cap = document.createElement('input');
    Object.assign(cap, { type: 'range', id: 'letterCap', min: '1.5', max: '6', step: '0.1' });
    cap.setAttribute('aria-label', 'Lettering cap height in mm');
    const capVal = document.createElement('span');
    capVal.id = 'letterCapVal';
    capVal.className = 'range-val';
    cap.addEventListener('input', () => { lettering.capMm = +cap.value; updateCapLabel(); renderAll(); });
    capWrap.append(cap, capVal);
    panel.append(makeRow('Cap height', capWrap));
    // registration
    panel.append(sectionLabel('Back of the sheet'));
    for (const axis of ['dx', 'dy']) {
        const inp = document.createElement('input');
        Object.assign(inp, { type: 'number', step: '0.1', min: '-5', max: '5', value: String(backOffset[axis]) });
        inp.className = 'num-input';
        inp.id = axis === 'dx' ? 'offsetX' : 'offsetY';
        inp.setAttribute('aria-label', `Back offset ${axis === 'dx' ? 'x' : 'y'} in mm`);
        inp.addEventListener('change', () => {
            backOffset[axis] = clampOffset(inp.value);
            inp.value = String(backOffset[axis]);
            try { localStorage.setItem(OFFSET_STORE, JSON.stringify(backOffset)); } catch (e) { /* private mode */ }
            renderAll();
        });
        panel.append(makeRow(`Offset ${axis === 'dx' ? 'x' : 'y'} (mm)`, inp));
    }
    const reg = document.createElement('button');
    reg.className = 'act';
    reg.id = 'btn-registration';
    reg.textContent = 'registration test (2 svg)';
    reg.addEventListener('click', exportRegistration);
    panel.append(reg);

    document.getElementById('btn-random').addEventListener('click', randomizeAll);
    document.getElementById('btn-refresh').addEventListener('click', () => regenerate(true));
    document.getElementById('btn-svg').addEventListener('click', exportSVG);
    document.getElementById('btn-png').addEventListener('click', () => exportPNG(1));
    document.getElementById('btn-png5').addEventListener('click', () => exportPNG(5));
    setupPresets();
    syncControlButtons();
}

// --- presets (seed, settings, paper, lettering) --------------------------------------------------

function readPresets() { try { return JSON.parse(localStorage.getItem(PRESETS_KEY) || '{}') || {}; } catch (e) { return {}; } }
function writePresets(p) { try { localStorage.setItem(PRESETS_KEY, JSON.stringify(p)); } catch (e) { alert('Could not save presets: ' + e.message); } }

function getPreset() {
    const settings = {};
    for (const d of CONTROL_DEFS) if (d.key !== 'paper' && d.key !== 'view') settings[d.key] = d.opts[ui[d.key]];
    return { seed: state.masterSeed, paper: PAPER_KEYS[ui.paper], settings, lettering: { ...lettering } };
}

async function applyPreset(p) {
    if (!p || typeof p !== 'object') return false;
    if (p.paper && SHEETS[p.paper]) ui.paper = PAPER_KEYS.indexOf(p.paper);
    for (const d of CONTROL_DEFS) {
        const i = d.opts.indexOf(p.settings && p.settings[d.key]);
        if (i >= 0) ui[d.key] = i;
    }
    if (p.lettering) {
        if (Number.isFinite(+p.lettering.capMm)) lettering.capMm = Math.min(6, Math.max(1.5, +p.lettering.capMm));
        if (p.lettering.font) { try { letterFont = await loadLetterFont(p.lettering.font); lettering.font = p.lettering.font; } catch (e) { /* keep */ } }
    }
    if (Number.isFinite(+p.seed)) state.masterSeed = +p.seed;
    syncControlButtons();
    regenerate(false);
    return true;
}

function updatePresetDropdown(selected) {
    const sel = document.getElementById('savedPresets');
    sel.innerHTML = '<option value="">load preset…</option>';
    for (const name of Object.keys(readPresets())) sel.add(new Option(name, name));
    sel.value = selected || '';
}

function presetName() {
    const d = new Date(), pad = n => String(n).padStart(2, '0');
    return `Ember Days · seed ${state.masterSeed} · ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function updateSeedDisplay() {
    const el = document.getElementById('seedDisplay');
    if (el) el.textContent = state.masterSeed;
}

function setupPresets() {
    const sel = document.getElementById('savedPresets');
    document.getElementById('btn-preset-save').addEventListener('click', () => {
        const name = prompt('Name for this preset:', presetName());
        if (!name) return;
        const all = readPresets();
        if (all[name] && !confirm(`Replace the preset "${name}"?`)) return;
        all[name] = getPreset();
        writePresets(all);
        updatePresetDropdown(name);
    });
    sel.addEventListener('change', () => { const p = readPresets()[sel.value]; if (p) applyPreset(p); });
    document.getElementById('btn-preset-delete').addEventListener('click', () => {
        const name = sel.value;
        if (!name) { alert('Select a preset to delete first.'); return; }
        if (!confirm(`Delete the preset "${name}"?`)) return;
        const all = readPresets();
        delete all[name];
        writePresets(all);
        updatePresetDropdown();
    });
    document.getElementById('btn-preset-export').addEventListener('click', () => {
        const all = readPresets();
        if (!Object.keys(all).length) { alert('No presets to export yet. Save one first.'); return; }
        downloadBlob(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' }), `Ember_Days_presets_${Date.now()}.json`);
    });
    const file = document.getElementById('presetFile');
    document.getElementById('btn-preset-import').addEventListener('click', () => file.click());
    file.addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
            try {
                const imported = JSON.parse(reader.result);
                if (!imported || typeof imported !== 'object' || Array.isArray(imported)) throw new Error('not a presets file');
                const all = readPresets();
                let count = 0;
                for (const name of Object.keys(imported)) {
                    const p = imported[name];
                    if (!p || typeof p !== 'object' || !('seed' in p)) continue;
                    let finalName = name;
                    while (all[finalName]) finalName += ' (imported)';
                    all[finalName] = p;
                    count++;
                }
                writePresets(all);
                updatePresetDropdown();
                alert(`Imported ${count} preset(s).`);
            } catch (err) {
                alert('Could not import: the file is not an Ember Days presets file.');
            }
        };
        reader.readAsText(f);
        e.target.value = '';
    });
    updatePresetDropdown();
}

// --- p5 -----------------------------------------------------------------------------------------

function setup() {
    applyPaper();
    const c = createCanvas(Math.round(L.W * PX_PER_MM), Math.round(L.H * PX_PER_MM));
    c.parent('canvas-container');
    pixelDensity(1);
    noLoop();
    setupControls();
    regenerate(true);
    setLetterFont(lettering.font);
}

function draw() {}

function mousePressed() {
    if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) regenerate(true);
}
