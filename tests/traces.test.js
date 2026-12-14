const test = require('node:test');
const assert = require('node:assert');
const S = require('../sheet.js');
const T = require('../traces.js');

const L = S.layout('11x17');
const NO = { dx: 0, dy: 0 };
const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

test('threadCrossings finds only the creases the thread crosses', () => {
    const c = T.threadCrossings([{ x: 50, y: 100 }, { x: 200, y: 120 }], L);
    assert.strictEqual(c.length, 1);
    assert.strictEqual(c[0].crease, 'c1');
    assert.ok(close(c[0].y, 100 + 20 * (107.95 - 50) / 150));
    assert.deepStrictEqual(T.threadCrossings([], L), []);
    assert.deepStrictEqual(T.threadCrossings([{ x: 5, y: 5 }], L), []);
    const both = T.threadCrossings([{ x: 50, y: 100 }, { x: 400, y: 100 }], L);
    assert.deepStrictEqual(both.map(x => x.crease), ['c1', 'c2']);
});

test('threadTraces run 6 mm from the crease into the wing, on the back', () => {
    const [tr] = T.threadTraces([{ crease: 'c1', y: 100 }], L, NO);
    assert.ok(close(tr[0].x, 107.95) && close(tr[1].x, 101.95));
    assert.ok(close(tr[0].y, 279.4 - 100) && close(tr[1].y, 279.4 - 100));
    const [tr2] = T.threadTraces([{ crease: 'c2', y: 50 }], L, { dx: 1, dy: 2 });
    assert.ok(close(tr2[0].x, 324.85) && close(tr2[1].x, 330.85) && close(tr2[0].y, 279.4 - 50 + 2));
});

test('fringeTicks: one tick behind each border end, pointing into the panel', () => {
    const piece = { pts: [{ x: 50, y: 60 }, { x: 50, y: 15 }], startOnBorder: false, endOnBorder: true, wing: 'left' };
    const [tick] = T.fringeTicks([piece], L, 2, NO);
    assert.ok(close(tick[0].x, 50) && close(tick[0].y, 279.4 - 15));
    assert.ok(close(tick[1].x, 50) && close(tick[1].y, 279.4 - 17.5));
    const side = { pts: [{ x: 60, y: 60 }, { x: 15, y: 60 }], startOnBorder: false, endOnBorder: true, wing: 'left' };
    const [t2] = T.fringeTicks([side], L, 2, NO);
    assert.ok(close(t2[1].x, 17.5) && close(t2[1].y, 279.4 - 60));
});

test('fringeTicks modes: Off none, Sparse every third, Full all; centre pieces ignored', () => {
    const pieces = [];
    for (let i = 0; i < 7; i++) pieces.push({ pts: [{ x: 30 + i, y: 60 }, { x: 30 + i, y: 15 }], startOnBorder: false, endOnBorder: true, wing: 'left' });
    pieces.push({ pts: [{ x: 200, y: 60 }, { x: 200, y: 15 }], startOnBorder: false, endOnBorder: true, wing: 'centre' });
    assert.strictEqual(T.fringeTicks(pieces, L, 0, NO).length, 0);
    assert.strictEqual(T.fringeTicks(pieces, L, 2, NO).length, 7);
    const sparse = T.fringeTicks(pieces, L, 1, NO);
    assert.deepStrictEqual(sparse.map(t => t[0].x), [30, 33, 36]);
});

test('creaseGuides: 3 mm marks at both creases, 1.5 mm from top and bottom', () => {
    const g = T.creaseGuides(L, NO);
    assert.strictEqual(g.length, 4);
    assert.deepStrictEqual([...new Set(g.map(s => +s[0].x.toFixed(2)))], [107.95, 323.85]);
    for (const s of g) assert.ok(close(Math.abs(s[1].y - s[0].y), 3));
    assert.ok(g.some(s => close(Math.min(s[0].y, s[1].y), 1.5)));
    assert.ok(g.some(s => close(Math.max(s[0].y, s[1].y), 279.4 - 1.5)));
});
