import assert from "node:assert/strict";
import { test } from "node:test";
import { photoRows } from "./photo-rows.js";

test("a pair takes the row in proportion to its shapes, so both photos are the same height", () => {
	const [a, b] = photoRows([
		{ width: 1500, height: 1000 },
		{ width: 1000, height: 1500 },
	]);
	assert.ok(a.share + b.share <= 1);
	assert.ok(1 - (a.share + b.share) < 1e-4);
	// Heights at a 1000px row: share × 1000 / shape.
	assert.ok(Math.abs((a.share * 1000) / 1.5 - (b.share * 1000) / (2 / 3)) < 0.01);
});

test("photos pair in order, and a leftover landscape photo has the row to itself", () => {
	const rows = photoRows([{ width: 3, height: 2 }, { width: 3, height: 2 }, { width: 4, height: 3 }]);
	assert.deepEqual(rows.map((row) => row.alone), [false, false, true]);
	assert.equal(rows[0].share, 0.5);
	assert.equal(rows[2].share, 1);
});

test("a leftover portrait photo takes half the row", () => {
	assert.equal(photoRows([{ width: 2, height: 3 }])[0].share, 0.5);
});

test("a photo with no size counts as 3:2", () => {
	assert.equal(photoRows([{}, { width: 3, height: 2 }])[0].share, 0.5);
});
