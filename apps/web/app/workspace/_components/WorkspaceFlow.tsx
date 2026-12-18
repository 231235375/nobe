"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconChevronRight } from "@tabler/icons-react";

/** Shared visual primitives for tools rendered inside the Nobe workspace shell. */
export const workspaceFlowPanelClassName =
  "rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-white/10 dark:bg-[#102235]";

export function WorkspaceFlowHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-white/10">
      <div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </header>
  );
}

export function WorkspaceFlowPanel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`${workspaceFlowPanelClassName} ${className}`}>{children}</section>;
}

type DropdownOption<T extends string | number> = { value: T; label: string };

export function WorkspaceFlowSelect<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && !containerRef.current?.contains(target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutside, true);
    document.addEventListener("touchstart", closeOnOutside, true);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside, true);
      document.removeEventListener("touchstart", closeOnOutside, true);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative mt-2">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm transition hover:border-violet-300 dark:border-white/10 dark:bg-[#102235]"
      >
        <span>{selected?.label}</span>
        <IconChevronRight className={`size-4 rotate-90 text-slate-400 transition ${open ? "-rotate-90" : ""}`} />
      </button>
      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-[#102235]"
        >
          {options.map((option) => (
            <button
              key={String(option.value)}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition ${
                option.value === value
                  ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-400/10 dark:text-violet-300"
                  : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5"
              }`}
            >
              <span>{option.label}</span>
              {option.value === value && <span className="text-violet-600 dark:text-violet-300">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
