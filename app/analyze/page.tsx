'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAnalysisStore } from '../store/analysis';
import { ScoreRing } from '../components/score/ScoreRing';
import { CategoryBar } from '../components/score/CategoryBar';
import { SuggestionCard } from '../components/suggestions/SuggestionCard';
import { ContentEditor } from '../components/editor/ContentEditor';
import {
  ArrowLeft, RefreshCw, Download, Copy, CheckCheck, ChevronLeft, ChevronRight,
  AlertTriangle, Settings2, History as HistoryIcon, BarChart3, Trash2, FileDown,
  FileText, Clipboard
} from 'lucide-react';
import type { AnalysisResult, Suggestion } from '../types/analysis.types';
import { analyzeContent } from '../lib/seo-rules';

const CATEGORY_META = [
  { key: 'keywords', label: 'Keywords', icon: '🔑', weight: '30%' },
  { key: 'structure', label: 'Structure', icon: '🏗️', weight: '25%' },
  { key: 'readability', label: 'Readability', icon: '📖', weight: '20%' },
  { key: 'contentDepth', label: 'Content Depth', icon: '🧠', weight: '15%' },
  { key: 'technical', label: 'Technical', icon: '⚙️', weight: '10%' },
] as const;

type Panel = 'suggestions' | 'details' | 'history' | 'heatmap';

