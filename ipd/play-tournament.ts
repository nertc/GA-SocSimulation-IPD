import { ITERATIONS } from "./constants";
import { playTwoPlayerIPD } from "./play-two-player-ipd";
import { Prisoner } from "./prisoner";

export async function playTournament(prisoners: Prisoner[], rounds = ITERATIONS): Promise<Prisoner[]> {
    const evaluated = prisoners.map(prisoner => {
        const copy = prisoner.clone();
        copy.score = 0;
        return copy;
    });
    for (let i = 0; i < evaluated.length; ++i) {
        // Only one seat's score counts for the self matchup.
        playTwoPlayerIPD(evaluated[i], evaluated[i].clone(), rounds);
        for (let j = i + 1; j < evaluated.length; ++j) {
            playTwoPlayerIPD(evaluated[i], evaluated[j], rounds);
        }
    }
    return evaluated;
}
