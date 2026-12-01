"use client";

import { deleteCaseNoteAction } from "@/app/_actions/cases";
import { Button } from "@/components/ui/button";

export function DeleteNoteButton({ noteId }: { noteId: string }) {
  return (
    <form
      action={deleteCaseNoteAction}
      onSubmit={(event) => {
        if (!window.confirm("Biztosan törlöd ezt a megjegyzést?")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="noteId" value={noteId} />
      <Button type="submit" variant="ghost" size="xs">
        Törlés
      </Button>
    </form>
  );
}