export default function AnalyzePage() {
  const router = useRouter();
  const {
    input, setInput, setStatus,
    finalResult, setFinalResult,
    activeSuggestionId, setActiveSuggestionId,
    history, saveToHistory, deleteHistoryItem, clearHistory
  } = useAnalysisStore();

  const [editableContent, setEditableContent] = useState(input.content);
  const [activePanel, setActivePanel] = useState<Panel>('suggestions');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [copied, setCopied] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const result: AnalysisResult | null = finalResult;

  const runAnalysis = useCallback((content: string) => {
    if (!input.primaryKeyword) return;
    setStatus('complete');
    const data = analyzeContent({ ...input, content });
    setFinalResult(data);
  }, [input, setStatus, setFinalResult]);

  useEffect(() => {
    if (!input.content || !input.primaryKeyword) {
      router.replace('/');
      return;
    }
    runAnalysis(input.content);
    setEditableContent(input.content);
  }, [input.content, input.primaryKeyword, router, runAnalysis]);

  const handleEditorChange = useCallback((html: string) => {
    setEditableContent(html);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      runAnalysis(html);
      if (finalResult && finalResult.overallScore > 40) {
        saveToHistory();
      }
    }, 1500);
  }, [runAnalysis, saveToHistory, finalResult]);

  async function handleReanalyze() {
    setIsReanalyzing(true);
    runAnalysis(editableContent);
    saveToHistory();
    setTimeout(() => setIsReanalyzing(false), 500);
  }

  // Enhanced Copy: Multi-format for Google Docs/Word support
  async function handleCopyRich() {
    try {
      const plain = editableContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const html = `
        <html>
          <head><meta charset="utf-8"></head>
          <body>${editableContent}</body>
        </html>
      `;
      
      const blobHtml = new Blob([html], { type: 'text/html' });
      const blobText = new Blob([plain], { type: 'text/plain' });
      
      const data = [new ClipboardItem({
        'text/html': blobHtml,
        'text/plain': blobText,
      })];
      
      await navigator.clipboard.write(data);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for browsers that don't support ClipboardItem yet
      navigator.clipboard.writeText(editableContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  async function handleExportReport() {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      doc.setFontSize(22);
      doc.setTextColor(16, 185, 129);
      doc.text('SEO Analysis Report', 20, 20);
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${new Date().toLocaleString()}`, 20, 28);
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Summary', 20, 45);
      doc.setFontSize(12);
      doc.text(`Target Keyword: ${input.primaryKeyword}`, 20, 55);
      doc.text(`Overall SEO Score: ${result?.overallScore ?? 0}/100`, 20, 62);
      doc.setFontSize(14);
      doc.text('Category Breakdown', 20, 80);
      let y = 90;
      if (result) {
        Object.entries(result.categories).forEach(([key, val]) => {
          doc.setFontSize(11);
          doc.text(`${key.charAt(0).toUpperCase() + key.slice(1)}:`, 20, y);
          doc.text(`${val.score}/100`, 80, y);
          y += 8;
        });
      }
      if (result && result.suggestions.length > 0) {
        doc.setFontSize(14);
        doc.text('Top Suggestions', 20, y + 10);
        y += 20;
        result.suggestions.slice(0, 8).forEach((s, i) => {
          if (y > 270) { doc.addPage(); y = 20; }
          doc.setFontSize(10);
          doc.setTextColor(s.impact === 'high' ? 200 : 0, 0, 0);
          doc.text(`${i + 1}. [${s.impact.toUpperCase()}] ${s.issue}`, 20, y);
          doc.setTextColor(80, 80, 80);
          doc.text(`   Fix: ${s.fix}`, 20, y + 5);
          y += 15;
        });
      }
      doc.save(`seo-report-${input.primaryKeyword}.pdf`);
    } catch (error) {
      console.error('Export failed:', error);
      alert('PDF export failed.');
    }
  }

  // Google Docs friendly DOCX export
  async function handleExportDocx() {
    try {
      const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');
      
      // Basic HTML to DOCX conversion logic
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = editableContent;
      const children = Array.from(tempDiv.childNodes);
      
      const docChildren = children.map(node => {
        const text = node.textContent || '';
        if (node.nodeName === 'H1') return new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { after: 200 } });
        if (node.nodeName === 'H2') return new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { after: 150 } });
        if (node.nodeName === 'H3') return new Paragraph({ text, heading: HeadingLevel.HEADING_3, spacing: { after: 100 } });
        return new Paragraph({
          children: [new TextRun(text)],
          spacing: { after: 120 }
        });
      });

      const doc = new Document({
        sections: [{ properties: {}, children: docChildren }]
      });

      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${input.primaryKeyword}-optimized.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Docx export failed:', error);
      alert('Docx export failed. Use "Copy for GDocs" as fallback.');
    }
  }

  function handleApplySuggestion(suggestion: Suggestion) {
    if (!suggestion.autoFixValue) return;
    setEditableContent((prev) => prev + suggestion.autoFixValue);
  }

  function handleRestore(item: any) {
    setInput(item.input);
    setFinalResult(item.result);
    setEditableContent(item.input.content);
    setActivePanel('suggestions');
  }

  if (!input.content || !input.primaryKeyword) return null;

  const overallScore = result?.overallScore ?? 0;

  return (
    <div className="min-h-screen bg-grid bg-bg-primary">
      <header className="sticky top-0 z-50 flex items-center justify-between px-5 py-3 gap-4 bg-bg-primary/90 backdrop-blur-md border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <button onClick={() => router.push('/')} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-text-secondary hover:text-text-primary transition-colors border border-border-subtle">
            <ArrowLeft size={14} /> New Analysis
          </button>
          <div className="hidden md:flex items-center gap-2">
            <span className="text-text-tertiary text-sm font-mono-custom">Keyword:</span>
            <span className="text-accent-green text-sm font-mono-custom font-medium">"{input.primaryKeyword}"</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={handleReanalyze} disabled={isReanalyzing} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-all bg-accent-green/10 border border-accent-green/20 text-accent-green">
            <RefreshCw size={13} className={isReanalyzing ? 'animate-spin' : ''} /> Re-analyze
          </button>
          
          <div className="h-4 w-px bg-border-subtle mx-1" />

          {/* New Google Doc Friendly Copy Button */}
          <button onClick={handleCopyRich} title="Copy for Google Docs (Preserves Formatting)" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-text-secondary hover:text-text-primary transition-colors border border-border-subtle">
            {copied ? <CheckCheck size={13} className="text-accent-green" /> : <Clipboard size={14} />} 
            {copied ? 'Copied!' : 'Copy for GDocs'}
          </button>
          
          <button onClick={handleExportDocx} title="Download for MS Word/Google Docs" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-text-secondary hover:text-text-primary transition-colors border border-border-subtle">
            <FileText size={14} /> .docx
          </button>
          
          <button onClick={handleExportReport} title="Export SEO Report (PDF)" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-text-primary text-bg-primary hover:bg-text-secondary transition-colors">
            <Download size={13} /> Report
          </button>
        </div>
      </header>

      <div className="flex h-[calc(100vh-57px)]" id="results-panel">
        <aside className="flex-shrink-0 overflow-y-auto transition-all duration-300 bg-bg-secondary border-r border-border-subtle" style={{ width: isSidebarOpen ? '300px' : '0px' }}>
          {isSidebarOpen && (
            <div className="p-5 space-y-6">
              <div className="flex flex-col items-center py-4">
                <ScoreRing score={overallScore} size={150} label="SEO SCORE" animated={false} />
                <p className="text-xs font-mono-custom text-text-tertiary mt-3 text-center">
                  {overallScore >= 75 ? '🟢 Well optimized' : overallScore >= 50 ? '🟡 Needs improvement' : '🔴 Needs significant work'}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-mono-custom uppercase tracking-widest text-text-tertiary">Category Scores</h3>
                {CATEGORY_META.map((cat) => (
                  <CategoryBar key={cat.key} label={cat.label} icon={cat.icon} score={result?.categories[cat.key]?.score ?? 0} weight={cat.weight} animated={false} />
                ))}
              </div>

              <div className="flex flex-col gap-1 p-1 rounded-xl bg-bg-tertiary border border-border-subtle">
                {[
                  { id: 'suggestions', icon: <AlertTriangle size={13} />, label: 'Suggestions' },
                  { id: 'heatmap', icon: <BarChart3 size={13} />, label: 'Heatmap' },
                  { id: 'history', icon: <HistoryIcon size={13} />, label: 'History' },
                  { id: 'details', icon: <Settings2 size={13} />, label: 'Details' },
                ].map((p) => (
                  <button key={p.id} onClick={() => setActivePanel(p.id as Panel)} className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all" style={{ background: activePanel === p.id ? 'var(--bg-primary)' : 'transparent', color: activePanel === p.id ? 'var(--text-primary)' : 'var(--text-tertiary)', boxShadow: activePanel === p.id ? '0 1px 3px rgba(0,0,0,0.05)' : 'none' }}>
                    {p.icon} {p.label}
                    {p.id === 'suggestions' && result && (
                      <span className="ml-auto text-xs font-mono-custom px-1.5 py-0.5 rounded bg-accent-red/10 text-accent-red">
                        {result.suggestions.filter(s => s.impact === 'high').length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        <button onClick={() => setIsSidebarOpen((v) => !v)} className="flex-shrink-0 flex items-center justify-center w-5 h-full z-10 transition-colors hover:bg-bg-tertiary border-r border-border-subtle">
          {isSidebarOpen ? <ChevronLeft size={12} className="text-text-tertiary" /> : <ChevronRight size={12} className="text-text-tertiary" />}
        </button>

        <main className="flex-1 overflow-y-auto p-5 space-y-5 min-w-0 bg-bg-primary">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="font-display font-bold text-xl text-text-primary">Content Editor</h2>
              <p className="text-xs text-text-tertiary font-mono-custom">Edit content — score updates automatically</p>
            </div>
          </div>
          <ContentEditor content={editableContent} onChange={handleEditorChange} highlights={result?.highlights} />
          {result?.categories?.technical?.details?.suggestedSlug && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-bg-secondary border border-border-subtle">
              <span className="text-xs font-mono-custom text-text-tertiary uppercase tracking-wider">Slug:</span>
              <code className="text-sm font-mono-custom text-accent-green">/{result.categories.technical.details.suggestedSlug}</code>
            </div>
          )}
        </main>

        <aside className="flex-shrink-0 w-80 overflow-y-auto p-4 space-y-4 bg-bg-secondary border-l border-border-subtle">
          {activePanel === 'suggestions' && (
            <SuggestionsPanel suggestions={result?.suggestions ?? []} activeSuggestionId={activeSuggestionId} onSelect={setActiveSuggestionId} onApply={handleApplySuggestion} />
          )}
          {activePanel === 'heatmap' && <HeatmapPanel densityMap={result?.densityMap ?? []} />}
          {activePanel === 'history' && <HistoryPanel history={history} onRestore={handleRestore} onDelete={deleteHistoryItem} onClear={clearHistory} />}
          {activePanel === 'details' && <DetailsPanel result={result} />}
        </aside>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────

function HeatmapPanel({ densityMap }: { densityMap: any[] }) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-text-primary">Keyword Heatmap</h3>
      <p className="text-xs text-text-tertiary leading-relaxed">Most frequent terms (excluding stop words) and their relative density.</p>
      <div className="space-y-2">
        {densityMap.map((item) => (
          <div key={item.word} className="p-2.5 rounded-lg bg-bg-primary border border-border-subtle flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-text-primary">{item.word}</span>
              <span className="text-xs font-mono-custom text-accent-green">{item.density}%</span>
            </div>
            <div className="h-1 bg-bg-tertiary rounded-full overflow-hidden">
              <div className="h-full bg-accent-green/40" style={{ width: `${Math.min(item.density * 10, 100)}%` }} />
            </div>
            <div className="text-[10px] text-text-tertiary font-mono-custom">Used {item.count} times</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HistoryPanel({ history, onRestore, onDelete, onClear }: any) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-text-primary">History</h3>
        {history.length > 0 && (
          <button onClick={onClear} className="text-[10px] font-mono-custom text-accent-red hover:underline">Clear All</button>
        )}
      </div>
      {history.length === 0 ? (
        <div className="text-center py-10 text-xs text-text-tertiary font-mono-custom">No saved versions yet.</div>
      ) : (
        <div className="space-y-3">
          {history.map((item: any) => (
            <div key={item.timestamp} className="group p-3 rounded-xl bg-bg-primary border border-border-subtle hover:border-accent-green transition-all cursor-pointer" onClick={() => onRestore(item)}>
              <div className="flex justify-between items-start mb-1">
                <span className="text-xs font-bold text-text-primary">Score: {item.result?.overallScore ?? 0}</span>
                <button onClick={(e) => { e.stopPropagation(); onDelete(item.timestamp); }} className="opacity-0 group-hover:opacity-100 p-1 text-text-tertiary hover:text-accent-red"><Trash2 size={12} /></button>
              </div>
              <p className="text-[10px] text-text-tertiary font-mono-custom mb-2 truncate">"{item.input.primaryKeyword}"</p>
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-text-tertiary">{new Date(item.timestamp).toLocaleTimeString()}</span>
                <span className="text-[10px] text-accent-green font-mono-custom">Restore →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SuggestionsPanel({ suggestions, activeSuggestionId, onSelect, onApply }: any) {
  const high = suggestions.filter((s: any) => s.impact === 'high');
  const medium = suggestions.filter((s: any) => s.impact === 'medium');
  const low = suggestions.filter((s: any) => s.impact === 'low');
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-semibold text-text-primary">Suggestions</h3>
      {suggestions.length === 0 && <div className="text-center py-8 text-text-tertiary text-sm font-mono-custom">No suggestions found. Well done!</div>}
      {[{ label: '🔴 High Impact', items: high }, { label: '🟡 Medium Impact', items: medium }, { label: '🔵 Low Impact', items: low }].map(({ label, items }) =>
        items.length > 0 ? (
          <div key={label} className="space-y-2">
            <p className="text-xs font-mono-custom text-text-tertiary uppercase tracking-wider">{label}</p>
            {items.map((s: any) => <SuggestionCard key={s.id} suggestion={s} isActive={activeSuggestionId === s.id} onClick={() => onSelect(activeSuggestionId === s.id ? null : s.id)} onApply={onApply} />)}
          </div>
        ) : null
      )}
    </div>
  );
}

function DetailsPanel({ result }: any) {
  if (!result) return <div className="text-sm text-text-tertiary font-mono-custom text-center py-8">No analysis data</div>;
  const { keywords, structure, readability, contentDepth } = result.categories;
  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-text-primary">Analysis Details</h3>
      <section className="space-y-2">
        <h4 className="text-xs font-mono-custom uppercase tracking-wider text-text-tertiary">🔑 Keywords</h4>
        <div className="space-y-1.5 text-xs font-mono-custom">
          <DetailRow label="Primary Density" value={`${keywords.details?.primaryDensity ?? 0}%`} good={keywords.details?.primaryDensity >= 1 && keywords.details?.primaryDensity <= 2} />
          <DetailRow label="In Title/H1" value={keywords.details?.inTitle ? 'Yes' : 'No'} good={keywords.details?.inTitle} />
          <DetailRow label="In First 100 words" value={keywords.details?.inFirst100Words ? 'Yes' : 'No'} good={keywords.details?.inFirst100Words} />
        </div>
      </section>
      <section className="space-y-2">
        <h4 className="text-xs font-mono-custom uppercase tracking-wider text-text-tertiary">🏗️ Structure</h4>
        <div className="space-y-1.5 text-xs font-mono-custom">
          <DetailRow label="H1 Count" value={String(structure.details?.h1Count ?? 0)} good={structure.details?.h1Count === 1} />
          <DetailRow label="H2 Count" value={String(structure.details?.h2Count ?? 0)} />
          <DetailRow label="Word Count" value={String(contentDepth.details?.wordCount ?? 0)} good={contentDepth.details?.wordCount >= 800} />
        </div>
      </section>
    </div>
  );
}

function DetailRow({ label, value, good }: any) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-text-tertiary">{label}</span>
      <span className="font-medium" style={{ color: good === true ? 'var(--accent-green)' : good === false ? 'var(--accent-red)' : 'var(--text-secondary)' }}>{value}</span>
    </div>
  );
}
