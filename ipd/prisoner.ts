import { HISTORY_KEYS, HISTORY_LEN, NICE_STEPS } from "./constants";
import { MovesTable } from "./moves-table";

export function cooperationBucket(level: number): number {
    return NICE_STEPS.find(step => level >= step) ?? 0;
}

export class Prisoner {
    private static newPrisonerId = 0;
    public score = 0;

    constructor(public name = String(Prisoner.newPrisonerId++), public moves = new MovesTable()) {}

    public play(moveHistory: string, matchesPlayed: number): boolean {
        return this.moves.getMove(MovesTable.hashMove(moveHistory, matchesPlayed));
    }

    public getCoopLevel(): number {
        return this.moves.getCoopLevel();
    }

    public getCoopStep(): number {
        return cooperationBucket(this.getCoopLevel());
    }

    public clone(): Prisoner {
        const clone = new Prisoner(this.name + '-clone', this.moves.clone());
        clone.score = this.score;
        return clone;
    }

    public toString(): string {
        const decisions = HISTORY_KEYS.map(key => this.moves.getMove(key) ? 'C' : 'D');
        const groups = Array.from({ length: HISTORY_LEN + 1 }, (_, rounds) =>
            decisions.splice(0, 4 ** rounds).join('')
        );
        return [...groups, this.getCoopLevel().toFixed(2)].join('; ');
    }
}
