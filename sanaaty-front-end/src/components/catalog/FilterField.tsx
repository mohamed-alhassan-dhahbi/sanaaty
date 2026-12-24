import type { ReactNode } from "react";

export const FIELD_CONTROL_CLASSES =
  "min-h-11 w-full rounded-lg border border-neutral-300 bg-brand-white px-3 text-body text-brand-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary";

interface FilterFieldProps {
  id: string;
  label: string;
  children: ReactNode;
  className?: string;
}

export function FilterField({
  id,
  label,
  children,
  className = "",
}: FilterFieldProps) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label
        htmlFor={id}
        className="text-secondary-body font-medium text-brand-black"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
