"use client";

import { useSyncExternalStore } from "react";

type Theme = "light" | "dark";

function subscribeToTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function getThemeSnapshot(): Theme {
  return document.documentElement.classList.contains("light")
    ? "light"
    : "dark";
}

function getServerThemeSnapshot(): Theme {
  return "dark";
}

function persistTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");

  try {
    window.localStorage.setItem("theme", theme);
  } catch {
    // Storage may be unavailable; the class toggle still applies.
  }
}

const sunIcon = (
  <svg
    aria-hidden="true"
    className="size-4"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.8"
    />
  </svg>
);

const moonIcon = (
  <svg
    aria-hidden="true"
    className="size-4"
    fill="none"
    viewBox="0 0 24 24"
  >
    <path
      d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a.75.75 0 0 0-.98-.98A10 10 0 1 0 21.48 15.48a.75.75 0 0 0-.98-.98Z"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.8"
    />
  </svg>
);

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const nextTheme: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      aria-label={`Switch to ${nextTheme} mode`}
      className="inline-flex h-9 flex-none items-center gap-0.5 rounded-full border border-border bg-surface p-1 text-text-muted transition-colors hover:text-text-primary"
      onClick={() => persistTheme(nextTheme)}
      type="button"
    >
      <span
        className={[
          "grid size-7 place-items-center rounded-full transition-colors",
          theme === "light" ? "bg-primary-soft text-primary-text" : "",
        ].join(" ")}
      >
        {sunIcon}
        <span className="sr-only">Light Mode</span>
      </span>
      <span
        className={[
          "grid size-7 place-items-center rounded-full transition-colors",
          theme === "dark" ? "bg-primary-soft text-primary-text" : "",
        ].join(" ")}
      >
        {moonIcon}
        <span className="sr-only">Dark Mode</span>
      </span>
    </button>
  );
}
