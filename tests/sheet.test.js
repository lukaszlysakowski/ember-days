const test = require('node:test');
const assert = require('node:assert');
const S = require('../sheet.js');

const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('11x17 layout: creases, insets of 10 mm at creases and 15 mm at edges', () => {
    const L = S.layout('11x17');
    assert.ok(close(L.W, 431.8) && close(L.H, 279.4));
    assert.ok(close(L.c1, 107.95) && close(L.c2, 323.85));
    const { left, centre, right } = L.boxes;
    assert.deepStrictEqual([left.x0, left.x1].map(v => +v.toFixed(2)), [15, 97.95]);
    assert.deepStrictEqual([centre.x0, centre.x1].map(v => +v.toFixed(2)), [117.95, 313.85]);
    assert.deepStrictEqual([right.x0, right.x1].map(v => +v.toFixed(2)), [333.85, 416.8]);
    for (const b of [left, centre, right]) assert.ok(close(b.y0, 15) && close(b.y1, 264.4));
});

test('A3 layout fits inside the sheet with the same insets', () => {
    const L = S.layout('a3');
    assert.ok(close(L.W, 420) && close(L.H, 297) && close(L.c1, 105) && close(L.c2, 315));
    assert.ok(close(L.boxes.left.x0, 15) && close(L.boxes.right.x1, 405) && close(L.boxes.centre.y1, 282));
});

test('clipPolyline: crossing, inside and outside lines', () => {
    const box = S.layout('11x17').boxes.left;
    const cross = S.clipPolyline([{ x: 0, y: 50 }, { x: 200, y: 50 }], box);
    assert.strictEqual(cross.length, 1);
    assert.ok(close(cross[0].pts[0].x, 15) && close(cross[0].pts.at(-1).x, 97.95));
    assert.ok(cross[0].startOnBorder && cross[0].endOnBorder);
    const inside = S.clipPolyline([{ x: 20, y: 50 }, { x: 40, y: 60 }, { x: 50, y: 70 }], box);
    assert.strictEqual(inside.length, 1);
    assert.strictEqual(inside[0].pts.length, 3);
    assert.ok(!inside[0].startOnBorder && !inside[0].endOnBorder);
    assert.strictEqual(S.clipPolyline([{ x: 200, y: 50 }, { x: 300, y: 60 }], box).length, 0);
});

test('clipPolyline splits a line that leaves and re-enters', () => {
    const box = { x0: 0, y0: 0, x1: 10, y1: 10 };
    const pieces = S.clipPolyline([{ x: 5, y: 5 }, { x: 15, y: 5 }, { x: 15, y: 8 }, { x: 5, y: 8 }], box);
    assert.strictEqual(pieces.length, 2);
    assert.ok(!pieces[0].startOnBorder && pieces[0].endOnBorder);
    assert.ok(pieces[1].startOnBorder && !pieces[1].endOnBorder);
});

test('reflectX, toBack and the closed transforms', () => {
    assert.deepStrictEqual(S.reflectX({ x: 120, y: 7 }, 107.95), { x: 2 * 107.95 - 120, y: 7 });
    const b = S.toBack({ x: 10, y: 20 }, 279.4, { dx: 1, dy: -1 });
    assert.ok(close(b.x, 11) && close(b.y, 258.4));
    const p = { x: 40, y: 30 };
    const r = S.backFromClosed(S.closedFromBack(p, 107.95, 279.4), 107.95, 279.4);
    assert.ok(close(r.x, p.x) && close(r.y, p.y));
});

test('clampOffset: bad input is 0, large input is clamped to ±5', () => {
    assert.strictEqual(S.clampOffset('x'), 0);
    assert.strictEqual(S.clampOffset(''), 0);
    assert.strictEqual(S.clampOffset(40), 5);
    assert.strictEqual(S.clampOffset(-7), -5);
    assert.strictEqual(S.clampOffset('1.5'), 1.5);
});
