'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Cpu, BarChart2, Zap, Globe, FileText } from 'lucide-react';
import { useAnalysisStore } from './store/analysis';
import { ContentEditor } from './components/editor/ContentEditor';
import { FileDropzone } from './components/input/FileDropzone';
import { KeywordInput } from './components/input/KeywordInput';
import { analyzeContent } from './lib/seo-rules';
import type { InputMode } from './types/analysis.types';

const PLACEHOLDER_CONTENT = `<h1>Your Article Title Here</h1>
<p>Start writing or paste your content here. This editor supports rich formatting including <strong>bold</strong>, <em>italic</em>, headings, and lists.</p>
<h2>Section Heading</h2>
<p>Add your content paragraphs here. The SEO optimizer will analyze keyword density, readability, structure, and more.</p>`;

const FEATURES = [
  { icon: <Cpu size={18} />, label: 'Deep Analysis', desc: '50+ SEO parameters checked' },
  { icon: <BarChart2 size={18} />, label: 'Live Scoring', desc: 'Real-time score updates' },
  { icon: <Zap size={18} />, label: 'Quick Insights', desc: 'Actionable recommendations' },
  { icon: <Globe size={18} />, label: 'Technical SEO', desc: 'Slug & schema guidance' },
];

export default function Home() {
  const router = useRouter();
  const { input, setInput, setFinalResult, setStatus } = useAnalysisStore();
  const [activeMode, setActiveMode] = useState<InputMode>('editor');
  const [pasteContent, setPasteContent] = useState('');
  const [isStarting, setIsStarting] = useState(false);

  const handleEditorChange = useCallback((html: string) => {
    setInput({ content: html });
  }, [setInput]);

  function handleFileParsed(content: string) {
    setInput({ content });
    setActiveMode('editor');
  }

  const content = activeMode === 'paste' ? pasteContent : input.content;
  const isReady = content.trim().length > 50 && input.primaryKeyword.trim().length > 0;

  function handleAnalyze() {
    if (!isReady) return;
    setIsStarting(true);

    const finalContent = activeMode === 'paste' ? `<p>${pasteContent.replace(/\n/g, '</p><p>')}</p>` : input.content;
    const finalInput = {
      ...input,
      content: finalContent,
    };
    setInput(finalInput);

    // Perform analysis immediately
    const result = analyzeContent(finalInput);
    setFinalResult(result);
    setStatus('complete');

    router.push('/analyze');
  }

  return (
    <main className="min-h-screen bg-grid bg-bg-primary relative overflow-hidden">
      {/* Radial gradient overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(16,185,129,0.05) 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 container mx-auto px-4 py-10 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 font-mono-custom text-xs bg-accent-green/10 border border-accent-green/20 text-accent-green">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-green pulse-dot" />
            Purely Algorithmic · Local Analysis
          </div>

          <h1 className="font-display text-5xl md:text-6xl font-bold mb-4 leading-tight text-text-primary">
            SEO Content<br />
            <span className="text-gradient-green">Optimizer</span>
          </h1>
          <p className="text-text-secondary max-w-xl mx-auto text-lg leading-relaxed">
            Analyze, score, and optimize your content for search engines with professional-grade algorithmic insights and actionable recommendations.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-3 mt-8">
            {FEATURES.map((f) => (
              <div
                key={f.label}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-sm bg-bg-secondary border border-border-subtle text-text-secondary"
              >
                <span className="text-accent-green">{f.icon}</span>
                <span className="font-medium">{f.label}</span>
                <span className="text-text-tertiary">·</span>
                <span className="text-text-tertiary text-xs">{f.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Main two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Content Input */}
          <div className="lg:col-span-2 space-y-5">
            {/* Mode tabs */}
            <div
              className="flex gap-1 p-1 rounded-xl bg-bg-secondary border border-border-subtle"
            >
              {(['editor', 'upload', 'paste'] as InputMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setActiveMode(mode)}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all duration-200"
                  style={{
                    background: activeMode === mode ? 'var(--bg-primary)' : 'transparent',
                    color: activeMode === mode ? 'var(--text-primary)' : 'var(--text-tertiary)',
                    border: activeMode === mode ? '1px solid var(--border-subtle)' : '1px solid transparent',
                    boxShadow: activeMode === mode ? '0 1px 3px rgba(0,0,0,0.05)' : 'none',
                  }}
                >
                  {mode === 'editor' && <FileText size={14} />}
                  {mode === 'upload' && <ArrowRight size={14} className="rotate-[225deg]" />}
                  {mode === 'paste' && <FileText size={14} />}
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </button>
              ))}
            </div>

            {/* Content area */}
            <div className="glass-card rounded-2xl p-5 border border-border-subtle shadow-sm bg-bg-primary">
              {activeMode === 'editor' && (
                <ContentEditor
                  content={input.content || PLACEHOLDER_CONTENT}
                  onChange={handleEditorChange}
                />
              )}

              {activeMode === 'upload' && (
                <FileDropzone onContentParsed={handleFileParsed} />
              )}

              {activeMode === 'paste' && (
                <div className="space-y-3">
                  <label className="text-xs font-mono-custom uppercase tracking-widest text-text-tertiary">
                    Paste Content
                  </label>
                  <textarea
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    placeholder="Paste your content here..."
                    rows={14}
                    className="w-full px-4 py-3 rounded-xl text-text-secondary placeholder:text-text-tertiary/50 outline-none resize-none text-sm leading-relaxed bg-bg-secondary border border-border-subtle focus:border-accent-green/30 transition-colors"
                  />
                  <div className="flex justify-between text-xs font-mono-custom text-text-tertiary">
                    <span>{pasteContent.split(/\s+/).filter(Boolean).length} words</span>
                    <span>{pasteContent.length} chars</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Keywords & Settings */}
          <div className="space-y-5">
            {/* Keyword section */}
            <div className="glass-card rounded-2xl p-5 space-y-5 border border-border-subtle shadow-sm bg-bg-primary">
              <div>
                <h2 className="font-display font-bold text-lg text-text-primary mb-1">Keywords</h2>
                <p className="text-xs text-text-tertiary">Set your target keywords for analysis</p>
              </div>

              <KeywordInput
                primaryKeyword={input.primaryKeyword}
                secondaryKeywords={input.secondaryKeywords}
                onPrimaryChange={(kw) => setInput({ primaryKeyword: kw })}
                onSecondaryChange={(kws) => setInput({ secondaryKeywords: kws })}
              />

              {/* Target URL */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono-custom uppercase tracking-widest text-text-tertiary">
                  Target URL <span className="text-text-tertiary/40">(optional)</span>
                </label>
                <div className="relative">
                  <Globe size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
                  <input
                    type="url"
                    value={input.targetUrl}
                    onChange={(e) => setInput({ targetUrl: e.target.value })}
                    placeholder="https://example.com/your-page"
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl text-text-secondary placeholder:text-text-tertiary/40 outline-none text-sm bg-bg-secondary border border-border-subtle focus:border-accent-green/30 transition-colors"
                  />
                </div>
              </div>

              {/* Content type */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono-custom uppercase tracking-widest text-text-tertiary">
                  Content Type
                </label>
                <select
                  value={input.contentType}
                  onChange={(e) => setInput({ contentType: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl text-text-secondary outline-none text-sm appearance-none bg-bg-secondary border border-border-subtle cursor-pointer focus:border-accent-green/30 transition-colors"
                >
                  <option value="article">Article / Blog Post</option>
                  <option value="landing">Landing Page</option>
                  <option value="product">Product Description</option>
                  <option value="guide">How-To Guide</option>
                  <option value="review">Review</option>
                </select>
              </div>
            </div>

            {/* CTA */}
            <button
              onClick={handleAnalyze}
              disabled={!isReady || isStarting}
              className="w-full py-4 rounded-2xl flex items-center justify-center gap-3 text-base font-semibold transition-all duration-200 group shadow-lg"
              style={{
                background: isReady ? 'linear-gradient(135deg, var(--accent-green), #059669)' : 'var(--bg-tertiary)',
                color: isReady ? '#ffffff' : 'var(--text-tertiary)',
                cursor: isReady ? 'pointer' : 'not-allowed',
                boxShadow: isReady ? '0 8px 30px rgba(16, 185, 129, 0.2)' : 'none',
              }}
            >
              {isStarting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Analyze Content
                  <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>

            {!isReady && (
              <p className="text-xs text-center text-text-tertiary font-mono-custom">
                {!input.primaryKeyword ? '← Enter a primary keyword to continue' : '← Add at least 50 characters of content'}
              </p>
            )}

            {/* Stats strip */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Checks', value: '50+' },
                { label: 'Categories', value: '5' },
                { label: 'Engine', value: 'Local' },
              ].map((s) => (
                <div
                  key={s.label}
                  className="text-center py-3 rounded-xl bg-bg-secondary border border-border-subtle"
                >
                  <div className="font-mono-custom font-bold text-accent-green text-lg">{s.value}</div>
                  <div className="text-xs text-text-tertiary mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
