import type { GameState, GameStateCreator, UiActions, UiSlice } from "./types";

export const selectUiState = (state: GameState): UiSlice => ({
    activeSection: state.activeSection,
});

export const createUiSlice = (initialState: UiSlice): GameStateCreator<UiSlice & UiActions> => {
    return (set, get) => ({
        ...initialState,
        setActiveSection: (section) => {
            if (get()?.activeSection === section) {
                return;
            }
            set({ activeSection: section });
        },
    });
};