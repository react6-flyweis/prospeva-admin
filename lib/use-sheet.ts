"use client";

import { useState } from "react";

/**
 * Which item a sheet shows, kept after it closes so the sheet stays mounted with `open={false}`
 * and plays its closing animation (unmounting it on close skips the animation).
 * Pass `key` as the sheet's React key: each `show` starts a fresh sheet, even for the same item.
 */
export function useSheet<T>(initial: T | null = null) {
  const [state, setState] = useState({ item: initial, open: initial !== null, key: 0 });
  return {
    ...state,
    show: (item: T) => setState((s) => ({ item, open: true, key: s.key + 1 })),
    close: () => setState((s) => ({ ...s, open: false })),
  };
}

/** The last non-null value, so a sheet can keep showing its content while it animates closed. */
export function useLastValue<T>(value: T | null): T | null {
  const [last, setLast] = useState(value);
  if (value !== null && value !== last) setLast(value);
  return value ?? last;
}
