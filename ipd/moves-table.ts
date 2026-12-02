import { hashMove, HISTORY_CHOICES_COUNT, HISTORY_KEYS, INIT_DEF_PROB } from "./constants";

export class MovesTable {
    private readonly moves: Record<number, boolean>;
    public static readonly hashMove = hashMove;

    constructor(source: MovesTable | (() => number) = Math.random) {
        if (source instanceof MovesTable) {
            this.moves = { ...source.moves };
        } else {
            this.moves = {};
            for (const key of HISTORY_KEYS) {
                this.moves[key] = source() >= INIT_DEF_PROB;
            }
        }
    }

    public setMove(moveId: number, value: boolean): void {
        this.moves[moveId] = value;
    }

    public getMove(moveId: number): boolean {
        return this.moves[moveId];
    }

    public getCoopLevel(): number {
        return HISTORY_KEYS.filter(key => this.moves[key]).length / HISTORY_CHOICES_COUNT;
    }

    public clone(): MovesTable {
        return new MovesTable(this);
    }
}
