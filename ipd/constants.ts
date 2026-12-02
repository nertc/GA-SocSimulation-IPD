export const HISTORY_LEN = 3;
export const HISTORY_BIN_R_LEN = HISTORY_LEN * 2;
export const HISTORY_BIN_MAX_NUM = 2 ** HISTORY_BIN_R_LEN;

export function hashMove(moveHistory: string, matchesPlayed: number): number {
    const recent = moveHistory.slice(-HISTORY_BIN_R_LEN).padStart(HISTORY_BIN_R_LEN, '0');
    return Math.min(matchesPlayed, HISTORY_LEN) * HISTORY_BIN_MAX_NUM + parseInt(recent, 2);
}

export const HISTORY_KEYS = Object.freeze(Array.from({ length: HISTORY_LEN + 1 }, (_, rounds) =>
    Array.from({ length: 4 ** rounds }, (_, history) => hashMove(history.toString(2), rounds))
).flat());
export const HISTORY_CHOICES_COUNT = HISTORY_KEYS.length;

export const ITERATIONS = 100; // Rounds per matchup
export const ONLY_DEF_POINT = 5;
export const ONLY_COOP_POINT = 0;
export const BOTH_DEF_POINT = 1;
export const BOTH_COOP_POINT = 3;
export const MUTATE_PROB = 0.005;
export const CROSS_PROB = 0.8;
export const GENERATIONS = 1000;
export const PLAYERS = 25;
export const PLAYER_MAX_MULT = 2; // Target maximum scaled fitness as a multiple of the mean
export const INIT_DEF_PROB = 0.5;
export const NICE_STEPS = [0.65, 0.6, 0.55, 0.5, 0.45, 0.4, 0.35, 0];
