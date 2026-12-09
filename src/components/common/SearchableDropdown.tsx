"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";

export interface DropdownOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

interface SearchableDropdownProps {
  options: readonly DropdownOption[];
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  isLoading?: boolean;
  clearable?: boolean;
  allowCustomValue?: boolean;
  customOptionPrefix?: string;
  error?: boolean;
  leadingIcon?: ReactNode;
  id?: string;
  name?: string;
  className?: string;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
  maxHeight: number;
}

export default function SearchableDropdown({
  options,
  value = "",
  onChange,
  placeholder = "-- เลือกรายการ --",
  searchPlaceholder = "พิมพ์เพื่อค้นหา...",
  emptyMessage = "ไม่พบรายการที่ค้นหา",
  disabled = false,
  isLoading = false,
  clearable = true,
  allowCustomValue = false,
  customOptionPrefix = "เพิ่มรายการใหม่",
  error = false,
  leadingIcon,
  id,
  name,
  className = "",
}: SearchableDropdownProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const listboxId = `${triggerId}-listbox`;

  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const normalizedValue = value ?? "";

  const selectedOption = useMemo(() => {
    if (!normalizedValue) return null;
    const found = options.find((opt) => opt.value === normalizedValue);
    if (found) return found;
    return allowCustomValue
      ? { value: normalizedValue, label: normalizedValue }
      : null;
  }, [options, normalizedValue, allowCustomValue]);

  const filteredOptions = useMemo(() => {
    const term = searchQuery.trim().toLocaleLowerCase("th-TH");
    if (!term) return options;

    return options.filter(
      (opt) =>
        opt.label.toLocaleLowerCase("th-TH").includes(term) ||
        (opt.description &&
          opt.description.toLocaleLowerCase("th-TH").includes(term)),
    );
  }, [options, searchQuery]);

  const trimmedQuery = searchQuery.trim();
  const showCustomOption = useMemo(() => {
    if (!allowCustomValue || !trimmedQuery) return false;
    const lower = trimmedQuery.toLocaleLowerCase("th-TH");
    return !options.some(
      (opt) =>
        opt.value.toLocaleLowerCase("th-TH") === lower ||
        opt.label.toLocaleLowerCase("th-TH") === lower,
    );
  }, [allowCustomValue, trimmedQuery, options]);

  const updateMenuPosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const rect = triggerEl.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const spaceBelow = viewportHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    const openUpward = spaceBelow < 240 && spaceAbove > spaceBelow;
    const availableSpace = openUpward ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(160, Math.min(280, availableSpace - 56));
    const width = Math.min(Math.max(rect.width, 240), viewportWidth - 24);
    const left = Math.min(
      Math.max(12, rect.left),
      Math.max(12, viewportWidth - width - 12),
    );

    setMenuPos({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left,
      width,
      openUpward,
      maxHeight,
    });
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    setSearchQuery("");
    setHighlightedIndex(0);
  }, []);

  const openMenu = useCallback(() => {
    if (disabled || isLoading) return;
    updateMenuPosition();
    setSearchQuery("");
    const currentIdx = options.findIndex(
      (opt) => opt.value === normalizedValue,
    );
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
    setIsOpen(true);
  }, [disabled, isLoading, options, updateMenuPosition, normalizedValue]);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleReposition = () => updateMenuPosition();

    const handleOutsideMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu();
    };

    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    document.addEventListener("mousedown", handleOutsideMouseDown, true);
    document.addEventListener("keydown", handleEscape, true);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      document.removeEventListener("mousedown", handleOutsideMouseDown, true);
      document.removeEventListener("keydown", handleEscape, true);
    };
  }, [isOpen, updateMenuPosition, closeMenu]);

  const handleSelectValue = (selectedVal: string) => {
    onChange(selectedVal);
    closeMenu();
    triggerRef.current?.focus();
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      if (filteredOptions.length === 0) return;
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev + 1 < filteredOptions.length ? prev + 1 : 0,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      if (filteredOptions.length === 0) return;
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev - 1 >= 0 ? prev - 1 : filteredOptions.length - 1,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target && !target.disabled) {
        handleSelectValue(target.value);
      } else if (showCustomOption) {
        handleSelectValue(trimmedQuery);
      }
    }
  };

  const canClear =
    clearable && !disabled && !isLoading && Boolean(normalizedValue);

  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      {name && <input type="hidden" name={name} value={normalizedValue} />}

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        disabled={disabled || isLoading}
        onClick={() => (isOpen ? closeMenu() : openMenu())}
        className={`flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border bg-white px-3.5 text-left text-sm transition outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 ${
          error
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
            : isOpen
              ? "border-blue-500 ring-4 ring-blue-500/15 dark:border-blue-400"
              : "border-slate-200 hover:border-slate-300 focus:border-blue-500 focus:ring-blue-500/10 dark:border-slate-700 dark:hover:border-slate-600"
        }`}
      >
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {leadingIcon && <span className="shrink-0">{leadingIcon}</span>}

          <span
            className={`block min-w-0 flex-1 truncate ${
              selectedOption
                ? "font-medium text-slate-900 dark:text-white"
                : "text-slate-400 dark:text-slate-500"
            }`}
          >
            {isLoading
              ? "กำลังโหลดรายการ..."
              : (selectedOption?.label ?? placeholder)}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {canClear && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="ล้างค่าที่เลือก"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="flex h-5 w-5 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
            >
              <X size={13} />
            </span>
          )}

          <ChevronDown
            size={16}
            className={`text-slate-400 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-blue-600 dark:text-blue-400" : ""
            }`}
          />
        </span>
      </button>

      {/* Portal Dropdown Panel */}
      {isOpen &&
        menuPos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            onMouseDown={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              top: menuPos.openUpward ? undefined : menuPos.top,
              bottom: menuPos.openUpward
                ? window.innerHeight - menuPos.top
                : undefined,
              left: menuPos.left,
              width: menuPos.width,
            }}
            className="z-[100000] overflow-hidden rounded-2xl border border-slate-200/95 bg-white shadow-2xl ring-1 shadow-slate-900/20 ring-black/5 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/60"
          >
            {/* Top Gradient Accent */}
            <div className="h-1 w-full bg-linear-to-r from-blue-600 via-indigo-500 to-teal-500" />

            {/* Search Input Box */}
            <div className="border-b border-slate-100 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950/70">
              <div className="relative flex items-center">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 text-blue-500"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={searchPlaceholder}
                  className="h-9.5 w-full rounded-xl border border-slate-200 bg-white pr-8 pl-9 text-xs font-medium text-slate-900 transition outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setHighlightedIndex(0);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="ล้างคำค้นหา"
                    className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Options List */}
            <ul
              id={listboxId}
              role="listbox"
              style={{ maxHeight: menuPos.maxHeight }}
              className="scrollbar-thin overflow-y-auto overscroll-contain p-1.5"
            >
              {filteredOptions.length === 0 && !showCustomOption ? (
                <li className="px-3 py-6 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
                  {emptyMessage}
                </li>
              ) : (
                <>
                  {filteredOptions.map((option, index) => {
                    const isSelected = option.value === normalizedValue;
                    const isHighlighted = index === highlightedIndex;

                    return (
                      <li
                        key={option.value}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        onClick={() => {
                          if (!option.disabled) {
                            handleSelectValue(option.value);
                          }
                        }}
                        className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs transition-colors ${
                          option.disabled
                            ? "cursor-not-allowed opacity-45"
                            : isSelected
                              ? "bg-linear-to-r from-blue-50 to-indigo-50/90 font-bold text-blue-800 dark:from-blue-500/15 dark:to-indigo-500/15 dark:text-blue-300"
                              : isHighlighted
                                ? "bg-slate-100 font-medium text-slate-900 dark:bg-slate-800 dark:text-white"
                                : "font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/60"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate">{option.label}</p>
                          {option.description && (
                            <p className="mt-0.5 truncate text-[11px] font-normal text-slate-400">
                              {option.description}
                            </p>
                          )}
                        </div>

                        {isSelected && (
                          <Check
                            size={15}
                            className="shrink-0 text-blue-600 dark:text-blue-400"
                          />
                        )}
                      </li>
                    );
                  })}

                  {showCustomOption && (
                    <li
                      role="option"
                      aria-selected={false}
                      onClick={() => handleSelectValue(trimmedQuery)}
                      className="mt-1 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-teal-400 bg-teal-50/85 px-3 py-2.5 text-xs font-bold text-teal-800 transition hover:bg-teal-100 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-300"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Plus size={15} className="shrink-0 text-teal-600" />
                        <span className="truncate">
                          {customOptionPrefix}: &ldquo;{trimmedQuery}&rdquo;
                        </span>
                      </span>
                      <span className="font-mono shrink-0 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-slate-800 dark:text-teal-300">
                        Enter
                      </span>
                    </li>
                  )}
                </>
              )}
            </ul>
          </div>,
          document.body,
        )}
    </div>
  );
}
