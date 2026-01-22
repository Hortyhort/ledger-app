"use client";

import { useEffect, useState } from "react";

import type { Project } from "@ledger/shared";

import { apiFetch, ApiError } from "@/lib/api-client";

type ProjectsState = {
  projects: Project[];
  isLoading: boolean;
  error: string | null;
};

let memoryState: ProjectsState = {
  projects: [],
  isLoading: false,
  error: null
};

let hasLoaded = false;
let inflight: Promise<Project[]> | null = null;
const listeners = new Set<(state: ProjectsState) => void>();

function emit() {
  listeners.forEach((listener) => listener(memoryState));
}

function setState(next: Partial<ProjectsState>) {
  memoryState = { ...memoryState, ...next };
  emit();
}

async function fetchProjects() {
  if (inflight) {
    return inflight;
  }

  setState({ isLoading: true, error: null });

  inflight = apiFetch<Project[]>("/api/projects")
    .then((projects) => {
      hasLoaded = true;
      setState({ projects, isLoading: false, error: null });
      return projects;
    })
    .catch((error) => {
      const message =
        error instanceof ApiError ? error.message : "Unable to load projects.";
      setState({ isLoading: false, error: message });
      throw error;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

function addOptimistic(project: Project) {
  hasLoaded = true;
  const next = [...memoryState.projects, project].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
  setState({ projects: next, error: null });
}

export function useProjects() {
  const [state, setLocalState] = useState<ProjectsState>(memoryState);

  useEffect(() => {
    listeners.add(setLocalState);
    return () => {
      listeners.delete(setLocalState);
    };
  }, []);

  useEffect(() => {
    if (!hasLoaded && !memoryState.isLoading) {
      fetchProjects().catch(() => undefined);
    }
  }, []);

  return {
    ...state,
    refresh: fetchProjects,
    addOptimistic
  };
}
