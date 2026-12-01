"use client";

import { useEffect } from "react";

export function DevtoolsShortcutGuard() {
  useEffect(() => {
    function blockContextMenu(event: MouseEvent) {
      event.preventDefault();
      event.stopPropagation();
    }

    function blockDevtoolsShortcuts(event: KeyboardEvent) {
      const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
      const blocked =
        key === "f12" ||
        event.code === "F12" ||
        ((event.ctrlKey || event.metaKey) &&
          event.shiftKey &&
          ["i", "j", "k", "c"].includes(key)) ||
        (event.metaKey && event.altKey && ["i", "j", "c"].includes(key));

      if (!blocked) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }

    window.addEventListener("keydown", blockDevtoolsShortcuts, true);
    window.addEventListener("contextmenu", blockContextMenu, true);
    return () => {
      window.removeEventListener("keydown", blockDevtoolsShortcuts, true);
      window.removeEventListener("contextmenu", blockContextMenu, true);
    };
  }, []);

  return null;
}
