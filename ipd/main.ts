import { PLAYERS } from "./constants";
import { playGame } from "./play-game";
import { Prisoner } from "./prisoner";

(async function () {
    const players = Array.from({ length: PLAYERS }, () => new Prisoner());
    let generation = 0;
    for await (const population of playGame(players)) {
        const counts: Record<number, number> = {};
        for (const prisoner of population) {
            const bucket = prisoner.getCoopStep();
            counts[bucket] = (counts[bucket] ?? 0) + 1;
        }
        console.log(generation++, counts);
    }
})();
