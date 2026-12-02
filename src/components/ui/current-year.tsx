"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Tahun berjalan, dihitung di browser (aman untuk prerender). */
export function CurrentYear() {
  const year = useSyncExternalStore(
    subscribe,
    () => new Date().getFullYear(),
    () => null,
  );
  return <>{year ?? ""}</>;
}
