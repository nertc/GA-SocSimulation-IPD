# Experiment and methodology

How does selection on repeated-game payoffs change the strategies present in a population? A strategy stays fixed throughout a tournament. Learning takes place across generations as players with higher scaled scores have a greater chance of passing decisions to offspring. Generation 0 evaluates the random founders. Each subsequent generation evaluates a complete replacement population. [Generation loop](../ipd/play-game.ts)

## Strategy and scoring

Players choose simultaneously. Each cell gives **(row player's points, column player's points)** for one round.

| Row player's move | Column cooperates | Column defects |
| --- | --- | --- |
| Cooperate | (3, 3) | (0, 5) |
| Defect | (5, 0) | (1, 1) |

History starts empty for each matchup. From each player's perspective, one round contributes two bits in the order *own move, opponent move*. Cooperation is 1 and defection is 0. Mutual cooperation gives `11`, mutual defection `00`, and a cooperator facing a defector sees `10` while the defector sees `01`. Both players choose before either history changes. [Match implementation](../ipd/play-two-player-ipd.ts)

A genome assigns one Boolean decision to every possible history of zero, one, two or three rounds. Those groups have 1, 4, 16 and 64 entries. Each group uses ascending numeric history order. The key is `64 × remembered rounds + history value`, keeping the most recent six bits and padding shorter histories on the left with zeros. For example, empty history, one `00`, and two successive `00` rounds have keys 0, 64 and 128. The three-round sequence `11 10 00` gives key 248. The round count distinguishes an opening move from genuine past defections. [Encoding and keys](../ipd/constants.ts) · [Strategy table](../ipd/moves-table.ts)

Each player's fitness is the sum of its points over all opponents, including one copy of itself. Histories reset between opponents and scores reset between tournaments. With four players and five rounds, each player's score covers 20 rounds. Distinct pairs play once and both receive their payoffs. Self-play credits one seat. [Tournament](../ipd/play-tournament.ts)

## From fitness to offspring

The thesis uses David E. Goldberg's linear fitness scaling (*Genetic Algorithms in Search, Optimization, and Machine Learning*, 1989, pp. 76–79). Let `m`, `μ` and `M` be the minimum, mean and maximum raw scores. With scaling factor `c = 2`, the transformation preserves the mean. When feasible it sets the maximum weight to twice the mean. This controls expected selection frequency without imposing a cap on the number of children.

- For equal scores, keep the common score as every player's weight.
- If `m > (cμ − M)/(c − 1)`, use `w(f) = μ + (c − 1)μ(f − μ)/(M − μ)`. Clamp floating-point undershoot at zero.
- Otherwise, use `w(f) = μ(f − m)/(μ − m)`, which assigns zero to the minimum.

For each parent, the probability of choosing player *i* is its weight divided by the sum of all weights. A single uniform draw in `[0, sum)` selects the first cumulative weight strictly above it. Both draws use the whole population independently. An all-zero population uses a uniform draw by index. A singleton supplies both parents. Selecting from an empty pool raises an error, and breeding an empty pool returns no children. [Scaling and selection](../ipd/genetics.ts)

Each child starts with an independent copy of one parent's genome and a score of zero. With probability 0.8, the children swap all decisions from a uniformly chosen zero-based cut in 0–84 through entry 84. A cut at 8 keeps the first eight entries. Each child's 85 decisions then flip independently with probability 0.005. For an odd population, the final pair undergoes the same operations and only its first child enters the population. [Breeding](../ipd/genetics.ts)

## Thesis and current implementation

Page references follow the thesis contents. The defense slides cross-check the encoding (5), selection formula (6), eight-entry crossover example (7) and historical constants (8). The thesis cites Robert Axelrod and William D. Hamilton's *The Evolution of Cooperation* (1981) in its discussion of strategy history. Its own implementation specifies separate opening decisions.

The comparison uses the source at the starting commit. Controlled draws on that version exposed the copy and mutation behavior. Fixed genomes exposed the tied weights, zero bucket and opponent score changes. Inspection of the selection loop established when it could revisit zero-weight candidates indefinitely. The linked tests specify the expected outcomes after correction.

