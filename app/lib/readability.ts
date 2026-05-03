/**
 * Flesch-Kincaid Reading Ease Score
 * 206.835 - 1.015*(words/sentences) - 84.6*(syllables/words)
 */
export function fleschKincaidScore(text: string): number {
  const sentences = countSentences(text);
  const words = countWords(text);
  const syllables = countSyllables(text);

  if (sentences === 0 || words === 0) return 0;

  const score = 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);
  return Math.max(0, Math.min(100, Math.round(score * 10) / 10));
}

export function countSentences(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').trim();
  const matches = cleaned.match(/[.!?]+/g);
  return matches ? matches.length : 1;
}

export function countWords(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').trim();
  const words = cleaned.match(/\b\w+\b/g);
  return words ? words.length : 0;
}

export function countSyllables(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').toLowerCase();
  const words = cleaned.match(/\b\w+\b/g) || [];
  return words.reduce((total, word) => total + syllablesInWord(word), 0);
}

function syllablesInWord(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (word.length <= 3) return 1;
  word = word.replace(/e$/, '');
  const vowelGroups = word.match(/[aeiouy]+/g);
  return vowelGroups ? Math.max(1, vowelGroups.length) : 1;
}

export function getAverageSentenceLength(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').trim();
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length === 0) return 0;
  const totalWords = sentences.reduce((sum, s) => {
    const words = s.match(/\b\w+\b/g);
    return sum + (words ? words.length : 0);
  }, 0);
  return Math.round(totalWords / sentences.length);
}

export function getLongSentenceCount(text: string, threshold = 20): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').trim();
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  return sentences.filter(s => {
    const words = s.match(/\b\w+\b/g);
    return words && words.length > threshold;
  }).length;
}

const TRANSITION_WORDS = [
  'additionally', 'also', 'furthermore', 'moreover', 'besides', 'in addition',
  'however', 'nevertheless', 'nonetheless', 'on the other hand', 'on the contrary',
  'in contrast', 'although', 'though', 'even though', 'despite', 'in spite of',
  'therefore', 'thus', 'consequently', 'as a result', 'hence', 'so',
  'first', 'second', 'third', 'finally', 'then', 'next', 'subsequently',
  'for example', 'for instance', 'such as', 'namely', 'specifically',
  'in conclusion', 'to summarize', 'in summary', 'to sum up', 'overall',
  'in other words', 'that is', 'to clarify', 'in fact', 'indeed', 'certainly',
  'similarly', 'likewise', 'in the same way', 'compared to', 'in comparison',
  'above all', 'most importantly', 'especially', 'particularly', 'notably',
];

export function getTransitionWordPercent(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ').toLowerCase();
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length === 0) return 0;
  const withTransition = sentences.filter(sentence =>
    TRANSITION_WORDS.some(tw => sentence.includes(tw))
  );
  return Math.round((withTransition.length / sentences.length) * 100);
}

const PASSIVE_PATTERNS = [
  /\b(is|are|was|were|be|been|being)\s+\w+ed\b/gi,
  /\b(has|have|had)\s+been\s+\w+ed\b/gi,
  /\b(will|would|could|should|may|might|must)\s+be\s+\w+ed\b/gi,
];

export function getPassiveVoicePercent(text: string): number {
  const cleaned = text.replace(/<[^>]+>/g, ' ');
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  if (sentences.length === 0) return 0;
  const withPassive = sentences.filter(sentence =>
    PASSIVE_PATTERNS.some(pattern => {
      pattern.lastIndex = 0;
      return pattern.test(sentence);
    })
  );
  return Math.round((withPassive.length / sentences.length) * 100);
}

export function getParagraphStats(text: string): { count: number; avgLength: number; hasLongParagraphs: boolean } {
  const cleaned = text.replace(/<[^>]+>/g, '\n\n');
  const paragraphs = cleaned.split(/\n\n+/).filter(p => p.trim().length > 10);
  if (paragraphs.length === 0) return { count: 0, avgLength: 0, hasLongParagraphs: false };

  const lengths = paragraphs.map(p => {
    const words = p.match(/\b\w+\b/g);
    return words ? words.length : 0;
  });

  const avg = Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
  const hasLong = lengths.some(l => l > 150);
  return { count: paragraphs.length, avgLength: avg, hasLongParagraphs: hasLong };
}
