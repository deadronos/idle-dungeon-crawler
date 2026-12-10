import { useMemo } from "react";
import type { TalentProgressionState, EquipmentProgressionState } from "@/game/store/types";

interface BuildStateInput {
  talentProgression: TalentProgressionState;
  equipmentProgression: EquipmentProgressionState;
}

/**
 * Hook to memoize build state to prevent unnecessary re-renders.
 * This is especially important for EntityCard components that use buildState.
 */
export const useMemoizedBuildState = ({
  talentProgression,
  equipmentProgression,
}: BuildStateInput) => {
  return useMemo(
    () => ({
      talentProgression,
      equipmentProgression,
    }),
    [talentProgression, equipmentProgression]
  );
};
