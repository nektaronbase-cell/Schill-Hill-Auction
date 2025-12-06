import { Crown } from "lucide-react";
import { cn } from "@/lib/utils";

interface CrownIconProps {
  className?: string;
  animated?: boolean;
}

export function CrownIcon({ className, animated = false }: CrownIconProps) {
  return (
    <Crown
      className={cn(
        "text-amber-500 dark:text-amber-400",
        animated && "animate-bounce",
        className
      )}
    />
  );
}
