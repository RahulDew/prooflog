import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "icon";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", children, ...props }, ref) => {
    const baseStyles =
      "inline-flex items-center justify-center font-mono font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:pointer-events-none disabled:opacity-50 select-none rounded-none border";

    const variants = {
      primary: "bg-orange-600 hover:bg-orange-500 text-white border-orange-500 shadow-sm",
      secondary: "bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border-zinc-700",
      outline: "bg-transparent border-zinc-700 hover:border-zinc-500 text-zinc-200",
      ghost: "bg-transparent border-transparent hover:bg-zinc-800/60 text-zinc-300",
      icon: "bg-transparent border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900",
    };

    const sizes = {
      sm: "h-8 px-3 text-xs",
      md: "h-9 px-4 text-xs",
      lg: "h-11 px-6 text-sm",
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
