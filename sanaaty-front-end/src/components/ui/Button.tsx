import React from "react";

type ButtonVariant = "primary" | "interactive" | "accent" | "outline" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand-primary text-brand-white hover:bg-[#140f4c] focus-visible:ring-brand-cyan",
  interactive:
    "bg-brand-cyan text-brand-black hover:bg-[#53aec4] focus-visible:ring-brand-primary",
  accent:
    "bg-brand-violet text-brand-white hover:bg-[#674a96] focus-visible:ring-brand-cyan",
  outline:
    "border border-brand-primary text-brand-primary bg-brand-white hover:bg-brand-primary/5 focus-visible:ring-brand-primary",
  ghost:
    "text-brand-primary bg-transparent hover:bg-brand-primary/5 focus-visible:ring-brand-primary",
};

const SIZE_CLASSES = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-5 text-base",
  lg: "min-h-12 px-6 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    />
  );
}
