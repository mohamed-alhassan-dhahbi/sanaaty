import React from "react";

type BadgeVariant =
  | "verified"
  | "sponsored"
  | "inStock"
  | "lowStock"
  | "onOrder"
  | "outOfStock"
  | "sold"
  | "conditionNew"
  | "conditionUsed"
  | "neutral";

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  verified: "bg-brand-primary text-brand-white",
  sponsored: "bg-brand-violet text-brand-white",
  inStock: "bg-[#66BFD4]/20 text-brand-primary border border-[#66BFD4]",
  lowStock: "bg-amber-50 text-amber-900 border border-amber-300",
  onOrder: "bg-[#7C5CAD]/15 text-brand-primary border border-[#7C5CAD]/40",
  outOfStock: "bg-red-50 text-red-900 border border-red-300",
  sold: "bg-neutral-200 text-neutral-900",
  conditionNew: "bg-brand-cyan text-brand-black",
  conditionUsed: "bg-neutral-100 text-brand-black border border-neutral-300",
  neutral: "bg-neutral-100 text-brand-black",
};

export function Badge({
  variant = "neutral",
  children,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
