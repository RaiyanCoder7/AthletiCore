import type { ReactNode } from "react";
import { motion } from "framer-motion";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

// Primary is the brand green with dark text. It no longer depends on the
// theme's "primary" colour, so it stays green everywhere.
const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[#22C55E] text-black hover:bg-[#4ADE80] focus-visible:ring-[#22C55E]/50",
  secondary:
    "bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border/60 focus-visible:ring-ring/20",
  outline:
    "border border-border bg-transparent text-foreground hover:bg-muted/60 focus-visible:ring-ring/20",
  ghost:
    "bg-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground focus-visible:ring-ring/20",
};

// Slightly larger tap areas and squarer corners than before.
const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm rounded-md font-semibold",
  md: "px-5 py-3 text-sm rounded-md font-bold",
  lg: "px-6 py-3.5 text-base rounded-md font-bold",
};

export default function Button({
  children,
  onClick,
  disabled = false,
  type = "button",
  variant = "primary",
  size = "md",
  className = "",
}: ButtonProps) {
  return (
    <motion.button
      type={type}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      transition={{ duration: 0.15 }}
      onClick={onClick}
      disabled={disabled}
      className={`
        inline-flex
        items-center
        justify-center
        gap-2
        outline-none
        transition-colors
        focus-visible:ring-2
        focus-visible:ring-offset-1
        disabled:cursor-not-allowed
        disabled:opacity-40
        ${variantStyles[variant]}
        ${sizeStyles[size]}
        ${className}
      `}
    >
      {children}
    </motion.button>
  );
}