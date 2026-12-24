import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

export function EmptyState({ title, description, children }: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-8 text-center">
      <p className="text-h4 text-brand-primary">{title}</p>
      {description && (
        <p className="mt-2 text-secondary-body text-neutral-700">
          {description}
        </p>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

export function ErrorNotice({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-300 bg-red-50 p-6 text-body text-red-900"
    >
      {message}
    </div>
  );
}
