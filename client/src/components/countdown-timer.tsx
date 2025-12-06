import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface CountdownTimerProps {
  timeRemaining: number;
  totalDuration: number;
  onComplete?: () => void;
  size?: "sm" | "md" | "lg";
}

export function CountdownTimer({
  timeRemaining,
  totalDuration,
  onComplete,
  size = "md",
}: CountdownTimerProps) {
  const [time, setTime] = useState(timeRemaining);
  const [isPulsing, setIsPulsing] = useState(false);

  useEffect(() => {
    setTime(timeRemaining);
  }, [timeRemaining]);

  useEffect(() => {
    if (time <= 10 && time > 0) {
      setIsPulsing(true);
    } else {
      setIsPulsing(false);
    }

    if (time <= 0) {
      onComplete?.();
      return;
    }

    const timer = setInterval(() => {
      setTime((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [time, onComplete]);

  const minutes = Math.floor(time / 60);
  const seconds = time % 60;
  const progress = totalDuration > 0 ? (time / totalDuration) * 100 : 0;

  const radius = size === "lg" ? 70 : size === "md" ? 50 : 35;
  const strokeWidth = size === "lg" ? 8 : size === "md" ? 6 : 4;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const sizeClasses = {
    sm: "w-20 h-20",
    md: "w-32 h-32",
    lg: "w-44 h-44",
  };

  const textClasses = {
    sm: "text-xl",
    md: "text-3xl",
    lg: "text-5xl",
  };

  const getProgressColor = () => {
    if (time <= 10) return "stroke-destructive";
    if (time <= 30) return "stroke-amber-500";
    return "stroke-primary";
  };

  return (
    <div
      className={cn(
        "relative flex items-center justify-center",
        sizeClasses[size]
      )}
      data-testid="countdown-timer"
    >
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${(radius + strokeWidth) * 2} ${(radius + strokeWidth) * 2}`}>
        <circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={radius + strokeWidth}
          cy={radius + strokeWidth}
          r={radius}
          fill="none"
          className={cn(
            "transition-all duration-1000 ease-linear",
            getProgressColor()
          )}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <div
        className={cn(
          "absolute font-display font-bold tabular-nums",
          textClasses[size],
          isPulsing && "animate-pulse text-destructive"
        )}
        data-testid="timer-display"
      >
        {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
      </div>
    </div>
  );
}
