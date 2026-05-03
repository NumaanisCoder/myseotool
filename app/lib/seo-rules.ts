import type {
  AnalysisInput,
  AnalysisResult,
  KeywordDetails,
  StructureDetails,
  ReadabilityDetails,
  ContentDepthDetails,
  TechnicalDetails,
  Suggestion,
  ContentHighlight,
  KeywordDensity,
} from '../types/analysis.types';
import {
  fleschKincaidScore,
  countWords,
  getAverageSentenceLength,
  getLongSentenceCount,
  getPassiveVoicePercent,
  getTransitionWordPercent,
  getParagraphStats,
} from './readability';

// ── Utility helpers ──────────────────────────────────────────────────────────

function stripHtml(html: string): string {
  if (!html) return '';
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractTagContent(html: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'gi');
  const results: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]+>/g, '').trim();
    results.push(text);
  }
  return results;
}

function keywordDensity(text: string, keyword: string): number {
  const words = text.toLowerCase().match(/\b\w+\b/g) || [];
  if (words.length === 0 || !keyword) return 0;

  const textLower = text.toLowerCase();
  let count = 0;
  let pos = 0;
  const kwLower = keyword.toLowerCase();
  while ((pos = textLower.indexOf(kwLower, pos)) !== -1) {
    count++;
    pos += keyword.length;
  }
  return Math.round((count / words.length) * 100 * 10) / 10;
}

function keywordCount(text: string, keyword: string): number {
  if (!keyword) return 0;
  const lower = text.toLowerCase();
  const kw = keyword.toLowerCase();
  let count = 0;
  let pos = 0;
  while ((pos = lower.indexOf(kw, pos)) !== -1) {
    count++;
    pos += kw.length;
  }
  return count;
}

