"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus } from "lucide-react";

import {
  createAdditionalCharacterAction,
  switchCharacterAction,
  type CharacterFormState,
} from "@/app/_actions/character";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ActionToast } from "@/components/action-toast";

export type CharacterSummary = {
  id: string;
  icName: string;
  rankName: string;
  rankLevel: number;
};

export function CharacterPanel({
  characters,
  activeCharacterId,
  maxCharacters,
}: {
  characters: CharacterSummary[];
  activeCharacterId: string;
  maxCharacters: number;
}) {
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-border">
        {characters.map((character) => (
          <CharacterRow
            key={character.id}
            character={character}
            isActive={character.id === activeCharacterId}
          />
        ))}
      </ul>

      {characters.length < maxCharacters ? <AddCharacterForm /> : null}
    </div>
  );
}

function CharacterRow({
  character,
  isActive,
}: {
  character: CharacterSummary;
  isActive: boolean;
}) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            {character.icName}
            {isActive ? (
              <span className="rounded-full border border-cyan/40 bg-cyan/10 px-2 py-0.5 text-[10px] font-bold text-cyan-soft">
                AKTÍV
              </span>
            ) : null}
          </div>
          <div className="text-[11px] text-muted-foreground">
            {character.rankName} · szint {character.rankLevel}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isActive ? (
            <form action={switchCharacterAction}>
              <input type="hidden" name="characterId" value={character.id} />
              <Button type="submit" variant="secondary" size="xs">
                Váltás erre
              </Button>
            </form>
          ) : null}

        </div>
      </div>

    </li>
  );
}

function AddCharacterForm() {
  const [state, formAction, pending] = useActionState<
    CharacterFormState,
    FormData
  >(createAdditionalCharacterAction, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-2 rounded-md border border-border bg-secondary/30 p-3"
    >
      <ActionToast state={state} />
      <Label htmlFor="new-character-name" className="field-label">
        Új IC karakter
      </Label>
      <div className="flex gap-2">
        <Input
          id="new-character-name"
          name="icName"
          required
          minLength={3}
          maxLength={40}
          placeholder="pl. John Doe"
        />
        <Button type="submit" size="sm" disabled={pending}>
          <Plus className="size-3.5" />
          {pending ? "…" : "Létrehozás"}
        </Button>
      </div>

    </form>
  );
}
