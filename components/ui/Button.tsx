"use client";

import { motion, type HTMLMotionProps } from "framer-motion";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "easy" | "medium" | "hard";

interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
}

const variants: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary-dark shadow-md",
  secondary: "bg-surface text-text hover:bg-surface-hover border-2 border-primary/20",
  ghost: "bg-transparent text-text hover:bg-surface",
  danger: "bg-hard text-white hover:bg-red-500",
  easy: "bg-easy/30 text-green-800 border-2 border-easy hover:bg-easy/50",
  medium: "bg-medium/30 text-amber-900 border-2 border-medium hover:bg-medium/50",
  hard: "bg-hard/30 text-red-900 border-2 border-hard hover:bg-hard/50",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2 text-base",
  lg: "px-6 py-3 text-lg",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", children, ...props }, ref) => (
    <motion.button
      ref={ref}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  )
);

Button.displayName = "Button";
