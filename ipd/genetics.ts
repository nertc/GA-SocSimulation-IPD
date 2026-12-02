import { CROSS_PROB, HISTORY_KEYS, MUTATE_PROB, PLAYER_MAX_MULT } from "./constants";
import { Prisoner } from "./prisoner";

export class Genetics {
  public static crossover(first: Prisoner, second: Prisoner, random = Math.random): [Prisoner, Prisoner] {
    const child1 = new Prisoner(undefined, first.moves.clone());
    const child2 = new Prisoner(undefined, second.moves.clone());
    if (random() < CROSS_PROB) {
      const cut = Math.floor(random() * HISTORY_KEYS.length);
      for (const key of HISTORY_KEYS.slice(cut)) {
        child1.moves.setMove(key, second.moves.getMove(key));
        child2.moves.setMove(key, first.moves.getMove(key));
      }
    }
    return [child1, child2];
  }

  public static mutate(prisoner: Prisoner, random = Math.random): Prisoner {
    for (const key of HISTORY_KEYS) {
      if (random() < MUTATE_PROB) {
        prisoner.moves.setMove(key, !prisoner.moves.getMove(key));
      }
    }
    return prisoner;
  }

  public static scale(prisoners: Prisoner[]): number[] {
    if (prisoners.length === 0) return [];
    const scores = prisoners.map(prisoner => prisoner.score);
    const min = scores.reduce((a, b) => Math.min(a, b));
    const max = scores.reduce((a, b) => Math.max(a, b));
    if (min === max) return scores;
    const avg = scores.reduce((sum, score) => sum + score, 0) / scores.length;

    if (min > (PLAYER_MAX_MULT * avg - max) / (PLAYER_MAX_MULT - 1)) {
      const slope = (PLAYER_MAX_MULT - 1) * avg / (max - avg);
      return scores.map(score => Math.max(0, avg + slope * (score - avg)));
    }
    return scores.map(score => avg * (score - min) / (avg - min));
  }

  public static selection(prisoners: Prisoner[], random = Math.random): Prisoner {
    return this.draw(prisoners, this.scale(prisoners), random);
  }

  private static draw(prisoners: Prisoner[], weights: number[], random: () => number): Prisoner {
    if (prisoners.length === 0) throw new RangeError("Cannot select from an empty population");
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const roll = random();
    if (total === 0) return prisoners[Math.floor(roll * prisoners.length)];

    const target = roll * total;
    let cumulative = 0;
    let lastPositive = 0;
    for (let i = 0; i < weights.length; ++i) {
      if (weights[i] > 0) lastPositive = i;
      cumulative += weights[i];
      if (target < cumulative) return prisoners[i];
    }
    // Floating-point multiplication can round a target up to the total.
    return prisoners[lastPositive];
  }

  public static breed(prisoners: Prisoner[], random = Math.random): Prisoner[] {
    const children: Prisoner[] = [];
    const weights = this.scale(prisoners);
    while (children.length < prisoners.length) {
      const first = this.draw(prisoners, weights, random);
      const second = this.draw(prisoners, weights, random);
      const pair = this.crossover(first, second, random);
      for (const child of pair) {
        this.mutate(child, random);
        if (children.length < prisoners.length) children.push(child);
      }
    }
    return children;
  }
}
