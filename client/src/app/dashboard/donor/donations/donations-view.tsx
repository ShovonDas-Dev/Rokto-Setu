"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MyResponsesTab } from "./my-responses-tab";
import { RequestResponsesTab } from "./request-responses-tab";

const TABS = [
  { id: "donors", label: "Donors for my requests" },
  { id: "responses", label: "My responses" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// Donations page: two tabs over the donor's requests and responses.
export function DonationsView() {
  const reduceMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<TabId>("donors");

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-5"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
    >
      <header>
        <p className="auth-eyebrow">Dashboard</p>
        <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
          Donations
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
          Confirm the donors on your requests and keep track of the requests
          you have responded to.
        </p>
      </header>

      <div
        aria-label="Donations views"
        className="flex flex-wrap gap-2"
        role="tablist"
      >
        {TABS.map((tab) => (
          <button
            aria-controls={`donations-panel-${tab.id}`}
            aria-selected={activeTab === tab.id}
            className={[
              "min-h-9 rounded-full border px-4 text-sm font-semibold transition-colors",
              activeTab === tab.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-surface text-text-muted hover:bg-secondary hover:text-text-primary",
            ].join(" ")}
            id={`donations-tab-${tab.id}`}
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            type="button"
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        aria-labelledby={`donations-tab-${activeTab}`}
        id={`donations-panel-${activeTab}`}
        role="tabpanel"
      >
        {activeTab === "donors" ? (
          <RequestResponsesTab />
        ) : (
          <MyResponsesTab />
        )}
      </div>
    </motion.div>
  );
}
