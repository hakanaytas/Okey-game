// Run with node tests.cjs from the project root. No network or dependencies.
const assert = require("node:assert/strict");
const html = require("node:fs").readFileSync("index.html", "utf8");
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  (m) => m[1],
);
const E = Function(
  "module",
  scripts.find((x) => x.includes("root.Okey")) + ";return module.exports.Okey",
)({ exports: {} });
const strategy = scripts.find((x) => x.includes("function plan("));
let state;
const { plan, considerLeft } = Function(
  "E",
  "visibleTiles",
  strategy.slice(
    strategy.indexOf("function plan("),
    strategy.indexOf("function bot("),
  ) + ";return {plan,considerLeft}",
)(E, () => state.discards.flat());
const o = { c: 3, n: 9 };
const run = (c, ...ns) => ns.map((n) => ({ c, n }));
const rest = [...run(1, 1, 2, 3, 4), ...run(2, 6, 7, 8, 9), ...run(3, 2, 3, 4)];
const check = (group) => E.analyze(group.concat(rest), o).check();
assert(check(run(0, 12, 13, 1)));
assert(!check(run(0, 13, 1, 2)));
assert(check([...run(0, 1, 3), o]));
assert(!check([...run(0, 1, 3), { fake: true }]));
assert(check([...run(3, 8, 10), { fake: true }]));
assert(!check([...run(0, 6, 6), ...run(2, 6)]));
const pairs = E.deck().slice(0, 14);
assert.equal(E.analyze(pairs, o).check().type, "pairs");
const finish = E.create();
finish.hands[0] = pairs.concat({ id: 68, ...o });
finish.o = o;
E.discard(finish, 0, 68);
assert.equal(finish.result.penalty, 8);
assert.deepEqual(finish.scores, [20, 12, 12, 12]);
let seed = 19;
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return seed / 4294967296;
}
let wins = 0;
for (let round = 1; round <= 40; round++) {
  state = E.create(round, undefined, random);
  const s = state;
  assert.equal(s.stock.length, 48);
  assert.throws(() => E.draw(s, s.turn, "stock"));
  for (let turn = 0; !s.ended; turn++) {
    assert(turn < 250);
    E.invariant(s);
    const p = s.turn,
      h = s.hands[p];
    if (s.phase === "draw") {
      const option = considerLeft(h, s.discards[(p + 3) % 4].at(-1), s.o);
      if (!s.stock.length && !option?.points) {
        E.endDraw(s);
        break;
      }
      E.draw(s, p, option ? "left" : "stock");
      E.invariant(s);
    }
    const choice = plan(h, s.o, s.fromLeft);
    assert.notEqual(choice.tile.id, s.fromLeft);
    E.discard(s, p, choice.tile.id);
    assert.equal(s.ended, !!choice.points);
  }
  E.invariant(s);
  if (s.result.winner !== null) wins++;
}
console.log("OK", wins, "wins,", 40 - wins, "draws");
