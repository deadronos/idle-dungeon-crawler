import Decimal from 'decimal.js';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { createEnemy, createHero, createStarterParty } from '@/game/entity';
import { GameProvider } from '@/game/gameState';

import { MainGameView } from './MainGameView';

describe('MainGameView', () => {
  it('keeps the encounter stage rendered when the active enemy has been defeated', () => {
    const defeatedEnemy = createEnemy(1, 'enemy_1');
    defeatedEnemy.currentHp = new Decimal(0);

    render(
      <GameProvider
        initialState={{
          party: createStarterParty('Ayla', 'Warrior'),
          enemies: [defeatedEnemy],
          combatLog: [`${defeatedEnemy.name} was defeated!`],
        }}
      >
        <MainGameView />
      </GameProvider>,
    );

    expect(screen.getByTestId('encounter-stage')).toBeInTheDocument();
    expect(screen.getByText(/encounter cleared/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^log$/i })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${defeatedEnemy.name} was defeated!`, 'i'))).toBeInTheDocument();
  });

  it('toggles autofight and autoadvance from the run behavior controls', async () => {
    const user = userEvent.setup();

    render(
      <GameProvider
        initialState={{
          party: createStarterParty('Ayla', 'Warrior'),
          enemies: [createEnemy(1, 'enemy_1')],
          combatLog: [],
          autoFight: false,
          autoAdvance: false,
        }}
      >
        <MainGameView />
      </GameProvider>,
    );

    const autofightToggle = screen.getByRole('button', { name: /fight automatically/i });
    const autoadvanceToggle = screen.getByRole('button', { name: /push deeper automatically/i });

    expect(autofightToggle).toHaveAttribute('aria-pressed', 'false');
    expect(autofightToggle).toHaveTextContent(/off/i);
    expect(autoadvanceToggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText(/manual control enabled/i)).toBeInTheDocument();

    await user.click(autofightToggle);

    expect(autofightToggle).toHaveAttribute('aria-pressed', 'true');
    expect(autofightToggle).toHaveTextContent(/on/i);
    expect(screen.getByText(/run will stop after this floor/i)).toBeInTheDocument();

    await user.click(autoadvanceToggle);

    expect(autoadvanceToggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/auto-advance enabled/i)).toBeInTheDocument();
  });

  it('shows the primary enemy archetype beneath the encounter stage art', () => {
    const casterEnemy = createEnemy(5, 'enemy_5', { archetype: 'Caster', element: 'fire' });

    render(
      <GameProvider
        initialState={{
          party: createStarterParty('Ayla', 'Warrior'),
          enemies: [casterEnemy],
          combatLog: [],
        }}
      >
        <MainGameView />
      </GameProvider>,
    );

    expect(screen.getAllByText(new RegExp(casterEnemy.name, 'i')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/fire caster/i).length).toBeGreaterThan(0);
  });

  it('scrolls and highlights the matching roster card when hovering or clicking a fighter in the battle arena', async () => {
    const user = userEvent.setup();
    const scrollToSpy = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      configurable: true,
      writable: true,
      value: scrollToSpy,
    });

    const party = [
      ...createStarterParty('Ayla', 'Warrior'),
      createHero('hero_2', 'Lyra', 'Cleric'),
    ];
    const enemy = createEnemy(3, 'enemy_1');

    render(
      <GameProvider
        initialState={{
          party,
          enemies: [enemy],
          combatLog: [],
        }}
      >
        <MainGameView />
      </GameProvider>,
    );

    const lyraFighter = screen.getByTestId('arena-fighter-hero_2');
    const lyraCard = document.querySelector('[data-entity-id="hero_2"]');
    expect(lyraCard).not.toBeNull();

    // Hover highlights & scrolls the left party list
    await user.hover(lyraFighter);
    expect(lyraCard).toHaveAttribute('data-highlighted', 'true');
    expect(scrollToSpy).toHaveBeenCalled();

    // Unhover clears hover highlight
    await user.unhover(lyraFighter);
    expect(lyraCard).not.toHaveAttribute('data-highlighted');

    // Click/tap pins selection & scrolls
    scrollToSpy.mockClear();
    await user.click(lyraFighter);
    expect(lyraCard).toHaveAttribute('data-highlighted', 'true');
    expect(scrollToSpy).toHaveBeenCalled();

    // Clicking again toggles selection off
    await user.click(lyraFighter);
    expect(lyraCard).not.toHaveAttribute('data-highlighted');
  });
});
