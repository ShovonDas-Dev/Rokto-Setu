"use client";

import { Toaster as SonnerToaster, type ToasterProps } from "sonner";

export function Toaster({ theme = "system", ...props }: ToasterProps) {
  return (
    <SonnerToaster
      closeButton
      position="top-right"
      richColors
      theme={theme}
      toastOptions={{
        classNames: {
          toast: "!border-border !bg-surface !text-text-primary",
          title: "!text-text-primary",
          description: "!text-text-muted",
          closeButton: "!bg-surface !text-text-muted",
          actionButton: "!bg-primary !text-primary-foreground",
          cancelButton: "!bg-secondary !text-text-primary",
        },
      }}
      {...props}
    />
  );
}
