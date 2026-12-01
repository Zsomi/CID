"use client";

import { useSyncExternalStore } from "react";

import { formatDurationHms } from "@/lib/duty";

const TICK_MS = 1000;

function subscribe(onTick: () => void) {
  const interval = setInterval(onTick, TICK_MS);
  return () => clearInterval(interval);
}

function getSnapshot() {
  return Math.floor(Date.now() / TICK_MS) * TICK_MS;
}

function getServerSnapshot() {
  return 0;
}

/**
 * Élő duty számláló. A kiinduló idő a szerverről jön, a kliens csak a
 * megjelenítést frissíti másodpercenként.
 */
export function DutyTimer({
  startedAt,
  className,
}: {
  startedAt: string;
  className?: string;
}) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const elapsed = Math.max(0, now - new Date(startedAt).getTime());

  return <span className={className}>{formatDurationHms(elapsed)}</span>;
}
