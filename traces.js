// Ember Days — the outside: only what escapes the hidden drawing. Everything here is computed
// from the inside (front) and returned in back-of-sheet coordinates, offset applied.

(function (root) {
    const S = (typeof module !== 'undefined' && module.exports) ? require('./sheet.js') : root;
    const THREAD_MM = 6;     // the thread carries on this far round the fold
    const TICK_MM = 2.5;     // fringe tick length
    const GUIDE_MM = 3;      // crease guide length
    const GUIDE_FROM_EDGE = 1.5;
    const EPS = 1e-6;

    // Every place the front thread crosses a crease, in the order met along the thread.
    function threadCrossings(thread, L) {
        const out = [];
        for (let i = 0; i < (thread ? thread.length - 1 : 0); i++) {
            const a = thread[i], b = thread[i + 1];
            for (const name of ['c1', 'c2']) {
                const c = L[name];
                if ((a.x - c) * (b.x - c) < 0 || (a.x === c && b.x !== c)) {
                    const t = (c - a.x) / (b.x - a.x);
                    out.push({ crease: name, y: a.y + (b.y - a.y) * t });
                }
            }
        }
        return out;
    }

    // Per crossing, a short red line on the back of the wing, starting at the crease.
    function threadTraces(crossings, L, off) {
        return crossings.map(({ crease, y }) => {
            const c = L[crease], dir = crease === 'c1' ? -1 : 1;   // into the wing
            return [S.toBack({ x: c, y }, L.H, off), S.toBack({ x: c + dir * THREAD_MM, y }, L.H, off)];
        });
    }

    // The front inward normal of the border a point lies on (null if it is on none).
    function inwardNormal(p, box) {
        if (Math.abs(p.x - box.x0) < EPS) return { x: 1, y: 0 };
        if (Math.abs(p.x - box.x1) < EPS) return { x: -1, y: 0 };
        if (Math.abs(p.y - box.y0) < EPS) return { x: 0, y: 1 };
        if (Math.abs(p.y - box.y1) < EPS) return { x: 0, y: -1 };
        return null;
    }

    // A tick behind every wing stroke end that the panel border cut. mode 0 Off, 1 every third, 2 all.
    function fringeTicks(pieces, L, mode, off) {
        if (!mode) return [];
        const ends = [];
        for (const pc of pieces) {
            if (pc.wing !== 'left' && pc.wing !== 'right') continue;
            const box = L.boxes[pc.wing];
            if (pc.startOnBorder) ends.push({ p: pc.pts[0], box });
            if (pc.endOnBorder) ends.push({ p: pc.pts[pc.pts.length - 1], box });
        }
        const out = [];
        ends.forEach(({ p, box }, i) => {
            if (mode === 1 && i % 3) return;
            const n = inwardNormal(p, box);
            if (!n) return;
            const a = S.toBack(p, L.H, off);
            out.push([a, { x: a.x + n.x * TICK_MM, y: a.y - n.y * TICK_MM }]);   // y flips on the back
        });
        return out;
    }

    // Where to score: short marks at both creases, near the top and bottom edges of the back.
    function creaseGuides(L, off) {
        const o = off || { dx: 0, dy: 0 }, out = [];
        for (const c of [L.c1, L.c2]) {
            out.push([{ x: c + o.dx, y: GUIDE_FROM_EDGE + o.dy }, { x: c + o.dx, y: GUIDE_FROM_EDGE + GUIDE_MM + o.dy }]);
            out.push([{ x: c + o.dx, y: L.H - GUIDE_FROM_EDGE - GUIDE_MM + o.dy }, { x: c + o.dx, y: L.H - GUIDE_FROM_EDGE + o.dy }]);
        }
        return out;
    }

    const api = { threadCrossings, threadTraces, fringeTicks, creaseGuides };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : this);
