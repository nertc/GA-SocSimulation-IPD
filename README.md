# How does cooperation evolve in the iterated prisoner's dilemma?

This TypeScript console program implements David Tsiklauri's 2023 bachelor's thesis, “გენური ალგორითმები და სოციუმის სიმულაცია,” at Caucasus University. Each player carries an 85-entry strategy that chooses cooperation or defection from up to three previous rounds. Every player faces every strategy in its generation, including its own. Tournament scores influence which strategies pass their decisions to the next generation.

## Run a small experiment

Use Node.js **24 LTS** and its bundled npm. The commands below were tested with Node 24.22.3 and npm 11.19.1. Run them from the repository root. [Node.js release schedule](https://nodejs.org/en/about/previous-releases)

```sh
npm ci
npm start -- --seed 0 --population 4 --generations 2 --rounds 5
```

After the build log, the program prints one JSON object per line.

```jsonl
{"seed":0,"population":4,"generations":2,"rounds":5}
{"generation":0,"buckets":{"0.4":1,"0.5":3}}
{"generation":1,"buckets":{"0.5":3,"0.4":1}}
{"generation":2,"buckets":{"0.5":1,"0.4":3}}
```

The first line records the effective settings. Generation 0 is the evaluated starting population. In generation 2, three strategies prescribe cooperation in at least 40% and less than 45% of their entries. One falls in the 50% to under 55% range. Counts sum to the population size. A tournament can visit the same entry many times, so the fraction of moves actually played cooperatively can differ. The console reports genome composition only.

| Option | Default | Accepted decimal integers |
| --- | --- | --- |
| `--seed` | Generated and printed | 0–4,294,967,295 |
| `--population` | 25 players | 1–10,000 |
| `--generations` | 1,000 breeding cycles after generation 0 | 0–1,000,000 |
| `--rounds` | 100 per matchup | 1–1,000,000 |

Plain `npm start` runs the historical experiment sizes and prints 1,001 evaluated populations. To replay a run, use its seed and all three sizes with the same revision. The 2023 results belong to the original unseeded implementation.

## Verify the checkout

```sh
npm run typecheck
npm test
npm run build
node dist/ipd/bundle.js --seed 0 --population 4 --generations 2 --rounds 5
```

The last command runs the built console directly and prints the same four lines. The tests use Node's built-in runner. [CI workflow](.github/workflows/verify.yml)

The methodology explains the payoff matrix, encoding, parent selection, and corrections that change results. The generation loop connects tournament scoring to breeding. [Methodology](docs/methodology.md) · [Generation loop](ipd/play-game.ts) · [Tournament](ipd/play-tournament.ts) · [Genetics](ipd/genetics.ts)
