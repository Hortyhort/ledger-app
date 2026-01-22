"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { Capture, CaptureType } from "@ledger/shared";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ProjectSelect } from "@/components/projects/project-select";

const typeLabels: Record<CaptureType, string> = {
  note: "Note",
  decision: "Decision",
  task: "Task",
  quote: "Quote"
};

const typeStyles: Record<CaptureType, string> = {
  note: "border-accent/30 bg-accentSoft text-accent",
  decision: "border-[#e4cfb5] bg-[#f3e6d2] text-[#5b3f26]",
  task: "border-[#c9dbe8] bg-[#e4eef6] text-[#2c4c6a]",
  quote: "border-[#e2d2b9] bg-[#efe7d5] text-[#6a4a2c]"
};

type CapturePatch = {
  type?: CaptureType;
  title?: string;
  projectId?: string | null;
};

type CaptureItemProps = {
  capture: Capture;
  index: number;
  onUpdate: (id: string, patch: CapturePatch) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
};

export function CaptureItem({
  capture,
  index,
  onUpdate,
  onDelete
}: CaptureItemProps) {
  const { toast } = useToast();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(capture.title);
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [isSavingType, setIsSavingType] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [titleError, setTitleError] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const saveInFlightRef = useRef(false);

  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [isEditingTitle]);

  const snippet = useMemo(() => {
    const trimmed = capture.contentText.trim();
    if (trimmed.length <= 180) {
      return trimmed;
    }
    return `${trimmed.slice(0, 180)}...`;
  }, [capture.contentText]);

  const relativeTime = useMemo(() => {
    return formatRelativeTime(capture.createdAt);
  }, [capture.createdAt]);

  const metaParts = useMemo(() => {
    const parts = [] as string[];
    if (capture.sourceDomain) {
      parts.push(capture.sourceDomain);
    }
    parts.push(relativeTime);
    return parts.join(" / ");
  }, [capture.sourceDomain, relativeTime]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(capture.contentText);
      toast({
        title: "Copied",
        description: "Capture copied to clipboard."
      });
    } catch {
      toast({
        title: "Copy failed",
        description: "Unable to access clipboard.",
        variant: "destructive"
      });
    }
  };

  const handleTypeChange = async (value: string) => {
    if (value === capture.type) {
      return;
    }

    setIsSavingType(true);
    await onUpdate(capture.id, { type: value as CaptureType });
    setIsSavingType(false);
  };

  const startEditing = () => {
    setDraftTitle(capture.title);
    setTitleError(null);
    setIsEditingTitle(true);
  };

  const cancelEditing = () => {
    setDraftTitle(capture.title);
    setTitleError(null);
    setIsEditingTitle(false);
  };

  const saveTitle = async () => {
    if (saveInFlightRef.current) {
      return;
    }

    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setTitleError("Add a short title before saving.");
      return;
    }

    if (trimmed === capture.title) {
      setIsEditingTitle(false);
      setTitleError(null);
      return;
    }

    saveInFlightRef.current = true;
    setIsSavingTitle(true);
    const success = await onUpdate(capture.id, { title: trimmed });
    setIsSavingTitle(false);
    saveInFlightRef.current = false;
    if (success) {
      setIsEditingTitle(false);
      setTitleError(null);
    }
  };

  const handleTitleBlur = () => {
    if (!isSavingTitle && !saveInFlightRef.current) {
      const trimmed = draftTitle.trim();
      if (trimmed === capture.title) {
        setIsEditingTitle(false);
        setTitleError(null);
        return;
      }
      saveTitle();
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const success = await onDelete(capture.id);
    setIsDeleting(false);
    return success;
  };

  const handleProjectChange = async (projectId: string | null) => {
    await onUpdate(capture.id, { projectId });
  };

  return (
    <article
      className="animate-in rounded-2xl border border-line bg-paper/80 p-5 shadow-sm transition fade-in-0 slide-in-from-bottom-2 hover:border-accent/40"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <Select
              value={capture.type}
              onValueChange={handleTypeChange}
              disabled={isSavingType}
            >
              <SelectTrigger className={typeStyles[capture.type]}>
                <SelectValue aria-label={typeLabels[capture.type]} />
              </SelectTrigger>
              <SelectContent align="start">
                {Object.entries(typeLabels).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {metaParts ? (
              <span className="text-xs tracking-[0.08em] text-muted">
                {metaParts}
              </span>
            ) : null}
            <ProjectSelect
              value={capture.projectId}
              onChange={handleProjectChange}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isEditingTitle ? (
              <div className="flex w-full flex-wrap items-center gap-2">
                <Input
                  ref={titleInputRef}
                  value={draftTitle}
                  onChange={(event) => {
                    setDraftTitle(event.target.value);
                    if (titleError) {
                      setTitleError(null);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      saveTitle();
                    }
                    if (event.key === "Escape") {
                      event.preventDefault();
                      cancelEditing();
                    }
                  }}
                  onBlur={handleTitleBlur}
                  className="min-w-[220px] flex-1"
                  aria-label="Edit capture title"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="accent"
                    onClick={saveTitle}
                    disabled={isSavingTitle}
                  >
                    Save
                  </Button>
                  <Button size="sm" variant="ghost" onClick={cancelEditing}>
                    Cancel
                  </Button>
                </div>
                {titleError ? (
                  <p className="w-full text-xs text-rose-500">{titleError}</p>
                ) : null}
              </div>
            ) : (
              <>
                {capture.url ? (
                  <a
                    href={capture.url}
                    target="_blank"
                    rel="noreferrer"
                    className="break-words text-lg font-semibold text-ink transition hover:text-accent"
                  >
                    {capture.title}
                  </a>
                ) : (
                  <p className="break-words text-lg font-semibold text-ink">
                    {capture.title}
                  </p>
                )}
                <Button size="sm" variant="ghost" onClick={startEditing}>
                  Edit
                </Button>
              </>
            )}
          </div>

          <p className="mt-2 text-sm text-muted">{snippet}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end">
          <Button size="sm" variant="ghost" onClick={handleCopy}>
            Copy
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" disabled={isDeleting}>
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete capture?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the capture from your inbox and cannot be
                  undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} disabled={isDeleting}>
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </article>
  );
}

function formatRelativeTime(iso: string) {
  const date = new Date(iso).getTime();
  if (Number.isNaN(date)) {
    return "just now";
  }

  const seconds = Math.round((Date.now() - date) / 1000);

  if (seconds < 60) {
    return "just now";
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days}d ago`;
  }

  const weeks = Math.floor(days / 7);
  if (weeks < 5) {
    return `${weeks}w ago`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return `${months}mo ago`;
  }

  const years = Math.floor(days / 365);
  return `${years}y ago`;
}
