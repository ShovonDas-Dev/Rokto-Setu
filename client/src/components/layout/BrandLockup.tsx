import Link from "next/link";

type BrandLockupProps = {
  inverse?: boolean;
};

export function BrandLockup({ inverse = false }: BrandLockupProps) {
  return (
    <Link
      aria-label="RoktoSetu home"
      className={[
        "inline-flex items-center gap-2.5 rounded-sm font-display text-lg font-extrabold leading-tight tracking-[-0.045em]",
        inverse ? "text-white" : "text-text-primary",
      ].join(" ")}
      href="/"
    >
      <span className="grid size-[38px] flex-none place-items-center rounded-[14px] bg-primary text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_19%)]">
        <svg
          aria-hidden="true"
          className="size-[19px]"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M2 12h4.5l2.7-7.5L13.5 20l2.7-8H22"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
      </span>
      <span>
        Rokto
        <span className={inverse ? "text-white/85" : "text-primary-text"}>
          Setu
        </span>
        <small
          className={[
            "mt-1 block font-sans text-[8px] font-extrabold leading-none tracking-[0.16em]",
            inverse ? "text-white/75" : "text-text-muted",
          ].join(" ")}
        >
          BE THE BRIDGE
        </small>
      </span>
    </Link>
  );
}
