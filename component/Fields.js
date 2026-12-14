"use client";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export const cx = (...c) => c.filter(Boolean).join(" ");

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 outline-none transition focus:ring-4";
const inputState = (error) =>
  error
    ? "border-red-400 focus:border-red-500 focus:ring-red-500/10"
    : "border-slate-200 hover:border-slate-300 focus:border-[#042D62] focus:ring-[#042D62]/10";

export function CheckIcon({ className = "h-3.5 w-3.5", stroke = "currentColor" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

// ----------------------------------------------------------------- shell
export function FieldError({ children }) {
  return (
    <AnimatePresence initial={false}>
      {children ? (
        <motion.p
          key="err"
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden text-sm text-red-600"
        >
          {children}
        </motion.p>
      ) : null}
    </AnimatePresence>
  );
}

export function FieldShell({ index, label, hint, error, required = true, htmlFor, children }) {
  const Label = htmlFor ? "label" : "p";
  return (
    <div data-error={error ? "true" : undefined} className="space-y-2.5">
      <div>
        <Label htmlFor={htmlFor} className="block text-[15px] font-medium leading-snug text-slate-800">
          {index && <span className="mr-2 text-xs font-semibold text-[#042D62]/50">{index}</span>}
          {label}
          {!required && <span className="ml-1.5 text-xs font-normal text-slate-400">(optional)</span>}
        </Label>
        {hint && <p className="mt-1 text-sm leading-relaxed text-slate-500">{hint}</p>}
      </div>
      {children}
      <FieldError>{error}</FieldError>
    </div>
  );
}

// ------------------------------------------------------------- text input
export function TextField({ id, value, onChange, onBlur, error, type = "text", ...rest }) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      aria-invalid={!!error}
      className={cx(inputBase, inputState(error))}
      {...rest}
    />
  );
}

export function TextArea({ id, value, onChange, onBlur, error, maxLength = 2000, rows = 5, ...rest }) {
  return (
    <div className="relative">
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!error}
        className={cx(inputBase, inputState(error), "resize-y pb-7 leading-relaxed")}
        {...rest}
      />
      <span className="pointer-events-none absolute bottom-2.5 right-3.5 text-xs text-slate-400">
        {value.length}/{maxLength}
      </span>
    </div>
  );
}

