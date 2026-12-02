import { BOTH_COOP_POINT, BOTH_DEF_POINT, HISTORY_BIN_R_LEN, ITERATIONS, ONLY_COOP_POINT, ONLY_DEF_POINT } from "./constants";
import { Prisoner } from "./prisoner";

// Rows are the player's move (D, C), columns the opponent's move (D, C).
const payoff = [
    [BOTH_DEF_POINT, ONLY_DEF_POINT],
    [ONLY_COOP_POINT, BOTH_COOP_POINT],
];

export function playTwoPlayerIPD(first: Prisoner, second: Prisoner, rounds = ITERATIONS): [Prisoner, Prisoner] {
    let firstHistory = '';
    let secondHistory = '';
    for (let round = 0; round < rounds; ++round) {
        const a = Number(first.play(firstHistory, round));
        const b = Number(second.play(secondHistory, round));
        first.score += payoff[a][b];
        second.score += payoff[b][a];
        firstHistory = (firstHistory + a + b).slice(-HISTORY_BIN_R_LEN);
        secondHistory = (secondHistory + b + a).slice(-HISTORY_BIN_R_LEN);
    }

    return [first, second];
}
