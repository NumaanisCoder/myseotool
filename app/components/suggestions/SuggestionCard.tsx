'use client';

import { useState } from 'react';
import { AlertCircle, CheckCircle, ChevronRight, Zap, Wrench, AlertTriangle, Copy, Check } from 'lucide-react';
import type { Suggestion } from '../../types/analysis.types';

interface SuggestionCardProps {
  suggestion: Suggestion;
  onApply?: (suggestion: Suggestion) => void;
  isActive?: boolean;
  onClick?: () => void;
}

const IMPACT_CONFIG = {
  high: { label: 'High Impact', color: 'var(--accent-red)', bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.2)', icon: <Zap size={11} /> },
  medium: { label: 'Medium', color: 'var(--accent-amber)', bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.2)', icon: <AlertTriangle size={11} /> },
  low: { label: 'Low', color: 'var(--accent-purple)', bg: 'rgba(139, 92, 246, 0.1)', border: 'rgba(139, 92, 246, 0.2)', icon: <CheckCircle size={11} /> },
};

const CATEGORY_ICONS: Record<string, string> = {
  keywords: '🔑',
  structure: '🏗️',
  readability: '📖',
  contentDepth: '🧠',
  technical: '⚙️',
};

export function SuggestionCard({ suggestion, onApply, isActive, onClick }: SuggestionCardProps) {
  const [applied, setApplied] = useState(false);
  const [copied, setCopied] = useState(false);
  const impact = IMPACT_CONFIG[suggestion.impact];

  function handleApply(e: React.MouseEvent) {
    e.stopPropagation();
    if (onApply) {
      onApply(suggestion);
      setApplied(true);
      setTimeout(() => setApplied(false), 2000);
    }
  }

  function handleCopy(e: React.MouseEvent) {
    e.stopPropagation();
    navigator.clipboard.writeText(suggestion.fix);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      onClick={onClick}
      className="rounded-xl p-4 cursor-pointer transition-all duration-200 space-y-3"
      style={{
        background: isActive ? 'var(--bg-tertiary)' : 'var(--bg-primary)',
        border: isActive ? '1px solid var(--accent-green)' : '1px solid var(--border-subtle)',
        boxShadow: isActive ? '0 4px 12px rgba(16, 185, 129, 0.1)' : '0 1px 3px rgba(0,0,0,0.02)',
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-sm flex-shrink-0">{CATEGORY_ICONS[suggestion.category] || '📌'}</span>
          <span className="text-xs font-mono-custom text-text-tertiary capitalize flex-shrink-0">
            {suggestion.category}
          </span>
        </div>
        <span
          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-custom font-bold flex-shrink-0"
          style={{ color: impact.color, background: impact.bg, border: `1px solid ${impact.border}` }}
        >
          {impact.icon}
          {impact.label}
        </span>
      </div>

      {/* Issue */}
      <div className="space-y-1">
        <div className="flex items-start gap-2">
          <AlertCircle size={13} className="text-accent-red mt-0.5 flex-shrink-0" />
          <p className="text-sm text-text-primary leading-snug font-medium">{suggestion.issue}</p>
        </div>
        <div className="relative group/copy">
          <div className="flex items-start gap-2 pr-8">
            <CheckCircle size={13} className="text-accent-green mt-0.5 flex-shrink-0" />
            <p className="text-sm text-text-secondary leading-snug">{suggestion.fix}</p>
          </div>
          <button
            onClick={handleCopy}
            className="absolute right-0 top-0 p-1 rounded hover:bg-black/5 text-text-tertiary transition-colors"
            title="Copy suggestion text"
          >
            {copied ? <Check size={12} className="text-accent-green" /> : <Copy size={12} />}
          </button>
        </div>
        {suggestion.location && (
          <div className="flex items-start gap-2">
            <ChevronRight size={13} className="text-text-tertiary mt-0.5 flex-shrink-0" />
            <p className="text-xs text-text-tertiary font-mono-custom">{suggestion.location}</p>
          </div>
        )}
      </div>

      {/* Apply button */}
      {suggestion.autoFixable && onApply && (
        <button
          onClick={handleApply}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-mono-custom font-medium transition-all duration-200"
          style={{
            background: applied ? 'var(--accent-green)' : 'var(--bg-tertiary)',
            border: `1px solid ${applied ? 'var(--accent-green)' : 'var(--border-subtle)'}`,
            color: applied ? '#ffffff' : 'var(--accent-green)',
          }}
        >
          <Wrench size={11} />
          {applied ? 'Applied ✓' : 'Apply Fix'}
        </button>
      )}
    </div>
  );
}
