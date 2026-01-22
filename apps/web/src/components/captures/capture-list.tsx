"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Capture, CaptureType } from "@ledger/shared";

import { CaptureItem } from "@/components/captures/capture-item";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, ApiError } from "@/lib/api-client";

const typeLabels: Record<CaptureType, string> = {
  note: "Note",
  decision: "Decision",
  task: "Task",
  quote: "Quote"
};

type CaptureListResponse = {
  items: Capture[];
  nextCursor: string | null;
};

type CapturePatch = {
  type?: CaptureType;
  title?: string;
  projectId?: string | null;
};

type CaptureListProps = {
  projectId?: string;
  type?: CaptureType;
  query?: string;
  limit?: number;
  heading?: string;
  emptyState?: ReactNode;
};

export function CaptureList({
  projectId,
  type,
  query,
  limit = 25,
  heading,
  emptyState
}: CaptureListProps) {
  const [items, setItems] = useState<Capture[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const { toast } = useToast();
  const itemsRef = useRef<Capture[]>([]);
  const filtersKeyRef = useRef("");
  const normalizedQuery = query?.trim() ?? "";
  const filtersKey = useMemo(() => {
    return JSON.stringify({
      projectId: projectId ?? null,
      type: type ?? null,
      query: normalizedQuery || null,
      limit
    });
  }, [limit, normalizedQuery, projectId, type]);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const buildQueryString = useCallback(
    (cursor?: string) => {
      const params = new URLSearchParams();
      if (projectId) {
        params.set("projectId", projectId);
      }
      if (type) {
        params.set("type", type);
      }
      if (normalizedQuery) {
        params.set("q", normalizedQuery);
      }
      params.set("limit", String(limit));
      if (cursor) {
        params.set("cursor", cursor);
      }
      const queryString = params.toString();
      return queryString ? `?${queryString}` : "";
    },
    [limit, normalizedQuery, projectId, type]
  );

  const fetchCaptures = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    setNextCursor(null);
    setItems([]);

    try {
      const queryString = buildQueryString();
      const activeKey = filtersKeyRef.current;
      const data = await apiFetch<CaptureListResponse>(
        `/api/captures${queryString}`
      );

      if (filtersKeyRef.current !== activeKey) {
        return;
      }

      setItems(data.items);
      setNextCursor(data.nextCursor);
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to load captures.";
      setErrorMessage(message);
      toast({
        title: "Failed to load captures",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [buildQueryString, toast]);

  useEffect(() => {
    filtersKeyRef.current = filtersKey;
    fetchCaptures();
  }, [fetchCaptures, filtersKey]);

  const handleUpdate = useCallback(
    async (id: string, patch: CapturePatch) => {
      const previousItem = itemsRef.current.find((item) => item.id === id);

      if (!previousItem) {
        return false;
      }

      setItems((current) =>
        current.flatMap((item) => {
          if (item.id !== id) {
            return [item];
          }
          const nextItem = { ...item, ...patch };
          return matchesFilters(nextItem, {
            projectId,
            type,
            query: normalizedQuery
          })
            ? [nextItem]
            : [];
        })
      );

      try {
        const updated = await apiFetch<Capture>(`/api/captures/${id}`, {
          method: "PATCH",
          body: JSON.stringify(patch)
        });
        setItems((current) =>
          current.flatMap((item) => {
            if (item.id !== id) {
              return [item];
            }
            return matchesFilters(updated, {
              projectId,
              type,
              query: normalizedQuery
            })
              ? [updated]
              : [];
          })
        );
        const isProjectOnly =
          patch.projectId !== undefined &&
          patch.title === undefined &&
          patch.type === undefined;
        if (!isProjectOnly) {
          toast({
            title: "Saved",
            description: "Capture updated."
          });
        }
        return true;
      } catch (error) {
        setItems((current) =>
          restoreCapture(current, previousItem, {
            projectId,
            type,
            query: normalizedQuery
          })
        );
        const message =
          error instanceof ApiError
            ? error.message
            : "Unable to update capture.";
        toast({
          title: "Update failed",
          description: message,
          variant: "destructive"
        });
        return false;
      }
    },
    [normalizedQuery, projectId, toast, type]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const previous = itemsRef.current;
      setItems((current) => current.filter((item) => item.id !== id));

      try {
        await apiFetch<{ ok: true }>(`/api/captures/${id}`, {
          method: "DELETE"
        });
        toast({
          title: "Capture deleted"
        });
        return true;
      } catch (error) {
        setItems(previous);
        const message =
          error instanceof ApiError
            ? error.message
            : "Unable to delete capture.";
        toast({
          title: "Delete failed",
          description: message,
          variant: "destructive"
        });
        return false;
      }
    },
    [toast]
  );

  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || isLoadingMore) {
      return;
    }

    setIsLoadingMore(true);
    try {
      const queryString = buildQueryString(nextCursor);
      const activeKey = filtersKeyRef.current;
      const data = await apiFetch<CaptureListResponse>(
        `/api/captures${queryString}`
      );

      if (filtersKeyRef.current !== activeKey) {
        return;
      }

      setItems((current) => mergeCaptures(current, data.items));
      setNextCursor(data.nextCursor);
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Unable to load more.";
      toast({
        title: "Load more failed",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsLoadingMore(false);
    }
  }, [buildQueryString, isLoadingMore, nextCursor, toast]);

  const emptyStateNode = useMemo(() => {
    if (isLoading || errorMessage) {
      return null;
    }

    if (items.length > 0) {
      return null;
    }

    if (emptyState) {
      return emptyState;
    }

    if (projectId) {
      return (
        <div className="rounded-2xl border border-dashed border-line bg-paper/70 p-8 text-center">
          <p className="text-sm uppercase tracking-[0.2em] text-muted">
            No captures
          </p>
          <p className="mt-3 font-serif text-2xl text-ink">
            Nothing assigned yet.
          </p>
          <p className="mt-2 text-sm text-muted">
            Assign captures from the inbox.
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-dashed border-line bg-paper/70 p-8 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">
          Inbox empty
        </p>
        <p className="mt-3 font-serif text-2xl text-ink">
          Your inbox is empty.
        </p>
        <p className="mt-2 text-sm text-muted">
          Save something from the web.
        </p>
      </div>
    );
  }, [emptyState, errorMessage, isLoading, items.length, projectId]);

  const headingLabel =
    heading ?? (projectId ? "Project captures" : "Latest captures");

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted">
            {headingLabel}
          </p>
          <p className="text-lg font-semibold text-ink">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        <div className="hidden text-xs uppercase tracking-[0.2em] text-muted sm:block">
          {Object.values(typeLabels).join(" / ")}
        </div>
      </div>

      {isLoading ? <CaptureListSkeleton /> : null}
      {errorMessage ? (
        <div className="rounded-2xl border border-line bg-paper/70 p-5 text-sm text-muted">
          {errorMessage}
        </div>
      ) : null}
      {emptyStateNode}

      <div className="grid gap-4">
        {items.map((capture, index) => (
          <CaptureItem
            key={capture.id}
            capture={capture}
            index={index}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {nextCursor ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

function CaptureListSkeleton() {
  return (
    <div className="grid gap-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={`skeleton-${index}`}
          className="rounded-2xl border border-line bg-paper/70 p-5 shadow-sm"
        >
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-7 w-24 rounded-full bg-line/70" />
              <div className="h-3 w-28 rounded-full bg-line/60" />
            </div>
            <div className="h-5 w-3/4 rounded-full bg-line/60" />
            <div className="h-4 w-full rounded-full bg-line/50" />
            <div className="h-4 w-2/3 rounded-full bg-line/50" />
          </div>
        </div>
      ))}
    </div>
  );
}

function matchesFilters(
  item: Capture,
  filters: { projectId?: string; type?: CaptureType; query?: string }
) {
  if (filters.projectId && item.projectId !== filters.projectId) {
    return false;
  }

  if (filters.type && item.type !== filters.type) {
    return false;
  }

  const query = filters.query?.trim();
  if (query) {
    const normalized = query.toLowerCase();
    const inTitle = item.title.toLowerCase().includes(normalized);
    const inContent = item.contentText.toLowerCase().includes(normalized);
    if (!inTitle && !inContent) {
      return false;
    }
  }

  return true;
}

function mergeCaptures(existing: Capture[], next: Capture[]) {
  const seen = new Set(existing.map((item) => item.id));
  const merged = [...existing];
  for (const item of next) {
    if (!seen.has(item.id)) {
      merged.push(item);
      seen.add(item.id);
    }
  }
  return merged;
}

function restoreCapture(
  current: Capture[],
  previous: Capture,
  filters: { projectId?: string; type?: CaptureType; query?: string }
) {
  if (!matchesFilters(previous, filters)) {
    return current;
  }

  const existingIndex = current.findIndex((item) => item.id === previous.id);
  if (existingIndex >= 0) {
    return current.map((item) => (item.id === previous.id ? previous : item));
  }

  return [previous, ...current];
}
