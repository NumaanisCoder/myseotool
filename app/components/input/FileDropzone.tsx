'use client';

import { useState, useRef } from 'react';
import { Upload, FileText, File, FileCode, X, AlertCircle } from 'lucide-react';

interface FileDropzoneProps {
  onContentParsed: (content: string, filename: string) => void;
}

const FORMAT_ICONS: Record<string, React.ReactNode> = {
  txt: <FileText size={20} className="text-accent-green" />,
  md: <FileCode size={20} className="text-accent-green" />,
  docx: <File size={20} className="text-blue-400" />,
  pdf: <File size={20} className="text-red-400" />,
};

const ACCEPTED = '.txt,.md,.docx,.pdf';

export function FileDropzone({ onContentParsed }: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function processFile(file: File) {
    setIsLoading(true);
    setError(null);
    const ext = file.name.split('.').pop()?.toLowerCase();

    try {
      if (ext === 'txt' || ext === 'md') {
        const text = await file.text();
        let content = text;
        if (ext === 'md') {
          content = text.replace(/^---[\s\S]*?---\n?/, ''); // Simple frontmatter strip
        }
        setUploadedFile(file.name);
        onContentParsed(content, file.name);
      } else if (ext === 'docx') {
        const mammoth = await import('mammoth');
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.convertToHtml({ arrayBuffer });
        setUploadedFile(file.name);
        onContentParsed(result.value, file.name);
      } else if (ext === 'pdf') {
        setError('PDF parsing is not supported client-side without an API. Please copy and paste the text instead.');
      } else {
        setError(`Unsupported format: .${ext}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse file');
    } finally {
      setIsLoading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className="relative cursor-pointer rounded-xl border-2 border-dashed transition-all duration-200 p-10 flex flex-col items-center justify-center gap-4 group"
        style={{
          borderColor: isDragging ? '#00e676' : 'rgba(245,240,232,0.12)',
          background: isDragging ? 'rgba(0,230,118,0.05)' : 'rgba(255,255,255,0.02)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          onChange={handleChange}
          className="hidden"
        />

        {isLoading ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-2 border-accent-green border-t-transparent rounded-full animate-spin" />
            <p className="text-off-white/60 font-mono text-sm">Parsing file...</p>
          </div>
        ) : uploadedFile ? (
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-accent-green/10 flex items-center justify-center">
              <FileText size={24} className="text-accent-green" />
            </div>
            <div className="text-center">
              <p className="text-off-white font-medium">{uploadedFile}</p>
              <p className="text-off-white/40 text-sm mt-1">Content loaded • Click to replace</p>
            </div>
          </div>
        ) : (
          <>
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-105"
              style={{ background: 'rgba(0,230,118,0.08)', border: '1px solid rgba(0,230,118,0.15)' }}
            >
              <Upload size={28} className="text-accent-green" />
            </div>
            <div className="text-center">
              <p className="text-off-white font-medium">Drop your file here</p>
              <p className="text-off-white/40 text-sm mt-1">or click to browse</p>
            </div>
            <div className="flex gap-3">
              {['txt', 'md', 'docx', 'pdf'].map((ext) => (
                <div
                  key={ext}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
                >
                  {FORMAT_ICONS[ext]}
                  <span className="text-off-white/60">.{ext}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
          <AlertCircle size={16} className="text-amber-400 mt-0.5 flex-shrink-0" />
          <p className="text-amber-300/90 text-sm">{error}</p>
        </div>
      )}
    </div>
  );
}
