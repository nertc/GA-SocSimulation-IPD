import { randomBytes } from "node:crypto";
import { MovesTable } from "./moves-table";
import { parseOptions } from "./options";
import { playGame } from "./play-game";
import { Prisoner } from "./prisoner";
import { seededRandom } from "./random";

async function main(args: string[]) {
    const options = parseOptions(args);
    const seed = options.seed ?? randomBytes(4).readUInt32LE();
    const random = seededRandom(seed);
    console.log(JSON.stringify({ ...options, seed }));

    const players = Array.from({ length: options.population }, () => new Prisoner(undefined, new MovesTable(random)));
    let generation = 0;
    for await (const population of playGame(players, options.generations, options.rounds, random)) {
        const buckets: Record<number, number> = {};
        for (const prisoner of population) {
            const bucket = prisoner.getCoopStep();
            buckets[bucket] = (buckets[bucket] ?? 0) + 1;
        }
        console.log(JSON.stringify({ generation: generation++, buckets }));
    }
}

main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
});
