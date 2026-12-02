const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const path = require("node:path");
const { parseOptions } = require("../dist/test-lib/options");
const { seededRandom } = require("../dist/test-lib/random");

const entry = path.resolve(__dirname, "../dist/test-lib/main.js");
function run(rounds) {
  return execFileSync(process.execPath, [
    entry, "--seed", "0", "--population", "4", "--generations", "2", "--rounds", String(rounds),
  ], { encoding: "utf8", timeout: 5000 });
}

test("seed zero advances through the specified unsigned 32-bit sequence", () => {
  const random = seededRandom(0);
  assert.deepEqual([random(), random(), random()].map(x => x * 2 ** 32),
    [1013904223, 1196435762, 3519870697]);
});

test("historical run sizes remain available and generation zero can run alone", () => {
  const { seed, ...defaults } = parseOptions([]);
  assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
  assert.deepEqual(defaults, { population: 25, generations: 1000, rounds: 100 });
  const output = execFileSync(process.execPath, [
    entry, "--seed", "4294967295", "--population", "1", "--generations", "0", "--rounds", "1",
  ], { encoding: "utf8", timeout: 5000 }).trim().split(/\r?\n/);
  assert.equal(output.length, 2);
  assert.equal(JSON.parse(output[0]).seed, 4294967295);
  assert.equal(JSON.parse(output[1]).generation, 0);
});

test("CLI rejects missing, duplicate, unknown and out-of-range settings", () => {
  for (const args of [
    ["--seed"], ["--seed", "-1"], ["--seed", "4294967296"], ["--seed", "2.5"],
    ["--seed", "NaN"], ["--seed", "1", "--seed", "2"], ["--other", "4"],
    ["--population", "0"], ["--population", "10001"], ["--rounds", "0"],
    ["--rounds", "1000001"], ["--generations", "-1"], ["--generations", "1000001"],
  ]) {
    assert.throws(() => parseOptions(args));
  }
  const invalid = spawnSync(process.execPath, [entry, "--rounds", "0"], { encoding: "utf8" });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /--rounds expects an integer/);
  assert.equal(invalid.stdout, "");
});

test("two independent processes emit the same complete seeded experiment", () => {
  const first = run(5);
  assert.equal(run(5), first);
  const records = first.trim().split(/\r?\n/).map(line => JSON.parse(line));
  assert.deepEqual(records, [
    { seed: 0, population: 4, generations: 2, rounds: 5 },
    { generation: 0, buckets: { "0.4": 1, "0.5": 3 } },
    { generation: 1, buckets: { "0.5": 3, "0.4": 1 } },
    { generation: 2, buckets: { "0.5": 1, "0.4": 3 } },
  ]);
  const shorter = run(1).trim().split(/\r?\n/).pop();
  assert.deepEqual(JSON.parse(shorter).buckets, { "0.5": 2, "0.45": 1, "0.4": 1 });
});
