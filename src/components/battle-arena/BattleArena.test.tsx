import Decimal from "decimal.js";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { createEnemy, createHero, createStarterParty } from "@/game/entity";
import type { CombatEvent } from "@/game/store/types";

import { BattleArena } from "./BattleArena";

describe("BattleArena", () => {
    it("renders party and enemy formations with sprite stages", () => {
        const party = [
            ...createStarterParty("Ayla", "Warrior"),
            createHero("hero_2", "Lyra", "Archer"),
        ];
        const enemy = createEnemy(3, "enemy_1");

        render(
            <BattleArena
                party={party}
                enemies={[enemy]}
                combatEvents={[]}
                primaryEnemy={enemy}
                hasLivingEnemy={true}
                primaryEnemyLabel="Melee"
            />,
        );

        expect(screen.getByTestId("battle-arena")).toHaveAttribute("data-animations", "running");
        expect(screen.getByTestId(`arena-fighter-${party[0].id}`)).toBeInTheDocument();
        expect(screen.getByTestId(`arena-fighter-${party[1].id}`)).toBeInTheDocument();
        expect(screen.getByTestId(`arena-fighter-${enemy.id}`)).toBeInTheDocument();
    });

    it("triggers attacker lunge, target hit recoil, and VFX from live combat events", () => {
        const party = createStarterParty("Ayla", "Warrior");
        const enemy = createEnemy(1, "enemy_1");
        const combatEvents: CombatEvent[] = [
            {
                id: "evt-1",
                sourceId: party[0].id,
                targetId: enemy.id,
                kind: "damage",
                text: "-24",
                ttlTicks: 6,
            },
        ];

        render(
            <BattleArena
                party={party}
                enemies={[enemy]}
                combatEvents={combatEvents}
                primaryEnemy={enemy}
                hasLivingEnemy={true}
                primaryEnemyLabel="Melee"
            />,
        );

        expect(screen.getByTestId(`arena-fighter-${party[0].id}`)).toHaveAttribute("data-motion", "lunge");
        expect(screen.getByTestId(`arena-fighter-${enemy.id}`)).toHaveAttribute("data-motion", "hit");
        expect(screen.getByTestId("battle-vfx-layer")).toBeInTheDocument();
        expect(screen.getByText("-24")).toBeInTheDocument();
    });

    it("pauses and resumes animations and supports preview clash", async () => {
        const user = userEvent.setup();
        const party = createStarterParty("Ayla", "Warrior");
        const enemy = createEnemy(1, "enemy_1");

        render(
            <BattleArena
                party={party}
                enemies={[enemy]}
                combatEvents={[]}
                primaryEnemy={enemy}
                hasLivingEnemy={true}
                primaryEnemyLabel="Melee"
            />,
        );

        await user.click(screen.getByRole("button", { name: /preview clash/i }));
        expect(screen.getByTestId(`arena-fighter-${party[0].id}`)).toHaveAttribute("data-motion", "lunge");
        expect(screen.getByText("-48")).toBeInTheDocument();

        const pauseButton = screen.getByRole("button", { name: /pause animations/i });
        await user.click(pauseButton);

        expect(screen.getByTestId("battle-arena")).toHaveAttribute("data-animations", "paused");
        expect(screen.getByRole("button", { name: /play animations/i })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: /preview clash/i })).toBeDisabled();
    });

    it("shows encounter cleared state when all enemies are defeated", () => {
        const party = createStarterParty("Ayla", "Warrior");
        const enemy = createEnemy(1, "enemy_1");
        enemy.currentHp = new Decimal(0);

        render(
            <BattleArena
                party={party}
                enemies={[enemy]}
                combatEvents={[]}
                primaryEnemy={enemy}
                hasLivingEnemy={false}
                primaryEnemyLabel="Melee"
            />,
        );

        expect(screen.getByText(/encounter cleared/i)).toBeInTheDocument();
    });
});
