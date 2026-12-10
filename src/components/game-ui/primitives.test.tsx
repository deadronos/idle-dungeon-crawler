import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
    ActionButton,
    BadgeChip,
    DungeonBackdrop,
    GamePanel,
    MetricRow,
    PanelSurface,
    ProgressBar,
    RatingGrid,
    SectionHeader,
    SegmentedControl,
    StatRow,
    StatusChip,
    SubCard,
    UpgradeCard,
} from "./primitives";

describe("game UI primitives", () => {
    it("renders DungeonBackdrop variants with shared dungeon background and vignette", () => {
        const { container } = render(
            <DungeonBackdrop variant="shop" className="custom-backdrop">
                <span>Dungeon content</span>
            </DungeonBackdrop>,
        );

        const backdrop = container.firstElementChild;
        expect(backdrop).toHaveClass("bg-[url('/assets/dungeon_bg.png')]", "overflow-y-auto", "custom-backdrop");
        expect(screen.getByText("Dungeon content")).toBeInTheDocument();
    });

    it("renders GamePanel, PanelSurface, and SubCard with tone variants", () => {
        const { container } = render(
            <div>
                <GamePanel tone="prestige">
                    <span>Prestige panel</span>
                </GamePanel>
                <PanelSurface variant="glass" data-testid="glass-surface">
                    <span>Glass surface</span>
                </PanelSurface>
                <SubCard tone="unlocked" data-testid="unlocked-card">
                    <span>Unlocked card</span>
                </SubCard>
            </div>,
        );

        const card = container.querySelector('[data-slot="card"]');
        expect(card).toHaveClass("border-fuchsia-700/50", "backdrop-blur-md");
        expect(screen.getByTestId("glass-surface")).toHaveClass("rounded-2xl", "bg-slate-950/70");
        expect(screen.getByTestId("unlocked-card")).toHaveClass("rounded-xl", "border-emerald-400/40", "bg-emerald-500/10");
    });

    it("renders SectionHeader with configurable tag, size, and tone", () => {
        render(
            <div>
                <SectionHeader>Default Header</SectionHeader>
                <SectionHeader as="p" size="eyebrow" tone="slate">
                    Run Behavior
                </SectionHeader>
            </div>,
        );

        const defaultHeading = screen.getByRole("heading", { level: 5, name: "Default Header" });
        expect(defaultHeading).toHaveClass("text-[10px]", "uppercase", "text-slate-500");

        const eyebrow = screen.getByText("Run Behavior");
        expect(eyebrow.tagName).toBe("P");
        expect(eyebrow).toHaveClass("text-[11px]", "text-slate-300");
    });

    it("renders BadgeChip and StatusChip with consistent pill styling and polarity tones", () => {
        render(
            <div>
                <BadgeChip tone="amber" size="md">
                    Lv 5
                </BadgeChip>
                <StatusChip label="RGN" polarity="buff" />
                <StatusChip label="BRN" polarity="debuff" />
            </div>,
        );

        expect(screen.getByText("Lv 5")).toHaveClass("rounded-full", "border", "text-amber-200", "whitespace-nowrap", "tabular-nums");
        expect(screen.getByText("RGN")).toHaveClass("rounded-full", "border", "text-emerald-100");
        expect(screen.getByText("BRN")).toHaveClass("rounded-full", "border", "text-red-100");
    });

    it("renders UpgradeCard, MetricRow, and ActionButton", async () => {
        const user = userEvent.setup();
        const onUpgrade = vi.fn();

        render(
            <div>
                <MetricRow
                    icon={<span aria-hidden="true">*</span>}
                    label="Gold"
                    value="120"
                    labelClassName="text-amber-300"
                    valueClassName="text-amber-200"
                />
                <UpgradeCard
                    icon={<span aria-hidden="true">+</span>}
                    title="Battle Drills"
                    description="Increase hero damage."
                    badge="Lv 2"
                    badgeClassName="text-amber-400"
                >
                    <ActionButton variant="upgrade" onClick={onUpgrade}>
                        Upgrade
                    </ActionButton>
                </UpgradeCard>
            </div>,
        );

        expect(screen.getByText("Gold")).toBeInTheDocument();
        expect(screen.getByText("120")).toHaveClass("tabular-nums");
        expect(screen.getByText("Lv 2")).toHaveClass("text-amber-400", "whitespace-nowrap", "tabular-nums");

        const upgradeButton = screen.getByRole("button", { name: "Upgrade" });
        expect(upgradeButton).toHaveAttribute("type", "button");
        await user.click(upgradeButton);
        expect(onUpgrade).toHaveBeenCalledOnce();
    });

    it("updates active state and triggers onChange in SegmentedControl", async () => {
        const user = userEvent.setup();
        const onChange = vi.fn();

        render(
            <SegmentedControl
                options={[
                    { value: "log", label: "Log" },
                    { value: "events", label: "Events" },
                ]}
                value="log"
                onChange={onChange}
            />,
        );

        const logButton = screen.getByRole("button", { name: "Log" });
        const eventsButton = screen.getByRole("button", { name: "Events" });

        expect(logButton).toHaveAttribute("aria-pressed", "true");
        expect(eventsButton).toHaveAttribute("aria-pressed", "false");

        await user.click(eventsButton);
        expect(onChange).toHaveBeenCalledWith("events");
    });

    it("renders StatRow, RatingGrid, and ProgressBar with clamped widths", () => {
        const { container } = render(
            <div>
                <StatRow accent label="Armor" value="42" />
                <RatingGrid
                    columns={2}
                    items={[
                        { label: "POW", value: "18" },
                        { label: "GRD", value: "12" },
                    ]}
                />
                <ProgressBar
                    label="HP"
                    value="75 / 100"
                    percent={140}
                    colorClassName="bg-emerald-500"
                    captionPosition="overlay"
                />
            </div>,
        );

        expect(screen.getByText("Armor")).toBeInTheDocument();
        expect(screen.getByText("42")).toHaveClass("tabular-nums");
        expect(screen.getByText("POW")).toBeInTheDocument();
        expect(screen.getByText("75 / 100")).toHaveClass("tabular-nums");

        const fill = container.querySelector(".bg-emerald-500");
        expect(fill).toHaveStyle({ width: "100%" });
    });
});
