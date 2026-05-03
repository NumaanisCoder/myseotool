'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Underline from '@tiptap/extension-underline';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Bold, Italic, UnderlineIcon, List, ListOrdered, Heading1, Heading2, Heading3, RotateCcw, Code, Type } from 'lucide-react';
import type { ContentHighlight } from '../../types/analysis.types';

interface ContentEditorProps {
  content: string;
  onChange: (html: string) => void;
  highlights?: ContentHighlight[];
  readOnly?: boolean;
}

const HIGHLIGHT_COLORS: Record<string, string> = {
  'missing-keyword': 'rgba(239, 68, 68, 0.2)',
  'long-sentence': 'rgba(245, 158, 11, 0.2)',
  'well-optimized': 'rgba(16, 185, 129, 0.2)',
  'passive-voice': 'rgba(139, 92, 246, 0.2)',
  'keyword-stuffing': 'rgba(239, 68, 68, 0.3)',
  'heading-h1': '#ef4444',
  'heading-h2': '#f97316',
  'heading-h3': '#eab308',
};

function ToolbarButton({
  onClick,
  active,
  children,
  title,
}: {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="p-1.5 rounded-lg transition-all duration-150 flex items-center justify-center border border-transparent"
      style={{
        color: active ? 'var(--accent-green)' : 'var(--text-tertiary)',
        background: active ? 'rgba(16, 185, 129, 0.1)' : 'transparent',
        borderColor: active ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
      }}
      onMouseEnter={(e) => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,0,0,0.03)';
      }}
      onMouseLeave={(e) => {
        if (!active) (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
      }}
    >
      {children}
    </button>
  );
}

