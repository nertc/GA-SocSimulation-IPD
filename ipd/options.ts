import { randomBytes } from "node:crypto";
import { GENERATIONS, ITERATIONS, PLAYERS } from "./constants";

const ranges = new Map<string, [number, number]>([
    ["--seed", [0, 0xffffffff]],
    ["--population", [1, 10000]],
    ["--generations", [0, 1000000]],
    ["--rounds", [1, 1000000]],
]);

export function parseOptions(args: string[]) {
    const values = new Map<string, number>();
    for (let i = 0; i < args.length; i += 2) {
        const flag = args[i];
        const range = ranges.get(flag);
        if (!range) throw new Error(`Unknown option: ${flag}`);
        if (values.has(flag)) throw new Error(`Duplicate option: ${flag}`);
        const raw = args[i + 1];
        const value = Number(raw);
        const [min, max] = range;
        if (!raw || !/^\d+$/.test(raw) || value < min || value > max) {
            throw new Error(`${flag} expects an integer from ${min} to ${max}`);
        }
        values.set(flag, value);
    }
    return {
        seed: values.get("--seed") ?? randomBytes(4).readUInt32LE(),
        population: values.get("--population") ?? PLAYERS,
        generations: values.get("--generations") ?? GENERATIONS,
        rounds: values.get("--rounds") ?? ITERATIONS,
    };
}
