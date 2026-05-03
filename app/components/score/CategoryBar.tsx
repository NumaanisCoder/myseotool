'use client';

import { useEffect, useRef } from 'react';

interface CategoryBarProps {
  label: string;
  score: number;
  weight?: string;
  icon?: string;
  animated?: boolean;
}

function getBarColor(score: number): string {
  if (score >= 75) return 'var(--accent-green)';
  if (score >= 50) return 'var(--accent-amber)';
  return 'var(--accent-red)';
}

export function CategoryBar({ label, score, weight, icon, animated = true }: CategoryBarProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const color = getBarColor(score);

  useEffect(() => {
    if (!animated || !barRef.current) return;
    const el = barRef.current;
    el.style.width = '0%';
    const timeout = setTimeout(() => {
      el.style.width = `${score}%`;
    }, 100);
    return () => clearTimeout(timeout);
  }, [score, animated]);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {icon && <span className="text-sm">{icon}</span>}
          <span className="text-sm font-medium text-text-secondary">{label}</span>
          {weight && (
            <span className="text-[10px] font-mono-custom text-text-tertiary bg-bg-tertiary px-1.5 py-0.5 rounded border border-border-subtle">
              {weight}
            </span>
          )}
        </div>
        <span
          className="text-sm font-mono-custom font-bold"
          style={{ color: `var(--${color === 'var(--accent-green)' ? 'accent-green' : color === 'var(--accent-amber)' ? 'accent-amber' : 'accent-red'})` }}
        >
          {score}
        </span>
      </div>
      <div className="h-1.5 bg-bg-tertiary rounded-full overflow-hidden border border-border-subtle/50">
        <div
          ref={barRef}
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{
            width: animated ? '0%' : `${score}%`,
            background: color,
            opacity: 0.9,
          }}
        />
      </div>
    </div>
  );
}
