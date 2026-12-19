"use client";

import { useEffect, useLayoutEffect } from "react";

type Theme = "light" | "dark";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function readStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem("theme");
    return value === "dark" || value === "light" ? value : null;
  } catch {
    return null;
  }
}

export function ThemeInitializer() {
  useIsomorphicLayoutEffect(() => {
    const theme = readStoredTheme() ?? "dark";
    const root = document.documentElement;

    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
  }, []);

  return null;
}
