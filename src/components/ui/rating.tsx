"use client";

import { Star } from "lucide-react";
import * as React from "react";
import styles from "./rating.module.css";
import { cn } from "@/lib/utils/cn";

export interface RatingProps {
  value: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  onChange?: (value: number) => void;
  className?: string;
  label?: string;
}

const starSize: Record<NonNullable<RatingProps["size"]>, string> = {
  sm: "size-4",
  md: "size-5",
  lg: "size-6",
};

export function Rating({
  value,
  max = 5,
  size = "md",
  onChange,
  className,
  label = "التقييم",
}: RatingProps) {
  const interactive = typeof onChange === "function";
  const [hover, setHover] = React.useState<number | null>(null);
  const display = hover ?? value;

  if (!interactive) {
    return (
      <div
        className={cn("inline-flex items-center gap-0.5", className)}
        role="img"
        aria-label={`${label}: ${value} من ${max}`}
      >
        {Array.from({ length: max }).map((_, i) => {
          const fill = Math.max(0, Math.min(1, display - i));
          return (
            <span key={i} className={cn("relative", starSize[size])}>
              <span
                className={cn(
                  styles.star,
                  "absolute inset-0 text-border",
                  starSize[size],
                )}
              />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <span
                  className={cn(
                    styles.filled,
                    "block text-accent",
                    starSize[size],
                  )}
                />
              </span>
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      role="radiogroup"
      aria-label={label}
      onMouseLeave={() => setHover(null)}
    >
      {Array.from({ length: max }).map((_, i) => {
        const starValue = i + 1;
        const active = display >= starValue;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={value === starValue}
            aria-label={`${starValue} ${starValue === 1 ? "نجمة" : "نجوم"}`}
            className="rounded-sm p-0.5 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onChange(starValue)}
            onMouseEnter={() => setHover(starValue)}
          >
            <Star
              className={cn(
                starSize[size],
                active ? "fill-accent text-accent" : "text-border",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
