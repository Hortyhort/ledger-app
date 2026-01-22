"use client";

import { useMemo, useState } from "react";

import type { Project } from "@ledger/shared";

import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, ApiError } from "@/lib/api-client";
import { useProjects } from "@/lib/projects-store";

const NEW_PROJECT_VALUE = "__new_project__";
const NO_PROJECT_VALUE = "__no_project__";

type ProjectSelectProps = {
  value: string | null | undefined;
  onChange: (projectId: string | null) => Promise<void> | void;
};

type CreateProjectResponse = Project;

type CreateProjectBody = {
  name: string;
};

export function ProjectSelect({ value, onChange }: ProjectSelectProps) {
  const { projects, addOptimistic, isLoading } = useProjects();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  const selectedLabel = useMemo(() => {
    if (!value) {
      return "No project";
    }
    const match = projects.find((project) => project.id === value);
    if (match) {
      return match.name;
    }
    return isLoading ? "Loading..." : "Unknown";
  }, [isLoading, projects, value]);

  const handleSelectChange = async (nextValue: string) => {
    if (nextValue === NEW_PROJECT_VALUE) {
      setDialogOpen(true);
      return;
    }

    const currentValue = value ?? NO_PROJECT_VALUE;
    if (nextValue === currentValue) {
      return;
    }

    const projectId = nextValue === NO_PROJECT_VALUE ? null : nextValue;
    setIsAssigning(true);
    try {
      await Promise.resolve(onChange(projectId));
    } catch {
      // assignment failures are surfaced elsewhere
    } finally {
      setIsAssigning(false);
    }
  };

  const handleCreateProject = async () => {
    const trimmed = projectName.trim();
    if (!trimmed) {
      toast({
        title: "Project name required",
        description: "Give the project a short name.",
        variant: "destructive"
      });
      return;
    }

    setIsCreating(true);
    try {
      const created = await apiFetch<CreateProjectResponse>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name: trimmed } satisfies CreateProjectBody)
      });
      addOptimistic(created);
      setProjectName("");
      setDialogOpen(false);
      setIsAssigning(true);
      try {
        await Promise.resolve(onChange(created.id));
      } finally {
        setIsAssigning(false);
      }
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to create project.";
      toast({
        title: "Project not created",
        description: message,
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDialogChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setProjectName("");
    }
  };

  return (
    <>
      <Select
        value={value ?? NO_PROJECT_VALUE}
        onValueChange={handleSelectChange}
        disabled={isAssigning}
      >
        <SelectTrigger className="max-w-[220px]">
          <SelectValue aria-label={selectedLabel}>{selectedLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start">
          <SelectItem value={NO_PROJECT_VALUE}>No project</SelectItem>
          {projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              {project.name}
            </SelectItem>
          ))}
          <SelectSeparator />
          <SelectItem value={NEW_PROJECT_VALUE}>Create project...</SelectItem>
        </SelectContent>
      </Select>

      <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create project</DialogTitle>
            <DialogDescription>
              Keep captures grouped by outcome or initiative.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Input
              placeholder="Project name"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleCreateProject();
                }
              }}
              maxLength={100}
            />
          </div>
          <DialogFooter>
            <DialogCloseButton disabled={isCreating}>Cancel</DialogCloseButton>
            <Button
              variant="accent"
              disabled={isCreating}
              onClick={handleCreateProject}
            >
              {isCreating ? "Creating..." : "Create project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
