import Decimal from "decimal.js";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { createStarterParty } from "@/game/entity";
import { GameProvider } from "@/game/gameState";

import { ShopView } from "./ShopView";

describe("ShopView", () => {
    it("renders Adventure Stats alongside Sanctum Upgrades and switches cleanly to Altar of Souls", async () => {
        const user = userEvent.setup();

        render(
            <GameProvider
                initialState={{
                    gold: new Decimal(250),
                    heroSouls: new Decimal(40),
                    highestFloorCleared: 5,
                    party: createStarterParty("Ayla", "Warrior"),
                }}
            >
                <ShopView />
            </GameProvider>,
        );

        expect(screen.getByText(/adventure stats/i)).toBeInTheDocument();
        expect(screen.getByText("250")).toBeInTheDocument();
        expect(screen.getByText("40")).toBeInTheDocument();

        const sanctumTab = screen.getByRole("tab", { name: /sanctum upgrades/i });
        const altarTab = screen.getByRole("tab", { name: /altar of souls/i });

        expect(sanctumTab).toHaveAttribute("aria-selected", "true");
        expect(altarTab).toHaveAttribute("aria-selected", "false");
        expect(screen.getByText(/battle drills/i)).toBeInTheDocument();

        await user.click(altarTab);

        expect(altarTab).toHaveAttribute("aria-selected", "true");
        expect(sanctumTab).toHaveAttribute("aria-selected", "false");
        expect(screen.getByText(/souls available/i)).toBeInTheDocument();
    });
});
