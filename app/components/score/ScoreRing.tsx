'use client';

import { useEffect, useRef } from 'react';

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  animated?: boolean;
}

function getScoreColor(score: number): { stroke: string; text: string; glow: string } {
  // Using more vibrant but slightly different shades for light mode
  if (score >= 75) return { stroke: '#10b981', text: '#059669', glow: '0 0 15px rgba(16,185,129,0.2)' };
  if (score >= 50) return { stroke: '#f59e0b', text: '#d97706', glow: '0 0 15px rgba(245,158,11,0.2)' };
  return { stroke: '#ef4444', text: '#dc2626', glow: '0 0 15px rgba(239,68,68,0.2)' };
}

export function ScoreRing({ score, size = 160, strokeWidth = 12, label, animated = true }: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;
  const colors = getScoreColor(score);
  const circleRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!animated || !circleRef.current) return;
    const el = circleRef.current;
    el.style.strokeDashoffset = String(circumference);
    const anim = el.animate(
      [
        { strokeDashoffset: circumference },
        { strokeDashoffset: circumference - progress },
      ],
      { duration: 1200, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
    );
    return () => anim.cancel();
  }, [score, animated, circumference, progress]);

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(0,0,0,0.05)"
          strokeWidth={strokeWidth}
        />
        {/* Gradient definition */}
        <defs>
          <linearGradient id={`score-grad-${score}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={colors.stroke} stopOpacity="0.8" />
            <stop offset="100%" stopColor={colors.stroke} />
          </linearGradient>
        </defs>
        {/* Progress arc */}
        <circle
          ref={circleRef}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#score-grad-${score})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={animated ? circumference : circumference - progress}
          style={{
            filter: `drop-shadow(${colors.glow})`,
            transition: animated ? undefined : 'stroke-dashoffset 0.8s ease',
          }}
        />
      </svg>
      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-mono-custom font-bold leading-none"
          style={{
            fontSize: size * 0.22,
            color: colors.text,
          }}
        >
          {score}
        </span>
        {label && (
          <span
            className="text-center font-sans uppercase tracking-widest font-medium"
            style={{ fontSize: size * 0.065, color: 'var(--text-tertiary)', marginTop: size * 0.02 }}
          >
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