// ------------------------------------------------------------ radio cards
export function RadioCards({ options, value, onChange }) {
  return (
    <div role="radiogroup" className="space-y-3">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <motion.button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            whileTap={{ scale: 0.985 }}
            className={cx(
              "flex w-full items-start gap-3 rounded-xl border bg-white px-4 py-3.5 text-left shadow-sm outline-none transition-colors focus-visible:ring-4 focus-visible:ring-[#042D62]/15",
              selected ? "border-[#042D62] ring-1 ring-[#042D62]" : "border-slate-200 hover:border-slate-300"
            )}
          >
            <span
              className={cx(
                "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors",
                selected ? "border-[#042D62] bg-[#042D62]" : "border-slate-300 bg-white"
              )}
            >
              <AnimatePresence>
                {selected && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="h-1.5 w-1.5 rounded-full bg-white"
                  />
                )}
              </AnimatePresence>
            </span>
            <span>
              <span className="block text-[15px] font-medium leading-snug text-slate-900">{o.label}</span>
              {o.description && <span className="mt-0.5 block text-sm text-slate-500">{o.description}</span>}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

// -------------------------------------------------------- checkbox cards
export function CheckboxCards({ options, value = [], onChange, max }) {
  const atMax = max != null && value.length >= max;
  const toggle = (v) => {
    if (value.includes(v)) onChange(value.filter((x) => x !== v));
    else if (!atMax) onChange([...value, v]);
  };
  return (
    <div className="space-y-2.5">
      <div role="group" className="grid gap-2.5 sm:grid-cols-2">
        {options.map((o) => {
          const selected = value.includes(o.value);
          const disabled = !selected && atMax;
          return (
            <motion.button
              key={o.value}
              type="button"
              role="checkbox"
              aria-checked={selected}
              aria-disabled={disabled}
              onClick={() => toggle(o.value)}
              whileTap={disabled ? undefined : { scale: 0.98 }}
              className={cx(
                "flex items-start gap-2.5 rounded-xl border bg-white px-3.5 py-3 text-left text-sm shadow-sm outline-none transition focus-visible:ring-4 focus-visible:ring-[#042D62]/15",
                selected ? "border-[#042D62] ring-1 ring-[#042D62]" : "border-slate-200 hover:border-slate-300",
                disabled && "cursor-not-allowed opacity-45"
              )}
            >
              <span
                className={cx(
                  "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors",
                  selected ? "border-[#042D62] bg-[#042D62]" : "border-slate-300 bg-white"
                )}
              >
                <AnimatePresence>
                  {selected && (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="text-white">
                      <CheckIcon className="h-3 w-3" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="font-medium leading-snug text-slate-800">{o.label}</span>
            </motion.button>
          );
        })}
      </div>
      {max != null && (
        <p className="text-xs text-slate-400">
          {value.length}/{max} selected
        </p>
      )}
    </div>
  );
}

// -------------------------------------------------------- single checkbox
export function Checkbox({ id, checked, onChange, error, children }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-3">
      <input id={id} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        className={cx(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition peer-focus-visible:ring-4 peer-focus-visible:ring-[#042D62]/15",
          checked ? "border-[#042D62] bg-[#042D62]" : error ? "border-red-400 bg-white" : "border-slate-300 bg-white"
        )}
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }} transition={{ duration: 0.2 }} />
        </svg>
      </span>
      <span className="text-sm leading-relaxed text-slate-700">{children}</span>
    </label>
  );
}

// ------------------------------------------------------- segmented toggle
export function Segmented({ options, value, onChange }) {
  const id = useId();
  return (
    <div role="radiogroup" className="relative inline-flex rounded-xl bg-slate-100 p-1">
      {options.map((o) => {
        const selected = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cx(
              "relative z-10 min-w-24 rounded-lg px-5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-[#042D62]/15",
              selected ? "text-[#042D62]" : "text-slate-500 hover:text-slate-700"
            )}
          >
            {selected && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-sm"
                transition={{ type: "spring", stiffness: 500, damping: 36 }}
              />
            )}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// --------------------------------------------------------------- dropdown
export function Dropdown({
  id,
  options,
  value,
  onChange,
  placeholder = "Select an option",
  searchable = false,
  error,
  buttonLabel, // optional (option) => string, to show a compact label on the button
  className,
}) {
  const reactId = useId();
  const listId = `${reactId}-list`;
  const wrapRef = useRef(null);
  const btnRef = useRef(null);
  const searchRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
  }, []);

  const openList = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const choose = (o) => {
    onChange(o.value);
    close();
    btnRef.current?.focus();
  };

  // click-outside
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) close();
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("touchstart", handler);
    };
  }, [open, close]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  const onKeyDown = (e) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      close();
      btnRef.current?.focus();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      const n = filtered.length;
      if (n) setActive((i) => (e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n));
    } else if (e.key === "Enter" && open) {
      e.preventDefault(); // don't submit the surrounding form
      const o = filtered[active];
      if (o) choose(o);
    }
  };

  return (
    <div ref={wrapRef} className={cx("relative", className)} onKeyDown={onKeyDown}>
      <button
        ref={btnRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={!!error}
        onClick={() => (open ? close() : openList())}
        className={cx(
          inputBase,
          inputState(error),
          "flex items-center justify-between gap-2 text-left",
          open && !error && "border-[#042D62] ring-4 ring-[#042D62]/10"
        )}
      >
        <span className={cx("truncate", !selected && "text-slate-400")}>
          {selected ? (buttonLabel ? buttonLabel(selected) : selected.label) : placeholder}
        </span>
        <motion.svg animate={{ rotate: open ? 180 : 0 }} viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 7.5l5 5 5-5" />
        </motion.svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="absolute z-40 mt-2 w-full min-w-56 origin-top overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
          >
            {searchable && (
              <div className="border-b border-slate-100 p-2">
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  placeholder="Search…"
                  className="w-full rounded-lg bg-slate-50 px-3 py-2 text-sm outline-none placeholder:text-slate-400"
                />
              </div>
            )}
            <ul id={listId} role="listbox" className="max-h-60 overflow-auto py-1.5">
              {filtered.length === 0 && <li className="px-4 py-3 text-sm text-slate-400">No matches</li>}
              {filtered.map((o, i) => {
                const isSel = o.value === value;
                return (
                  <li
                    key={o.value}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={isSel}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(o)}
                    className={cx(
                      "flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-[15px]",
                      i === active ? "bg-slate-50" : "",
                      isSel ? "font-medium text-[#042D62]" : "text-slate-700"
                    )}
                  >
                    <span>{o.label}</span>
                    {isSel && <CheckIcon className="h-4 w-4 shrink-0 text-[#042D62]" />}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}