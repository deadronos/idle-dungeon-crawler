import { GAME_TICK_MS, MAX_SIMULATION_STEPS_PER_CALL } from "../engine/simulation";

export const MAX_SIMULATION_CATCHUP_MS = GAME_TICK_MS * 200;

export interface SimulationLoopOptions {
    tickMs?: number;
    maxDeltaMs?: number;
    now?: () => number;
    canAdvance?: () => boolean;
    onStep: (deltaMs: number) => void;
}

export interface SimulationLoopController {
    advance: (timestampMs?: number) => number;
    reset: (timestampMs?: number) => void;
    getAccumulatorMs: () => number;
}

/**
 * Fixed-timestep simulation loop controller with bounded catch-up so
 * browser throttling and backgrounded tabs remain deterministic without
 * runaway catch-up spirals or sub-tick drift.
 */
export const createSimulationLoopController = ({
    tickMs = GAME_TICK_MS,
    maxDeltaMs = MAX_SIMULATION_CATCHUP_MS,
    now = () => Date.now(),
    canAdvance,
    onStep,
}: SimulationLoopOptions): SimulationLoopController => {
    const safeTickMs = Math.max(1, tickMs);
    const boundedMaxDeltaMs = Math.max(
        safeTickMs,
        Math.min(maxDeltaMs, MAX_SIMULATION_STEPS_PER_CALL * safeTickMs),
    );
    let lastTimestampMs = now();
    let accumulatorMs = 0;

    return {
        advance: (timestampMs = now()) => {
            const rawElapsedMs = Math.max(0, timestampMs - lastTimestampMs);
            lastTimestampMs = timestampMs;

            if (canAdvance && !canAdvance()) {
                accumulatorMs = 0;
                return 0;
            }

            const clampedElapsedMs = Math.min(rawElapsedMs, boundedMaxDeltaMs);
            accumulatorMs = Math.min(accumulatorMs + clampedElapsedMs, boundedMaxDeltaMs);

            if (accumulatorMs < safeTickMs) {
                return 0;
            }

            const ticksToRun = Math.floor(accumulatorMs / safeTickMs);
            const stepDeltaMs = ticksToRun * safeTickMs;
            accumulatorMs -= stepDeltaMs;
            onStep(stepDeltaMs);

            return ticksToRun;
        },
        reset: (timestampMs = now()) => {
            lastTimestampMs = timestampMs;
            accumulatorMs = 0;
        },
        getAccumulatorMs: () => accumulatorMs,
    };
};
