const test = require("node:test");
const assert = require("node:assert/strict");

const { HISTORY_KEYS, HISTORY_CHOICES_COUNT, NICE_STEPS } = require("../dist/test-lib/constants");
const { MovesTable } = require("../dist/test-lib/moves-table");
const { Prisoner, cooperationBucket } = require("../dist/test-lib/prisoner");
const { Genetics } = require("../dist/test-lib/genetics");
const { playTwoPlayerIPD } = require("../dist/test-lib/play-two-player-ipd");
const { playTournament } = require("../dist/test-lib/play-tournament");

function player(cooperates, score = 0) {
  const result = new Prisoner(undefined, new MovesTable(() => cooperates ? 0.9 : 0.1));
  result.score = score;
  return result;
}

function genome(player) {
  return HISTORY_KEYS.map(key => player.moves.getMove(key));
}

function sequence(...values) {
  let i = 0;
  return () => {
    assert.ok(i < values.length, "unexpected random draw");
    return values[i++];
  };
}

test("85 ordered, unique decision keys cover all lookup histories", () => {
  const expected = [];
  for (let rounds = 0; rounds <= 3; ++rounds) {
    for (let value = 0; value < 4 ** rounds; ++value) {
      const key = rounds * 64 + value;
      expected.push(key);
      assert.equal(MovesTable.hashMove(value.toString(2), rounds), key);
    }
  }
  assert.equal(HISTORY_CHOICES_COUNT, 85);
  assert.equal(new Set(HISTORY_KEYS).size, 85);
  assert.deepEqual(HISTORY_KEYS, expected);
  assert.equal(MovesTable.hashMove("", 0), 0);
  assert.equal(MovesTable.hashMove("00", 1), 64);
  assert.equal(MovesTable.hashMove("0000", 2), 128);
  assert.equal(MovesTable.hashMove("111000", 3), 248);
  assert.equal(MovesTable.hashMove("01111000", 4), 248);
});

test("a copy preserves every entry and score independently, after exactly 85 initialization draws", () => {
  const draws = Array.from({ length: 85 }, (_, i) => i % 3 === 0 ? 0.9 : 0.1);
  const original = new Prisoner("test", new MovesTable(sequence(...draws)));
  original.score = 9;
  const copy = original.clone();
  assert.deepEqual(genome(copy), draws.map(value => value > 0.5));
  assert.equal(copy.score, 9);
  for (const key of HISTORY_KEYS) copy.moves.setMove(key, !copy.moves.getMove(key));
  copy.score = 0;
  assert.deepEqual(genome(original), draws.map(value => value > 0.5));
  assert.equal(original.score, 9);
});

test("both seats receive the correct payoff for every outcome", () => {
  for (const [a, b, payoffs] of [
    [true, true, [3, 3]], [false, false, [1, 1]],
    [true, false, [0, 5]], [false, true, [5, 0]],
  ]) {
    assert.deepEqual(playTwoPlayerIPD(player(a), player(b), 1).map(p => p.score), payoffs);
  }
});

test("each seat sees its own move first in the next round", () => {
  const a = player(false);
  const b = player(false);
  a.moves.setMove(0, true);
  a.moves.setMove(66, true); // Self C, opponent D.
  b.moves.setMove(65, true); // Self D, opponent C.
  assert.deepEqual(playTwoPlayerIPD(a, b, 2).map(p => p.score), [3, 8]);
});

test("tournaments reset scores, count each self opponent once and leave inputs intact", async () => {
  const players = [player(true, 22), player(false, 11)];
  const original = players.map(genome);
  for (let run = 0; run < 2; ++run) {
    const result = await playTournament(players, 3);
    assert.deepEqual(result.map(p => p.score), [9, 18]);
    result[0].moves.setMove(0, false);
    assert.deepEqual(players.map(p => p.score), [22, 11]);
    assert.deepEqual(players.map(genome), original);
  }
  assert.deepEqual((await playTournament([player(true)], 2)).map(p => p.score), [6]);
});

