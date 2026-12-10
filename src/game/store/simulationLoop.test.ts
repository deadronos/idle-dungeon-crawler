import { describe, expect, it, vi } from "vitest";

import { GAME_TICK_MS, MAX_SIMULATION_STEPS_PER_CALL } from "../engine/simulation";
import { MAX_SIMULATION_CATCHUP_MS, createSimulationLoopController } from "./simulationLoop";

describe("createSimulationLoopController", () => {
    it("accumulates sub-tick jitter without drift across intervals", () => {
        let nowMs = 0;
        const steppedDeltas: number[] = [];

        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            now: () => nowMs,
            onStep: (deltaMs) => {
                steppedDeltas.push(deltaMs);
            },
        });

        nowMs = 20;
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(20);

        nowMs = 45;
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(45);

        nowMs = 55;
        expect(loop.advance()).toBe(1);
        expect(loop.getAccumulatorMs()).toBe(5);

        nowMs = 100;
        expect(loop.advance()).toBe(1);
        expect(loop.getAccumulatorMs()).toBe(0);

        nowMs = 200;
        expect(loop.advance()).toBe(2);
        expect(loop.getAccumulatorMs()).toBe(0);

        expect(steppedDeltas).toEqual([50, 50, 100]);
        expect(steppedDeltas.reduce((sum, delta) => sum + delta, 0)).toBe(200);
    });

    it("produces deterministic tick counts under throttled 1Hz intervals", () => {
        let nowMs = 0;
        const onStep = vi.fn();
        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            now: () => nowMs,
            onStep,
        });

        for (let second = 1; second <= 3; second += 1) {
            nowMs = second * 1_000;
            expect(loop.advance()).toBe(20);
        }

        expect(onStep).toHaveBeenCalledTimes(3);
        expect(onStep).toHaveBeenNthCalledWith(1, 1_000);
        expect(onStep).toHaveBeenNthCalledWith(2, 1_000);
        expect(onStep).toHaveBeenNthCalledWith(3, 1_000);
    });

    it("clamps long background suspension deltas to prevent runaway catch-up spirals", () => {
        let nowMs = 0;
        const steppedDeltas: number[] = [];
        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            now: () => nowMs,
            onStep: (deltaMs) => {
                steppedDeltas.push(deltaMs);
            },
        });

        nowMs = 3_600_000; // 1 hour suspended
        const expectedMaxTicks = Math.floor(
            Math.min(MAX_SIMULATION_CATCHUP_MS, MAX_SIMULATION_STEPS_PER_CALL * GAME_TICK_MS) / GAME_TICK_MS,
        );

        expect(loop.advance()).toBe(expectedMaxTicks);
        expect(loop.getAccumulatorMs()).toBe(0);

        // Next regular frame does not carry leftover catch-up debt
        nowMs += GAME_TICK_MS;
        expect(loop.advance()).toBe(1);
        expect(steppedDeltas).toEqual([expectedMaxTicks * GAME_TICK_MS, GAME_TICK_MS]);
    });

    it("clears accumulated time while paused or unable to advance", () => {
        let nowMs = 0;
        let active = true;
        const onStep = vi.fn();

        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            now: () => nowMs,
            canAdvance: () => active,
            onStep,
        });

        nowMs = 40;
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(40);

        active = false;
        nowMs = 5_000;
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(0);

        // Unpausing right after does not replay the paused 5 seconds
        active = true;
        nowMs = 5_050;
        expect(loop.advance()).toBe(1);
        expect(onStep).toHaveBeenCalledTimes(1);
        expect(onStep).toHaveBeenCalledWith(50);
    });

    it("handles non-monotonic timestamps and explicit resets safely", () => {
        let nowMs = 1_000;
        const onStep = vi.fn();

        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            now: () => nowMs,
            onStep,
        });

        nowMs = 900; // Clock moved backwards
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(0);

        nowMs = 930;
        expect(loop.advance()).toBe(0);
        expect(loop.getAccumulatorMs()).toBe(30);

        loop.reset(2_000);
        expect(loop.getAccumulatorMs()).toBe(0);

        nowMs = 2_050;
        expect(loop.advance()).toBe(1);
        expect(onStep).toHaveBeenCalledWith(50);
    });
});
