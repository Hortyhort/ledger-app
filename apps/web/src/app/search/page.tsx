"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import type { CaptureType } from "@ledger/shared";
import { CaptureTypeSchema } from "@ledger/shared";

import { CaptureList } from "@/components/captures/capture-list";
import { SearchBar } from "@/components/search/search-bar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useProjects } from "@/lib/projects-store";

const ALL_PROJECTS_VALUE = "__all_projects__";
const ALL_TYPES_VALUE = "__all_types__";

const typeOptions: Array<{ value: CaptureType; label: string }> = [
  { value: "note", label: "Note" },
  { value: "decision", label: "Decision" },
  { value: "task", label: "Task" },
  { value: "quote", label: "Quote" }
];

export default function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const { projects, isLoading: isProjectsLoading } = useProjects();

  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [type, setType] = useState<CaptureType | null>(null);

  useEffect(() => {
    const nextQuery = searchParams.get("q") ?? "";
    const nextProjectId = searchParams.get("projectId");
    const typeParam = searchParams.get("type");
    const parsedType = CaptureTypeSchema.safeParse(typeParam);

    setQuery(nextQuery);
    setAppliedQuery(nextQuery);
    setProjectId(nextProjectId);
    setType(parsedType.success ? parsedType.data : null);
  }, [searchParams]);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key !== "/") {
        return;
      }

      const target = event.target;
      if (target && target instanceof HTMLElement) {
        const tagName = target.tagName.toLowerCase();
        if (tagName === "input" || tagName === "textarea") {
          return;
        }
        if (target.isContentEditable) {
          return;
        }
      }

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const applyUrl = (
    nextQuery: string,
    nextProjectId: string | null,
    nextType: CaptureType | null
  ) => {
    const params = new URLSearchParams();
    if (nextQuery) {
      params.set("q", nextQuery);
    }
    if (nextProjectId) {
      params.set("projectId", nextProjectId);
    }
    if (nextType) {
      params.set("type", nextType);
    }
    const queryString = params.toString();
    router.replace(queryString ? `/search?${queryString}` : "/search");
  };

  const handleSubmit = () => {
    const trimmed = query.trim();
    setQuery(trimmed);
    setAppliedQuery(trimmed);
    applyUrl(trimmed, projectId, type);
  };

  const handleProjectChange = (value: string) => {
    const nextProjectId = value === ALL_PROJECTS_VALUE ? null : value;
    setProjectId(nextProjectId);
    applyUrl(appliedQuery.trim(), nextProjectId, type);
  };

  const handleTypeChange = (value: string) => {
    const nextType = value === ALL_TYPES_VALUE ? null : (value as CaptureType);
    setType(nextType);
    applyUrl(appliedQuery.trim(), projectId, nextType);
  };

  const clearFilters = () => {
    setQuery("");
    setAppliedQuery("");
    setProjectId(null);
    setType(null);
    applyUrl("", null, null);
  };

  const filtersActive = Boolean(appliedQuery || projectId || type);

  const emptyState = useMemo(() => {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-paper/70 p-8 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">
          No results
        </p>
        <p className="mt-3 font-serif text-2xl text-ink">
          Nothing matches your search.
        </p>
        <p className="mt-2 text-sm text-muted">
          Try fewer words or clear filters.
        </p>
      </div>
    );
  }, []);

  return (
    <section className="grid gap-6">
      <div className="rounded-2xl border border-line bg-paper/80 p-6 shadow-sm">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Search</p>
        <h1 className="mt-3 font-serif text-3xl text-ink">
          Find evidence fast
        </h1>
        <p className="mt-2 text-muted">
          Search across captures and filter by project or type.
        </p>
        <div className="mt-6">
          <SearchBar
            ref={inputRef}
            value={query}
            onChange={setQuery}
            onSubmit={handleSubmit}
            placeholder="Search notes, decisions, tasks, and quotes"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Select
            value={projectId ?? ALL_PROJECTS_VALUE}
            onValueChange={handleProjectChange}
            disabled={isProjectsLoading}
          >
            <SelectTrigger className="h-9 min-w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value={ALL_PROJECTS_VALUE}>All projects</SelectItem>
              {projects.map((project) => (
                <SelectItem key={project.id} value={project.id}>
                  {project.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={type ?? ALL_TYPES_VALUE}
            onValueChange={handleTypeChange}
          >
            <SelectTrigger className="h-9 min-w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="start">
              <SelectItem value={ALL_TYPES_VALUE}>All types</SelectItem>
              {typeOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {filtersActive ? (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      <CaptureList
        heading="Search results"
        query={appliedQuery}
        projectId={projectId ?? undefined}
        type={type ?? undefined}
        limit={25}
        emptyState={emptyState}
      />
    </section>
  );
}
