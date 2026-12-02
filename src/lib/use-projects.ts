"use client";

import { useCallback } from "react";
import { KEYS, usePersistentState } from "./store";
import { SEED_PROJECTS, type Project } from "./projects";

/** Daftar proyek tersimpan di browser + helper untuk mengubah satu proyek. */
export function useProjects() {
  const [projects, setProjects] = usePersistentState<Project[]>(KEYS.projects, SEED_PROJECTS);

  const update = useCallback(
    (id: string, fn: (p: Project) => Project) => {
      setProjects((list) => list.map((p) => (p.id === id ? fn(p) : p)));
    },
    [setProjects],
  );

  return { projects, setProjects, update };
}
