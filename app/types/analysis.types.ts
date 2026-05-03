export type Impact = 'high' | 'medium' | 'low';
export type SuggestionCategory = 'keywords' | 'structure' | 'readability' | 'contentDepth' | 'technical';
export type HighlightType = 
  | 'missing-keyword' 
  | 'long-sentence' 
  | 'well-optimized' 
  | 'passive-voice' 
  | 'keyword-stuffing'
  | 'heading-h1'
  | 'heading-h2'
  | 'heading-h3';
export type InputMode = 'editor' | 'upload' | 'paste';
export type RewriteType = 'title' | 'meta' | 'intro' | 'conclusion' | 'full';

export interface Suggestion {
  id: string;
  category: SuggestionCategory;
  impact: Impact;
  issue: string;
  fix: string;
  location: string;
  autoFixable: boolean;
  autoFixValue?: string;
}

export interface ContentHighlight {
  type: HighlightType;
  text: string;
  suggestion: string;
}

export interface KeywordDensity {
  word: string;
  count: number;
  density: number;
}

export interface KeywordDetails {
  primaryDensity: number;
  primaryCount: number;
  inTitle: boolean;
  inFirst100Words: boolean;
  inLastParagraph: boolean;
  inSubheadings: boolean;
  inMetaDescription: boolean;
  inImageAlt: boolean;
  secondaryUsage: Record<string, number>;
  stuffingDetected: boolean;
  semanticScore: number;
  lsiSuggestions: string[];
}

export interface StructureDetails {
  hasTitle: boolean;
  titleLength: number;
  hasMetaDescription: boolean;
  metaDescriptionLength: number;
  h1Count: number;
  h2Count: number;
  h3Count: number;
  hierarchyValid: boolean;
  hasLongParagraphs: boolean;
  hasIntroWithKeyword: boolean;
  hasConclusionOrCTA: boolean;
}

export interface ReadabilityDetails {
  fleschKincaidScore: number;
  avgSentenceLength: number;
  longSentenceCount: number;
  passiveVoicePercent: number;
  transitionWordPercent: number;
  paragraphCount: number;
  avgParagraphLength: number;
}

export interface ContentDepthDetails {
  wordCount: number;
  targetWordCount: string;
  hasStatistics: boolean;
  hasExamples: boolean;
  hasQuotes: boolean;
  hasLists: boolean;
  questionSubheadingsCount: number;
  internalLinkSuggestions: string[];
  externalLinkSuggestions: string[];
  hasMediaPlaceholders: boolean;
}

export interface TechnicalDetails {
  suggestedSlug: string;
  schemaRecommendations: string[];
  ogMetaSuggestions: string[];
  twitterCardSuggestions: string[];
  canonicalReminder: string;
}

export interface CategoryScore<T> {
  score: number;
  details: T;
}

export interface AnalysisResult {
  overallScore: number;
  categories: {
    keywords: CategoryScore<KeywordDetails>;
    structure: CategoryScore<StructureDetails>;
    readability: CategoryScore<ReadabilityDetails>;
    contentDepth: CategoryScore<ContentDepthDetails>;
    technical: CategoryScore<TechnicalDetails>;
  };
  suggestions: Suggestion[];
  highlights: ContentHighlight[];
  densityMap: KeywordDensity[]; // New: For the heatmap feature
}

export interface AnalysisInput {
  content: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  contentType?: string;
  targetUrl?: string;
}

export interface RewriteResult {
  variants: [string, string, string];
}

export interface ParsedFile {
  content: string;
  format: string;
}
