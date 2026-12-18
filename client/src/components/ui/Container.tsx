import type { HTMLAttributes } from "react";

type ContainerSize = "narrow" | "content" | "wide";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  size?: ContainerSize;
};

const sizeClasses: Record<ContainerSize, string> = {
  narrow: "max-w-[888px]",
  content: "max-w-[1168px]",
  wide: "max-w-[1248px]",
};

export function Container({
  className = "",
  size = "wide",
  ...props
}: ContainerProps) {
  return (
    <div
      className={[
        "mx-auto w-full px-6",
        sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
