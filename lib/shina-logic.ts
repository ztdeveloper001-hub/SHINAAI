/**
 * Shina Linguistic Logic & OCR Correction Engine
 */

// 1. Character Confusion Matrix (Common OCR errors in Shina/Urdu script)
export const CONFUSION_MATRIX: Record<string, string[]> = {
  'ٹ': ['ت', 'ب', 'پ'],
  'ت': ['ٹ', 'ب', 'پ', 'ن'],
  'ک': ['گ', 'ل'],
  'گ': ['ک', 'ل'],
  'ہ': ['ھ', 'ہ'],
  'ھ': ['ہ'],
  'و': ['ؤ', 'ر'],
  'ر': ['ز', 'ڑ', 'و'],
  'ن': ['ں', 'ت', 'ب'],
  'ی': ['ے', 'ئ'],
  'ے': ['ی'],
};

// 2. Shina Lexicon (Simplified for demo, would be a large JSON in production)
export const SHINA_LEXICON: Record<string, string> = {
  'کھٹ': 'کھَٹَک',
  'برو': 'بروٗ',
  'کہن': 'کہٕن',
  'کہنک': 'کہٕنٕک',
  'گانو': 'گانوٗ',
  'بجو': 'بجوٗ',
  'وانو': 'وانوٗ',
  'رانو': 'رانوٗ',
  'کھانو': 'کھانوٗ',
};

// 3. Grammar Patterns & Morphological Rules
export const SHINA_GRAMMAR_RULES = [
  { pattern: /نک$/, replacement: 'نٕک', description: 'Retroflex n suffix' },
  { pattern: /ہن$/, replacement: 'ہٕن', description: 'Plural/Honorific ending' },
];

/**
 * Normalizes common OCR errors based on rules and confusion matrix
 */
export function normalizeText(text: string): string {
  let normalized = text;
  // Rule-based normalization
  normalized = normalized.replace(/ھ/g, 'ہ'); // Standardize h
  // Add more rules as needed
  return normalized;
}

/**
 * Levenshtein Distance for Lexicon Matching
 */
export function getEditDistance(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

/**
 * Suggests corrections based on lexicon and edit distance
 */
export function suggestCorrection(word: string): string {
  if (SHINA_LEXICON[word]) return SHINA_LEXICON[word];

  let bestMatch = word;
  let minDistance = 3; // Threshold

  for (const entry in SHINA_LEXICON) {
    const dist = getEditDistance(word, entry);
    if (dist < minDistance) {
      minDistance = dist;
      bestMatch = SHINA_LEXICON[entry];
    }
  }

  return bestMatch;
}

/**
 * Validates Shina grammar and returns a confidence score adjustment
 */
export function validateGrammar(text: string): { isValid: boolean; suggestion?: string } {
  for (const rule of SHINA_GRAMMAR_RULES) {
    if (rule.pattern.test(text)) {
      return { 
        isValid: false, 
        suggestion: text.replace(rule.pattern, rule.replacement) 
      };
    }
  }
  return { isValid: true };
}

/**
 * Calculates character-level differences for discrepancy detection
 */
export function calculateDiff(ocr: string, corrected: string) {
  // Simple implementation using Levenshtein-like alignment
  const diffs = [];
  const maxLength = Math.max(ocr.length, corrected.length);
  
  for (let i = 0; i < maxLength; i++) {
    if (ocr[i] !== corrected[i]) {
      diffs.push({
        pos: i,
        ocr: ocr[i] || '',
        corrected: corrected[i] || ''
      });
    }
  }
  return diffs;
}
