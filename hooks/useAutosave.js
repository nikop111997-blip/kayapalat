"use client";
// hooks/useAutosave.js
//
// Debounced autosave. Every change to `value` restarts a `delay` ms timer (default 5s);
// when it fires, `onSave(value)` runs. Saves are serialised (never two in flight), and
// `saveNow()` lets you flush immediately – the form calls it on every step change.
// If the tab is hidden/closed with unsaved changes, a keepalive request is fired.

import { useCallback, useEffect, useRef, useState } from "react";

export function useAutosave({ value, onSave, delay = 5000, enabled = true }) {
  const [status, setStatus] = useState("idle"); // idle | pending | saving | saved | error
  const [savedAt, setSavedAt] = useState(null);

  const latest = useRef(value);
  const baseline = useRef(JSON.stringify(value)); // last value known to be on the server
  const timer = useRef(null);
  const inflight = useRef(null);
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSaveRef.current = onSave;
    latest.current = value;
  });

  const doSave = useCallback(async (snapshot) => {
    try {
      await onSaveRef.current(latest.current);
      baseline.current = snapshot;
      setSavedAt(new Date());
      // If the user kept typing while we were saving, we're still "pending".
      setStatus(JSON.stringify(latest.current) === snapshot ? "saved" : "pending");
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  }, []);

  const run = useCallback(async () => {
    clearTimeout(timer.current);

    // Wait for any save already in flight so requests never overlap.
    let w;
    while ((w = inflight.current)) {
      await w;
      if (inflight.current === w) inflight.current = null;
    }

    const snapshot = JSON.stringify(latest.current);
    if (snapshot === baseline.current) {
      setStatus((s) => (s === "pending" ? "saved" : s));
      return true;
    }

    setStatus("saving");
    const p = doSave(snapshot);
    inflight.current = p;
    try {
      return await p;
    } finally {
      if (inflight.current === p) inflight.current = null;
    }
  }, [doSave]);

  // Debounce: any change restarts the timer.
  useEffect(() => {
    if (!enabled) return undefined;
    if (JSON.stringify(value) === baseline.current) return undefined;
    setStatus("pending");
    clearTimeout(timer.current);
    timer.current = setTimeout(run, delay);
    return () => clearTimeout(timer.current);
  }, [value, delay, enabled, run]);

  // Best-effort flush when the user leaves / switches away.
  useEffect(() => {
    if (!enabled) return undefined;
    const flushOnLeave = () => {
      if (JSON.stringify(latest.current) === baseline.current) return;
      try {
        Promise.resolve(onSaveRef.current(latest.current, { keepalive: true })).catch(() => {});
      } catch {
        /* ignore */
      }
    };
    const onVisibility = () => document.visibilityState === "hidden" && flushOnLeave();
    window.addEventListener("pagehide", flushOnLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushOnLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  /** Save right now. Pass an override when state hasn't re-rendered yet (e.g. a step jump). */
  const saveNow = useCallback(
    (override) => {
      if (override !== undefined) latest.current = override;
      return run();
    },
    [run]
  );

  /** Tell the hook "this value is already on the server" (e.g. after loading a draft). */
  const markSaved = useCallback((v) => {
    clearTimeout(timer.current);
    latest.current = v;
    baseline.current = JSON.stringify(v);
    setStatus("idle");
  }, []);

  return { status, savedAt, saveNow, markSaved };
}