import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-[hsl(var(--color-accent)/0.2)] bg-[hsl(var(--color-accent)/0.1)] text-primary",
        secondary: "border-[hsl(var(--color-border)/0.4)] bg-[hsl(var(--color-bg-elevated))] text-muted-foreground",
        destructive: "border-[hsl(var(--color-status-red)/0.2)] bg-[hsl(var(--color-status-red)/0.1)] text-status-red",
        outline: "text-foreground/80 border-[hsl(var(--color-border)/0.5)]",
        success: "border-[hsl(var(--color-status-green)/0.2)] bg-[hsl(var(--color-status-green)/0.1)] text-status-green",
        warning: "border-[hsl(var(--color-status-yellow)/0.2)] bg-[hsl(var(--color-status-yellow)/0.1)] text-status-yellow",
        critical: "border-[hsl(var(--color-status-red)/0.2)] bg-[hsl(var(--color-status-red)/0.1)] text-status-red",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