function calculateDensityMap(text: string): KeywordDensity[] {
  const words = text.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  if (words.length === 0) return [];

  const stopWords = new Set(['the', 'and', 'for', 'with', 'this', 'that', 'your', 'from', 'they', 'have', 'will', 'about', 'there', 'their']);
  const counts: Record<string, number> = {};
  
  words.forEach(w => {
    if (stopWords.has(w)) return;
    counts[w] = (counts[w] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([word, count]) => ({
      word,
      count,
      density: Math.round((count / words.length) * 100 * 10) / 10
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// ── Per-category analysis ───────────────────────────────────────────────────

export function analyzeKeywords(input: AnalysisInput): KeywordDetails {
  const plain = stripHtml(input.content);
  const words = plain.split(/\s+/);
  const density = keywordDensity(plain, input.primaryKeyword);
  const count = keywordCount(plain, input.primaryKeyword);

  const h1s = extractTagContent(input.content, 'h1');
  const h2s = extractTagContent(input.content, 'h2');
  const h3s = extractTagContent(input.content, 'h3');
  const allHeadings = [...h1s, ...h2s, ...h3s].join(' ');
  const first100 = words.slice(0, 100).join(' ');
  const lastPara = words.slice(-50).join(' ');

  const secondaryUsage: Record<string, number> = {};
  for (const kw of input.secondaryKeywords) {
    secondaryUsage[kw] = keywordCount(plain, kw);
  }

  const primaryKwLower = input.primaryKeyword.toLowerCase();
  const inTitle = h1s.some(h => h.toLowerCase().includes(primaryKwLower));

  return {
    primaryDensity: density,
    primaryCount: count,
    inTitle,
    inFirst100Words: first100.toLowerCase().includes(primaryKwLower),
    inLastParagraph: lastPara.toLowerCase().includes(primaryKwLower),
    inSubheadings: allHeadings.toLowerCase().includes(primaryKwLower),
    inMetaDescription: false,
    inImageAlt: /alt="[^"]*"/i.test(input.content) &&
      input.content.toLowerCase().includes(`alt="${primaryKwLower}`),
    secondaryUsage,
    stuffingDetected: density > 3,
    semanticScore: 0,
    lsiSuggestions: [],
  };
}

export function analyzeStructure(input: AnalysisInput): StructureDetails {
  const h1s = extractTagContent(input.content, 'h1');
  const h2s = extractTagContent(input.content, 'h2');
  const h3s = extractTagContent(input.content, 'h3');
  const { hasLongParagraphs } = getParagraphStats(input.content);
  const plain = stripHtml(input.content);
  const words = plain.split(/\s+/);
  const first100 = words.slice(0, 100).join(' ');

  return {
    hasTitle: h1s.length > 0,
    titleLength: h1s[0] ? h1s[0].length : 0,
    hasMetaDescription: false,
    metaDescriptionLength: 0,
    h1Count: h1s.length,
    h2Count: h2s.length,
    h3Count: h3s.length,
    hierarchyValid: h1s.length === 1,
    hasLongParagraphs,
    hasIntroWithKeyword: first100.toLowerCase().includes(input.primaryKeyword.toLowerCase()),
    hasConclusionOrCTA: /\b(conclusion|summary|to sum up|in summary|get started|learn more|contact us|sign up|try now)\b/i.test(plain),
  };
}

export function analyzeReadability(content: string): ReadabilityDetails {
  const { count, avgLength } = getParagraphStats(content);
  return {
    fleschKincaidScore: fleschKincaidScore(content),
    avgSentenceLength: getAverageSentenceLength(content),
    longSentenceCount: getLongSentenceCount(content),
    passiveVoicePercent: getPassiveVoicePercent(content),
    transitionWordPercent: getTransitionWordPercent(content),
    paragraphCount: count,
    avgParagraphLength: avgLength,
  };
}

export function analyzeContentDepth(input: AnalysisInput): ContentDepthDetails {
  const plain = stripHtml(input.content);
  const wc = countWords(input.content);

  return {
    wordCount: wc,
    targetWordCount: wc < 500 ? '1000–1500 words recommended' : wc < 1000 ? '1500–2000 words for competitive keywords' : 'Good length',
    hasStatistics: /\b\d+(%|percent|million|billion|thousand|k\b)/i.test(plain),
    hasExamples: /\b(for example|for instance|such as|e\.g\.|i\.e\.)\b/i.test(plain),
    hasQuotes: /"[^"]{20,}"/.test(plain) || /['"][^'"]{20,}['"]/.test(plain),
    hasLists: /<[uo]l/i.test(input.content) || /^\s*[-*•]/m.test(plain),
    questionSubheadingsCount: [...(input.content.match(/<h[2-6][^>]*>[^<]*\?[^<]*<\/h[2-6]>/gi) || [])].length,
    internalLinkSuggestions: ['Relevant internal topic 1', 'Relevant internal topic 2'],
    externalLinkSuggestions: ['High authority source 1', 'High authority source 2'],
    hasMediaPlaceholders: /<img/i.test(input.content) || /\[image\]/i.test(plain),
  };
}

export function analyzeTechnical(input: AnalysisInput): TechnicalDetails {
  const h1s = extractTagContent(input.content, 'h1');
  const titleText = h1s[0] || input.primaryKeyword;
  const plain = stripHtml(input.content);
  const hasQuestions = /\?/.test(plain);

  const schemas: string[] = ['Article'];
  if (hasQuestions) schemas.push('FAQPage');
  if (/step\s*\d|how to/i.test(plain)) schemas.push('HowTo');

  return {
    suggestedSlug: slugify(titleText),
    schemaRecommendations: schemas,
    ogMetaSuggestions: [
      `og:title = "${titleText}"`,
      `og:description = "Check out this article on ${input.primaryKeyword}"`,
      `og:type = "article"`,
    ],
    twitterCardSuggestions: [
      `twitter:card = "summary_large_image"`,
      `twitter:title = "${titleText}"`,
    ],
    canonicalReminder: 'Ensure your canonical tag matches the final published URL.',
  };
}

// ── Scoring helpers ───────────────────────────────────────────────────────────

function scoreKeywords(details: KeywordDetails): number {
  let score = 0;
  const d = details.primaryDensity;
  if (d >= 1 && d <= 2) score += 30;
  else if (d > 0 && d < 3) score += 15;

  if (details.inTitle) score += 20;
  if (details.inFirst100Words) score += 15;
  if (details.inLastParagraph) score += 10;
  if (details.inSubheadings) score += 15;
  if (!details.stuffingDetected) score += 10;
  return Math.min(100, score);
}

function scoreStructure(details: StructureDetails): number {
  let score = 0;
  if (details.hasTitle) score += 20;
  const tl = details.titleLength;
  if (tl >= 50 && tl <= 60) score += 20;
  else if (tl > 0) score += 10;
  if (details.h1Count === 1) score += 20;
  if (details.hierarchyValid) score += 10;
  if (!details.hasLongParagraphs) score += 10;
  if (details.hasIntroWithKeyword) score += 10;
  if (details.hasConclusionOrCTA) score += 10;
  return Math.min(100, score);
}

function scoreReadability(details: ReadabilityDetails): number {
  let score = 0;
  const fk = details.fleschKincaidScore;
  if (fk >= 60) score += 30;
  else if (fk >= 40) score += 20;
  else score += 10;
  const asl = details.avgSentenceLength;
  if (asl <= 20) score += 20;
  else if (asl <= 25) score += 10;
  const pv = details.passiveVoicePercent;
  if (pv <= 10) score += 25;
  else if (pv <= 20) score += 15;
  const tw = details.transitionWordPercent;
  if (tw >= 30) score += 25;
  else if (tw >= 20) score += 15;
  return Math.min(100, score);
}

function scoreContentDepth(details: ContentDepthDetails): number {
  let score = 0;
  const wc = details.wordCount;
  if (wc >= 1000) score += 30;
  else if (wc >= 500) score += 15;
  if (details.hasStatistics) score += 15;
  if (details.hasExamples) score += 15;
  if (details.hasLists) score += 15;
  if (details.hasQuotes) score += 15;
  if (details.hasMediaPlaceholders) score += 10;
  return Math.min(100, score);
}

function scoreTechnical(details: TechnicalDetails): number {
  let score = 50;
  if (details.schemaRecommendations.length > 0) score += 25;
  if (details.ogMetaSuggestions.length > 0) score += 25;
  return Math.min(100, score);
}

// ── Suggestion Generation ────────────────────────────────────────────────────

function generateSuggestions(
  keywords: KeywordDetails,
  structure: StructureDetails,
  readability: ReadabilityDetails,
  depth: ContentDepthDetails,
  tech: TechnicalDetails,
  primaryKeyword: string
): Suggestion[] {
  const suggestions: Suggestion[] = [];

  if (!keywords.inTitle) {
    suggestions.push({
      id: 'kw1',
      category: 'keywords',
      impact: 'high',
      issue: 'Primary keyword missing from H1 title',
      fix: `Include "${primaryKeyword}" in your main H1 heading.`,
      location: 'H1 Header',
      autoFixable: false,
    });
  }
  if (keywords.primaryDensity < 1) {
    suggestions.push({
      id: 'kw2',
      category: 'keywords',
      impact: 'medium',
      issue: 'Low keyword density',
      fix: `Increase the usage of "${primaryKeyword}" naturally throughout the text.`,
      location: 'Body text',
      autoFixable: false,
    });
  }
  if (keywords.stuffingDetected) {
    suggestions.push({
      id: 'kw3',
      category: 'keywords',
      impact: 'high',
      issue: 'Keyword stuffing detected',
      fix: `Reduce the usage of "${primaryKeyword}" to avoid search engine penalties. Target 1-2%.`,
      location: 'Body text',
      autoFixable: false,
    });
  }

  if (structure.h1Count !== 1) {
    suggestions.push({
      id: 'st1',
      category: 'structure',
      impact: 'high',
      issue: structure.h1Count === 0 ? 'Missing H1 tag' : 'Multiple H1 tags found',
      fix: 'Ensure your page has exactly one H1 tag for the main title.',
      location: 'Headings',
      autoFixable: false,
    });
  }
  if (structure.titleLength < 50 || structure.titleLength > 60) {
    suggestions.push({
      id: 'st2',
      category: 'structure',
      impact: 'medium',
      issue: 'H1 title length is not optimal',
      fix: 'Aim for a title length between 50 and 60 characters.',
      location: 'H1 Header',
      autoFixable: false,
    });
  }

  if (readability.fleschKincaidScore < 60) {
    suggestions.push({
      id: 'rd1',
      category: 'readability',
      impact: 'medium',
      issue: 'Content is difficult to read',
      fix: 'Use shorter sentences and simpler vocabulary to improve reading ease.',
      location: 'Global',
      autoFixable: false,
    });
  }
  if (readability.passiveVoicePercent > 20) {
    suggestions.push({
      id: 'rd2',
      category: 'readability',
      impact: 'low',
      issue: 'High passive voice usage',
      fix: 'Try to use active voice for clearer and more engaging writing.',
      location: 'Sentences',
      autoFixable: false,
    });
  }

  if (depth.wordCount < 1000) {
    suggestions.push({
      id: 'dp1',
      category: 'contentDepth',
      impact: 'high',
      issue: 'Word count is low for competitive SEO',
      fix: 'Expand your content to provide more value. Aim for 1000+ words.',
      location: 'Body text',
      autoFixable: false,
    });
  }
  if (!depth.hasLists) {
    suggestions.push({
      id: 'dp2',
      category: 'contentDepth',
      impact: 'medium',
      issue: 'No lists or bullet points found',
      fix: 'Use lists to break up text and make information easier to scan.',
      location: 'Structure',
      autoFixable: false,
    });
  }

  return suggestions;
}

// ── Highlight Generation ────────────────────────────────────────────────────

function generateHighlights(content: string, readability: ReadabilityDetails): ContentHighlight[] {
  const highlights: ContentHighlight[] = [];
  const plain = stripHtml(content);
  const sentences = plain.split(/[.!?]+/).filter(s => s.trim().length > 0);

  sentences.forEach(sentence => {
    const words = sentence.trim().split(/\s+/);
    if (words.length > 25) {
      highlights.push({
        type: 'long-sentence',
        text: sentence.trim().slice(0, 50) + '...',
        suggestion: 'Consider breaking this sentence into two shorter ones.',
      });
    }
  });

  const headingRegex = /<(h[1-3])[^>]*>([\s\S]*?)<\/\1>/gi;
  let hMatch;
  while ((hMatch = headingRegex.exec(content)) !== null) {
    const level = hMatch[1].toLowerCase();
    highlights.push({
      type: `heading-${level}` as any,
      text: hMatch[2].replace(/<[^>]+>/g, '').trim(),
      suggestion: `${level.toUpperCase()} Heading`,
    });
  }

  return highlights;
}

// ── Build final result ───────────────────────────────────────────────────────

export function analyzeContent(input: AnalysisInput): AnalysisResult {
  const keywordDetails = analyzeKeywords(input);
  const structureDetails = analyzeStructure(input);
  const readabilityDetails = analyzeReadability(input.content);
  const contentDepthDetails = analyzeContentDepth(input);
  const technicalDetails = analyzeTechnical(input);

  const ks = scoreKeywords(keywordDetails);
  const ss = scoreStructure(structureDetails);
  const rs = scoreReadability(readabilityDetails);
  const cs = scoreContentDepth(contentDepthDetails);
  const ts = scoreTechnical(technicalDetails);

  const overall = Math.round(ks * 0.30 + ss * 0.25 + rs * 0.20 + cs * 0.15 + ts * 0.10);

  const suggestions = generateSuggestions(
    keywordDetails,
    structureDetails,
    readabilityDetails,
    contentDepthDetails,
    technicalDetails,
    input.primaryKeyword
  );

  const highlights = generateHighlights(input.content, readabilityDetails);
  const densityMap = calculateDensityMap(stripHtml(input.content));

  return {
    overallScore: overall,
    categories: {
      keywords: { score: ks, details: keywordDetails },
      structure: { score: ss, details: structureDetails },
      readability: { score: rs, details: readabilityDetails },
      contentDepth: { score: cs, details: contentDepthDetails },
      technical: { score: ts, details: technicalDetails },
    },
    suggestions,
    highlights,
    densityMap,
  };
}

export function buildPartialResult(input: AnalysisInput): AnalysisResult {
  return analyzeContent(input);
}
