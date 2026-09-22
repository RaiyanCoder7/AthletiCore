import type { ReactNode } from "react";
import { motion } from "framer-motion";

/*
 * Flat, square-cornered container with an optional green edge stripe.
 *
 * The accent names are kept so existing code such as accent="orange" still
 * compiles, but every accent now draws the same green stripe. That gives the
 * dashboard a single accent colour instead of a different colour per card.
 */
type Accent = "blue" | "orange" | "rose" | "emerald" | "indigo";

type DashboardCardProps = {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  id?: string;
  accent?: Accent;
};

export default function DashboardCard({
  children,
  className = "",
  hover = false,
  id,
  accent,
}: DashboardCardProps) {
  return (
    <motion.div
      id={id}
      whileHover={hover ? { y: -2 } : {}}
      transition={{ duration: 0.15 }}
      className={`
        relative
        flex
        flex-col
        overflow-hidden
        rounded-sm
        border
        border-border
        bg-card
        p-6
        transition-colors
        duration-200
        ${accent ? "border-l-4 border-l-[#22C55E]" : ""}
        ${hover ? "hover:border-foreground/30" : ""}
        ${className}
      `}
    >
      {children}
    </motion.div>
  );
}