| Thesis section | Behavior verified at `4cc29a5` | Current behavior and effect on results |
| --- | --- | --- |
| Strategy encoding, p. 16 and slide 5 | The sparse reduction returned 0. Initialization wrote the opening twice (86 draws). A prisoner clone consumed 172 draws. | One ordered set of 85 keys serves initialization and breeding. Copies use no draws. This changes the random sequence. [Keys](../ipd/constants.ts) · [Copy test](../test/simulation.test.js) |
| Offspring generation, p. 22 and slide 7 | Skipping crossover returned random genomes. The zero cut range, omitted three-round loop and history-count argument in place of round length misdirected inheritance and mutation. Forcing every mutation added 20 unusable keys and left key 255 unchanged. | Copy first, optionally swap one suffix, then mutate across all 85 loci. This changes offspring and later fitness. The cut range follows the original floor-of-draw convention. [Genetics](../ipd/genetics.ts) · [Inheritance and mutation tests](../test/simulation.test.js) |
| Scaling, p. 18 | A tied population produced `NaN` weights through division by zero. | Ties retain equal finite weights. The two Goldberg branches still apply to unequal scores. [Scaling](../ipd/genetics.ts) · [Scaling tests](../test/simulation.test.js) |
| Selection, p. 20 and slide 6 | The walk included the previous selection's weight in its target but skipped that candidate during traversal. State persisted between pairs and could prevent termination when the skipped candidate held all positive weight. | The thesis specifies a full-pool probability and describes a random starting point. It gives no distinct-parent rule. The bounded scan starts at index zero and samples with replacement. This changes pair frequencies and draw consumption. [Selector](../ipd/genetics.ts) · [Boundary tests](../test/simulation.test.js) |
| Prisoner's dilemma, p. 5 and system structure, p. 13 | Matches credited the original opponent as a side effect. A lone always-defector gained 100 points on the input object during its evaluation. | Independent evaluated players retain the historical matrix and per-strategy totals for a fixed set of genomes. Inputs keep their original scores. [Tournament](../ipd/play-tournament.ts) · [Payoff and self-play tests](../test/simulation.test.js) |
| System structure, p. 13 and slide 8 | Strict threshold comparisons left an all-defect genome in an undefined bucket. Unusable keys could also enter the cooperation denominator. | Count only the 85 valid decisions and include each lower boundary. This changes reporting. Tournament fitness uses match payoffs. [Buckets](../ipd/prisoner.ts) · [Reporting tests](../test/simulation.test.js) |

## Reading a run

The console groups players by the fraction of their 85 decisions that prescribe cooperation. The inclusive lower bounds are 0, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60 and 0.65. Each bucket ends just below the next bound, and the last includes 1. Only occupied buckets appear. Measuring experienced cooperation would require counting actual cooperative moves and dividing by all moves played.

After `npm run build`, this example uses the corrected CLI.

```sh
node dist/ipd/bundle.js --seed 0 --population 4 --generations 2 --rounds 5
```

| Evaluated generation | Players in [0.40, 0.45) | Players in [0.50, 0.55) |
| --- | ---: | ---: |
| 0 | 1 | 3 |
| 1 | 1 | 3 |
| 2 | 3 | 1 |

Every founder entry starts with a 50% chance of cooperation. One 32-bit generator supplies initialization, parent draws, crossover and mutation in that order during their respective stages. Each draw updates the state to `(1664525 × state + 1013904223) mod 2³²` and returns `state / 2³²`. Omitting the seed generates and prints a fresh one. [Random source](../ipd/random.ts) · [CLI replay test](../test/cli.test.js)

This example traces one population in a fixed payoff environment. Opponent composition, chance inheritance and finite population size all influence the outcome. Players have three rounds of memory, meet everyone, and have no communication or institutions. The model has no human observations against which to validate a claim about real societies. The thesis's unseeded 2023 observations remain historical. [Run and verification commands](../README.md)
