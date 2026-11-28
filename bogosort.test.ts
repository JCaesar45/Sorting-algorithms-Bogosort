import { test } from "node:test";
import assert from "node:assert/strict";
import { bogosort, isSorted, mulberry32 } from "./bogosort";

test("sorts the freeCodeCamp samples", () => {
  const cases: Array<[number[], number[]]> = [
    [[25, 32, 12, 7, 20], [7, 12, 20, 25, 32]],
    [[38, 45, 35, 8, 13], [8, 13, 35, 38, 45]],
    [[12, 33, 26, 18, 1, 16, 38], [1, 12, 16, 18, 26, 33, 38]]
  ];
  for (const [input, expected] of cases) {
    const result = bogosort(input, 42, 5_000_000);
    assert.equal(result.exhausted, false);
    assert.deepEqual(result.sorted, expected);
  }
});

test("already sorted input needs zero shuffles", () => {
  assert.equal(bogosort([1, 2, 3], 1).shuffles, 0);
});

test("does not mutate the input", () => {
  const input = [3, 1, 2];
  bogosort(input, 7);
  assert.deepEqual(input, [3, 1, 2]);
});

test("same seed gives same shuffle count", () => {
  const a = bogosort([5, 4, 3, 2, 1], 99);
  const b = bogosort([5, 4, 3, 2, 1], 99);
  assert.equal(a.shuffles, b.shuffles);
});

test("respects the shuffle budget", () => {
  const result = bogosort([9, 8, 7, 6, 5, 4, 3, 2, 1], 3, 5);
  assert.equal(result.exhausted, !isSorted(result.sorted));
  assert.ok(result.shuffles <= 5);
});

test("rng stays within [0, 1)", () => {
  const rng = mulberry32(123);
  for (let i = 0; i < 1000; i++) {
    const v = rng();
    assert.ok(v >= 0 && v < 1);
  }
});
