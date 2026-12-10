import React, { useState } from 'react';
import { ActionButton, DungeonBackdrop, GamePanel } from '@/components/game-ui/primitives';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { HERO_CLASSES, getHeroClassTemplate } from '../game/classTemplates';
import type { HeroClass } from '../game/entity';
import { createStarterParty } from '../game/entity';
import { useGameStore } from '../game/store/gameStore';

export const CharacterCreation: React.FC = () => {
    const initializeParty = useGameStore((state) => state.initializeParty);
    const [name, setName] = useState("Hero");
    const [selectedClass, setSelectedClass] = useState<HeroClass>("Warrior");

    const handleCreate = () => {
        const party = createStarterParty(name.trim() || "Hero", selectedClass);
        initializeParty(party);
    };

    return (
        <DungeonBackdrop variant="creation">
            <GamePanel tone="creation" className="w-full max-w-2xl">
                <CardHeader className="text-center pb-2">
                    <CardTitle className="text-3xl font-black tracking-tight text-white uppercase">Create Your First Hero</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-6 pt-4">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="hero-name" className="uppercase font-bold text-slate-400 text-sm tracking-wider">Hero Name</Label>
                        <Input
                            id="hero-name"
                            className="bg-slate-950/50 border-slate-700 text-white text-lg h-12"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            maxLength={16}
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {HERO_CLASSES.map((heroClass) => {
                            const template = getHeroClassTemplate(heroClass);

                            return (
                                <ActionButton
                                    key={heroClass}
                                    variant="hero-card"
                                    className="h-auto flex-col items-center gap-3 p-4"
                                    aria-pressed={selectedClass === heroClass}
                                    onClick={() => setSelectedClass(heroClass)}
                                >
                                    <img src={`${import.meta.env.BASE_URL}${template.imageAsset}`} alt={template.displayName} className="w-20 h-20 object-contain drop-shadow-md" />
                                    <div className="text-center">
                                        <h3 className="font-bold text-slate-50 text-lg mb-1">{template.displayName}</h3>
                                        <p className="text-slate-400 text-xs whitespace-normal lead-tight">{template.description}</p>
                                    </div>
                                </ActionButton>
                            );
                        })}
                    </div>

                    <p className="text-center text-xs text-slate-400">
                        Begin with one adventurer, then expand the party in the shop as your dungeon runs grow stronger.
                    </p>

                    <ActionButton
                        variant="cta"
                        size="lg"
                        onClick={handleCreate}
                        className="w-full text-lg h-14 mt-4"
                    >
                        Start Journey
                    </ActionButton>
                </CardContent>
            </GamePanel>
        </DungeonBackdrop>
    );
};
