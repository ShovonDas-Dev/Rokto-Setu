import type { IconType } from "react-icons";
import { LuConstruction } from "react-icons/lu";

type DashboardPagePlaceholderProps = {
  title: string;
  description: string;
  icon?: IconType;
};

export function DashboardPagePlaceholder({
  title,
  description,
  icon: Icon = LuConstruction,
}: DashboardPagePlaceholderProps) {
  return (
    <section className="grid gap-6">
      <div>
        <p className="auth-eyebrow">Dashboard</p>
        <h1 className="font-display text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.04em] text-text-primary">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
          {description}
        </p>
      </div>

      <div className="rounded-card border border-border bg-surface p-8 shadow-card sm:p-10">
        <div className="flex max-w-xl flex-col items-start gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary-text">
            <Icon aria-hidden="true" className="size-7" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-text-primary">
              This page is ready for implementation
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              The layout, navigation, and route are in place. Feature content for
              this section will be added in a future task.
            </p>
          </div>
          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1.5 text-[11px] font-semibold text-text-muted">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Placeholder
          </div>
        </div>
      </div>
    </section>
  );
}
