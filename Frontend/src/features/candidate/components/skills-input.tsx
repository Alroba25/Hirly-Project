"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/utils/cn";
import { getSkillSuggestions } from "../constants/skills-catalog";

export interface SkillsInputProps {
  value: string[];
  onChange: (skills: string[]) => void;
  error?: string;
  disabled?: boolean;
  maxSkills?: number;
  maxSkillLength?: number;
}

export function SkillsInput({
  value,
  onChange,
  error,
  disabled = false,
  maxSkills = 50,
  maxSkillLength = 50,
}: SkillsInputProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const isInputDisabled = disabled || value.length >= maxSkills;

  const suggestions = useMemo(() => {
    if (isInputDisabled) return [];
    return getSkillSuggestions(draft, value);
  }, [draft, isInputDisabled, value]);

  const showDropdown =
    isDropdownOpen && !isInputDisabled && suggestions.length > 0;
  const activeHighlightedIndex =
    highlightedIndex >= 0 && highlightedIndex < suggestions.length
      ? highlightedIndex
      : -1;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  const addSkillsFromInput = (raw: string) => {
    const candidates = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    if (candidates.length === 0) return;

    const existingKeys = new Set(
      value.map((skill) => skill.trim().toLowerCase()),
    );
    const nextSkills = [...value];

    for (const candidate of candidates) {
      if (candidate.length > maxSkillLength) {
        setLocalError(
          `Each skill must not exceed ${maxSkillLength} characters.`,
        );
        return;
      }

      const key = candidate.toLowerCase();
      if (existingKeys.has(key)) {
        continue;
      }

      if (nextSkills.length >= maxSkills) {
        setLocalError(`You can add up to ${maxSkills} skills.`);
        break;
      }

      existingKeys.add(key);
      nextSkills.push(candidate);
    }

    setLocalError(null);
    if (nextSkills.length !== value.length) {
      onChange(nextSkills);
    }
    setDraft("");
    setIsDropdownOpen(false);
    setHighlightedIndex(-1);
  };

  const selectSuggestion = (skill: string) => {
    addSkillsFromInput(skill);
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (suggestions.length > 0) {
        event.preventDefault();
        setIsDropdownOpen(true);
        setHighlightedIndex((prev) =>
          prev < suggestions.length - 1 ? prev + 1 : 0,
        );
      }
      return;
    }

    if (event.key === "ArrowUp") {
      if (suggestions.length > 0) {
        event.preventDefault();
        setIsDropdownOpen(true);
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : suggestions.length - 1,
        );
      }
      return;
    }

    if (event.key === "Escape") {
      if (showDropdown) {
        event.preventDefault();
        setIsDropdownOpen(false);
        setHighlightedIndex(-1);
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (showDropdown && activeHighlightedIndex >= 0) {
        const selected = suggestions[activeHighlightedIndex];
        if (selected) {
          selectSuggestion(selected);
          return;
        }
      }
      addSkillsFromInput(draft);
      return;
    }

    if (event.key === ",") {
      event.preventDefault();
      addSkillsFromInput(draft);
    }
  };

  const removeSkill = (skillToRemove: string) => {
    onChange(value.filter((item) => item !== skillToRemove));
    setLocalError(null);
  };

  const displayError = localError ?? error;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-ink">
          Skills <span className="text-danger">*</span>
        </label>
        <span className="font-mono text-[11px] text-ink-muted">
          {value.length} / {maxSkills}
        </span>
      </div>

      <div className="flex gap-2">
        <div ref={containerRef} className="relative flex-1">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={listboxId}
            aria-activedescendant={
              showDropdown && activeHighlightedIndex >= 0
                ? `${listboxId}-option-${activeHighlightedIndex}`
                : undefined
            }
            value={draft}
            disabled={isInputDisabled}
            onFocus={() => {
              if (draft.trim().length > 0) {
                setIsDropdownOpen(true);
              }
            }}
            onBlur={() => {
              setIsDropdownOpen(false);
              setHighlightedIndex(-1);
            }}
            onChange={(event) => {
              const nextValue = event.target.value;
              setDraft(nextValue);
              setHighlightedIndex(-1);
              setIsDropdownOpen(nextValue.trim().length > 0);
              if (localError) setLocalError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a skill (e.g. TypeScript, React, Node.js) and press Enter"
            aria-invalid={Boolean(displayError)}
            className={cn(
              "h-11 w-full rounded-xl border bg-surface px-3.5 text-sm text-ink placeholder:text-ink-muted/80",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 focus-visible:border-brand",
              "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted",
              displayError
                ? "border-danger focus-visible:border-danger focus-visible:ring-danger/20"
                : "border-line hover:border-line-strong",
            )}
          />

          {showDropdown ? (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Skill suggestions"
              className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow-elevated)]"
            >
              {suggestions.map((suggestion, index) => {
                const isHighlighted = index === activeHighlightedIndex;

                return (
                  <li
                    key={suggestion}
                    id={`${listboxId}-option-${index}`}
                    role="option"
                    aria-selected={isHighlighted}
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        selectSuggestion(suggestion);
                      }}
                      onMouseEnter={() => setHighlightedIndex(index)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                        isHighlighted
                          ? "bg-brand-soft font-medium text-brand"
                          : "text-ink hover:bg-brand-soft/70 hover:text-brand",
                      )}
                    >
                      <span className="truncate">{suggestion}</span>
                      <Plus
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-opacity",
                          isHighlighted
                            ? "text-brand opacity-100"
                            : "text-ink-muted opacity-60",
                        )}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isInputDisabled || !draft.trim()}
          onClick={() => addSkillsFromInput(draft)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Add
        </Button>
      </div>

      {value.length > 0 ? (
        <div
          className="flex flex-wrap gap-2 rounded-xl border border-line bg-surface-subtle/60 p-3"
          aria-label="Selected skills"
        >
          {value.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-border/80 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand"
            >
              <span>{skill}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeSkill(skill)}
                aria-label={`Remove ${skill}`}
                className="rounded-full p-0.5 text-brand/75 transition-colors hover:bg-brand/15 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:pointer-events-none"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-ink-muted">
          Add at least 1 skill. Choose from suggestions, press{" "}
          <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px]">
            Enter
          </kbd>
          , or separate multiple skills with commas.
        </p>
      )}

      {displayError ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {displayError}
        </p>
      ) : null}
    </div>
  );
}
