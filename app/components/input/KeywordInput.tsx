'use client';

import { useState, KeyboardEvent } from 'react';
import { X } from 'lucide-react';

interface KeywordInputProps {
  primaryKeyword: string;
  secondaryKeywords: string[];
  onPrimaryChange: (kw: string) => void;
  onSecondaryChange: (kws: string[]) => void;
}

export function KeywordInput({
  primaryKeyword,
  secondaryKeywords,
  onPrimaryChange,
  onSecondaryChange,
}: KeywordInputProps) {
  const [secondaryInput, setSecondaryInput] = useState('');

  function addSecondary(kw: string) {
    const trimmed = kw.trim().toLowerCase();
    if (!trimmed || secondaryKeywords.includes(trimmed) || secondaryKeywords.length >= 5) return;
    onSecondaryChange([...secondaryKeywords, trimmed]);
    setSecondaryInput('');
  }

  function removeSecondary(kw: string) {
    onSecondaryChange(secondaryKeywords.filter((k) => k !== kw));
  }

  function handleSecondaryKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSecondary(secondaryInput);
    }
    if (e.key === 'Backspace' && !secondaryInput && secondaryKeywords.length > 0) {
      removeSecondary(secondaryKeywords[secondaryKeywords.length - 1]);
    }
  }

  return (
    <div className="space-y-4">
      {/* Primary keyword */}
      <div className="space-y-1.5">
        <label className="text-xs font-mono uppercase tracking-widest text-off-white/40">
          Primary Keyword <span className="text-red-400">*</span>
        </label>
        <div className="relative">
          <input
            type="text"
            value={primaryKeyword}
            onChange={(e) => onPrimaryChange(e.target.value)}
            placeholder="e.g. best project management tools"
            className="w-full px-4 py-3 rounded-xl text-off-white placeholder:text-off-white/20 outline-none transition-all duration-200 font-mono text-sm"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: primaryKeyword
                ? '1px solid rgba(0,230,118,0.3)'
                : '1px solid rgba(255,255,255,0.08)',
            }}
          />
          {primaryKeyword && (
            <div
              className="absolute right-3 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
              style={{ background: '#00e676', boxShadow: '0 0 8px rgba(0,230,118,0.6)' }}
            />
          )}
        </div>
      </div>

      {/* Secondary keywords */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-mono uppercase tracking-widest text-off-white/40">
            Secondary Keywords
          </label>
          <span className="text-xs font-mono text-off-white/30">
            {secondaryKeywords.length}/5
          </span>
        </div>

        <div
          className="flex flex-wrap gap-2 p-3 rounded-xl min-h-[52px] transition-all duration-200 cursor-text"
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          onClick={(e) => {
            const input = (e.currentTarget as HTMLDivElement).querySelector('input');
            input?.focus();
          }}
        >
          {secondaryKeywords.map((kw) => (
            <span
              key={kw}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono transition-all"
              style={{
                background: 'rgba(0,230,118,0.1)',
                border: '1px solid rgba(0,230,118,0.2)',
                color: '#00e676',
              }}
            >
              {kw}
              <button
                onClick={(e) => { e.stopPropagation(); removeSecondary(kw); }}
                className="hover:opacity-70 transition-opacity"
              >
                <X size={10} />
              </button>
            </span>
          ))}

          {secondaryKeywords.length < 5 && (
            <input
              type="text"
              value={secondaryInput}
              onChange={(e) => setSecondaryInput(e.target.value)}
              onKeyDown={handleSecondaryKeyDown}
              onBlur={() => { if (secondaryInput) addSecondary(secondaryInput); }}
              placeholder={secondaryKeywords.length === 0 ? 'Type keyword and press Enter...' : '+ add more'}
              className="flex-1 min-w-[120px] bg-transparent text-off-white placeholder:text-off-white/20 outline-none text-xs font-mono"
            />
          )}
        </div>
        <p className="text-xs text-off-white/25">Separate with Enter or comma · up to 5 keywords</p>
      </div>
    </div>
  );
}