export function ContentEditor({ content, onChange, highlights = [], readOnly = false }: ContentEditorProps) {
  const prevContentRef = useRef(content);
  const [viewMode, setViewMode] = useState<'rich' | 'html'>('rich');
  const [showHeadingHighlights, setShowHeadingHighlights] = useState(false);
  const [selectionCount, setSelectionCount] = useState({ words: 0, chars: 0 });

  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight.configure({ multicolor: true }),
      Underline,
      TextStyle,
      Color,
    ],
    content,
    editable: !readOnly,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      prevContentRef.current = html;
      onChange(html);
    },
    onSelectionUpdate: ({ editor }) => {
      const { from, to } = editor.state.selection;
      if (from === to) {
        setSelectionCount({ words: 0, chars: 0 });
        return;
      }
      const selectedText = editor.state.doc.textBetween(from, to, ' ');
      const words = (selectedText.match(/\b\w+\b/g) || []).length;
      const chars = selectedText.length;
      setSelectionCount({ words, chars });
    },
    editorProps: {
      attributes: {
        class: 'prose-editor outline-none min-h-[300px]',
      },
    },
    immediatelyRender: false,
  });

  // Sync external content changes
  useEffect(() => {
    if (!editor || content === prevContentRef.current) return;
    prevContentRef.current = content;
    editor.commands.setContent(content, false);
  }, [content, editor]);

  const wordCount = editor
    ? (editor.getText().match(/\b\w+\b/g) || []).length
    : 0;
  const charCount = editor ? editor.getText().length : 0;

  if (!editor) return null;

  function handleHtmlChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const val = e.target.value;
    prevContentRef.current = val;
    onChange(val);
    editor?.commands.setContent(val, false);
  }

  return (
    <div
      className="rounded-xl overflow-hidden flex flex-col border border-border-subtle bg-bg-primary shadow-sm"
    >
      {!readOnly && (
        <div
          className="flex items-center gap-1 px-3 py-2 flex-wrap border-b border-border-subtle bg-bg-secondary/50"
        >
          {viewMode === 'rich' ? (
            <>
              <ToolbarButton
                onClick={() => editor.chain().focus().toggleBold().run()}
                active={editor.isActive('bold')}
                title="Bold"
              >
                <Bold size={14} />
              </ToolbarButton>
              <ToolbarButton
                onClick={() => editor.chain().focus().toggleItalic().run()}
                active={editor.isActive('italic')}
                title="Italic"
              >
                <Italic size={14} />
              </ToolbarButton>
              <ToolbarButton
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                active={editor.isActive('underline')}
                title="Underline"
              >
                <UnderlineIcon size={14} />
              </ToolbarButton>

              <div className="w-px h-4 mx-1 bg-border-subtle" />

              <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                active={editor.isActive('heading', { level: 1 })}
                title="Heading 1"
              >
                <Heading1 size={14} />
              </ToolbarButton>
              <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                active={editor.isActive('heading', { level: 2 })}
                title="Heading 2"
              >
                <Heading2 size={14} />
              </ToolbarButton>
              <ToolbarButton
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                active={editor.isActive('heading', { level: 3 })}
                title="Heading 3"
              >
                <Heading3 size={14} />
              </ToolbarButton>

              <div className="w-px h-4 mx-1 bg-border-subtle" />

              <ToolbarButton
                onClick={() => setShowHeadingHighlights(!showHeadingHighlights)}
                active={showHeadingHighlights}
                title="Highlight All Headings"
              >
                <Type size={14} />
              </ToolbarButton>

              <div className="w-px h-4 mx-1 bg-border-subtle" />

              <ToolbarButton
                onClick={() => editor.chain().focus().undo().run()}
                title="Undo"
              >
                <RotateCcw size={14} />
              </ToolbarButton>
            </>
          ) : (
            <div className="px-2 py-1.5 text-xs font-mono-custom text-text-tertiary uppercase tracking-wider">
              HTML Source Editor
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {/* Selection stats */}
            {selectionCount.chars > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded bg-accent-green/10 border border-accent-green/20">
                <span className="text-[10px] font-mono-custom text-accent-green uppercase tracking-tighter">Selected:</span>
                <span className="text-xs font-mono-custom font-bold text-accent-green">
                  {selectionCount.words}w · {selectionCount.chars}c
                </span>
              </div>
            )}

            <div className="w-px h-4 mx-1 bg-border-subtle" />
            <ToolbarButton
              onClick={() => setViewMode(viewMode === 'rich' ? 'html' : 'rich')}
              active={viewMode === 'html'}
              title={viewMode === 'rich' ? 'View HTML Source' : 'View Rich Text'}
            >
              <Code size={14} />
            </ToolbarButton>

            <div className="hidden sm:flex items-center gap-3 ml-2 border-l border-border-subtle pl-3">
              <span className="text-xs font-mono-custom text-text-tertiary">
                {wordCount} words · {charCount} chars
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-auto" style={{ minHeight: '300px', maxHeight: '500px' }}>
        {viewMode === 'rich' ? (
          <div className={`p-4 ${showHeadingHighlights ? 'show-heading-highlights' : ''}`}>
            <EditorContent editor={editor} />
          </div>
        ) : (
          <textarea
            value={content}
            onChange={handleHtmlChange}
            readOnly={readOnly}
            className="w-full h-full min-h-[300px] p-4 font-mono-custom text-sm text-text-secondary bg-bg-tertiary/20 outline-none resize-none"
            spellCheck={false}
          />
        )}
      </div>

      {/* Highlight legend (only in rich mode) */}
      {viewMode === 'rich' && (
        <div
          className="px-4 py-3 flex flex-wrap gap-3 border-t border-border-subtle bg-bg-secondary/30"
        >
          <span className="text-xs text-text-tertiary font-mono-custom uppercase tracking-wider mr-2">Highlights:</span>
          {Object.entries(HIGHLIGHT_COLORS).map(([type, color]) => {
            const isHeading = type.startsWith('heading-');
            if (isHeading && !showHeadingHighlights) return null;
            if (!isHeading && highlights.every(h => h.type !== type)) return null;

            return (
              <span key={type} className="flex items-center gap-1.5 text-xs text-text-secondary">
                <span 
                  className="w-3 h-3 rounded-sm inline-block border" 
                  style={{ 
                    background: color, 
                    borderColor: color.startsWith('rgba') ? color.replace('0.2', '0.5').replace('0.3', '0.6') : 'rgba(0,0,0,0.1)',
                  }} 
                />
                {type.replace(/-/g, ' ')}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
