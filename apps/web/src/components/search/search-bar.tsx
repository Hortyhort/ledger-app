"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  className?: string;
};

const SearchBar = React.forwardRef<HTMLInputElement, SearchBarProps>(
  ({ value, onChange, onSubmit, placeholder, className }, ref) => {
    return (
      <form
        className={cn("w-full", className)}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Input
          ref={ref}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder ?? "Search your captures"}
          className="h-12 rounded-2xl px-4 text-base"
          autoFocus
        />
      </form>
    );
  }
);
SearchBar.displayName = "SearchBar";

export { SearchBar };