test("linear scaling preserves ties, mean and both nondegenerate branches", () => {
  const scale = scores => Genetics.scale(scores.map(score => player(false, score)));
  assert.deepEqual(scale([]), []);
  assert.deepEqual(scale([0, 0]), [0, 0]);
  assert.deepEqual(scale([5, 5]), [5, 5]);
  assert.deepEqual(scale([3, 3, 12]), [3, 3, 12]);
  assert.deepEqual(scale([4, 4, 7]), [2.5, 2.5, 10]);
  assert.deepEqual(scale([0, 6, 6]), [0, 6, 6]);
  assert.deepEqual(scale([1, 7, 7]), [0, 7.5, 7.5]);
});

test("roulette uses half-open intervals and independent draws with replacement", () => {
  const pool = [0, 3, 9].map(score => player(false, score)); // scaled weights 0.8, 3.2, 8
  // This population instead gives exact binary boundaries at 0, 1/2 and 1.
  const tied = [0, 6, 6, 0].map(score => player(false, score));
  for (const [roll, index] of [[0, 1], [0.499, 1], [0.5, 2], [0.999, 2]]) {
    assert.equal(Genetics.selection(tied, sequence(roll)), tied[index]);
  }
  for (const [roll, index] of [[0.05, 0], [0.1, 1], [0.34, 2]]) {
    assert.equal(Genetics.selection(pool, sequence(roll)), pool[index]);
  }
  const only = [player(false, 0), player(false, 1)];
  assert.equal(Genetics.selection(only, sequence(0)), only[1]);
  assert.equal(Genetics.selection(only, sequence(0)), only[1]);
});

test("zero total weight is uniform, and tiny populations terminate", () => {
  const zeros = [player(false), player(true), player(false)];
  for (const [roll, i] of [[0, 0], [1 / 3, 1], [2 / 3, 2], [0.99, 2]]) {
    assert.equal(Genetics.selection(zeros, sequence(roll)), zeros[i]);
  }
  assert.throws(() => Genetics.selection([]), RangeError);
  assert.deepEqual(Genetics.breed([]), []);
  for (const score of [0, 9]) {
    const one = [player(true, score)];
    assert.equal(Genetics.selection(one, sequence(0.999)), one[0]);
    assert.equal(Genetics.breed(one, () => 0.99).length, 1);
  }
});

test("skipped crossover copies each parent and a known cut swaps exactly the suffix", () => {
  const a = player(true, 12);
  const b = player(false, 17);
  for (const [random, prefix] of [[sequence(0.8), 85], [sequence(0, 8.5 / 85), 8],
                                  [sequence(0, 0), 0], [sequence(0, 0.999), 84]]) {
    const [first, second] = Genetics.crossover(a, b, random);
    assert.deepEqual(genome(first), HISTORY_KEYS.map((_, i) => i < prefix));
    assert.deepEqual(genome(second), HISTORY_KEYS.map((_, i) => i >= prefix));
    assert.deepEqual([first.score, second.score], [0, 0]);
    first.moves.setMove(0, false);
    second.moves.setMove(0, true);
  }
  assert.ok(genome(a).every(Boolean));
  assert.ok(genome(b).every(move => !move));
});

test("mutation visits each locus once, including the last full-history entry", () => {
  const p = player(false);
  const expected = HISTORY_KEYS.map((_, i) => [0, 8, 84].includes(i));
  Genetics.mutate(p, sequence(...expected.map(flip => flip ? 0 : 0.005)));
  assert.deepEqual(genome(p), expected);
  assert.equal(p.getCoopLevel(), 3 / 85);
});

test("odd-sized breeding keeps population size, resets children and preserves parents", () => {
  const parents = [player(true, 3), player(false, 6), player(true, 0)];
  const original = parents.map(genome);
  const children = Genetics.breed(parents, () => 0); // First eligible parent twice, flip every locus.
  assert.equal(children.length, parents.length);
  for (const child of children) {
    assert.equal(child.score, 0);
    assert.ok(genome(child).every(move => !move));
  }
  assert.deepEqual(parents.map(genome), original);
  assert.deepEqual(parents.map(p => p.score), [3, 6, 0]);
});

test("cooperation buckets include zero, exact lower edges and one", () => {
  assert.equal(player(false).getCoopStep(), 0);
  assert.equal(player(true).getCoopStep(), 0.65);
  for (let i = 0; i < NICE_STEPS.length - 1; ++i) {
    const edge = NICE_STEPS[i];
    assert.equal(cooperationBucket(edge), edge);
    assert.equal(cooperationBucket(edge - 0.00001), NICE_STEPS[i + 1]);
  }
});
