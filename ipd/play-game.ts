import { GENERATIONS, ITERATIONS } from "./constants";
import { Genetics } from "./genetics";
import { playTournament } from "./play-tournament";
import { Prisoner } from "./prisoner";

export async function* playGame(
    prisoners: Prisoner[], generations = GENERATIONS, rounds = ITERATIONS, random = Math.random
): AsyncGenerator<Prisoner[], void, void> {
    let population = await playTournament(prisoners, rounds);
    yield population;
    for (let gen = 0; gen < generations; ++gen) {
        const children = Genetics.breed(population, random);
        population = await playTournament(children, rounds);
        yield population;
    }
}
