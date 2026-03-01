import config from '../config/env.js';

/**
 * Extract all numbers with context from text
 * @param {string} text - Input text
 * @returns {Array} Array of candidates with context
 */
export function extractNumbersWithContext(text) {
  const cleanText = text.replace(/\n/g, ' ').replace(/\s+/g, ' ');
  const words = cleanText.split(/\s+/);
  
  const candidates = [];
  const { minDigits, contextWords } = config.extraction;
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    
    // Match numbers with various formats
    const hasDigits = /\d/.test(word);
    const hasFormatting = /[\d,\.\/]/.test(word);
    
    if (hasDigits && hasFormatting) {
      // Remove trailing punctuation
      const cleanWord = word.replace(/[;,]+$/, '');
      const cleanNumber = cleanWord.replace(/[,\.]/g, '');
      const digitCount = cleanNumber.replace(/\D/g, '').length;
      
      if (digitCount >= minDigits) {
        // Get context words before
        const beforeStart = Math.max(0, i - contextWords);
        const beforeWords = words.slice(beforeStart, i);
        
        // Get context words after
        const afterEnd = Math.min(words.length, i + contextWords + 1);
        const afterWords = words.slice(i + 1, afterEnd);
        
        candidates.push({
          number: cleanNumber,
          originalFormat: cleanWord,
          before: beforeWords.join(' '),
          after: afterWords.join(' '),
          wordIndex: i
        });
      }
    }
  }
  
  return groupCandidates(candidates);
}

/**
 * Group candidates that are close together (lists)
 * @param {Array} candidates - Array of candidates
 * @returns {Array} Grouped candidates with shared context
 */
function groupCandidates(candidates) {
  const { groupingThreshold } = config.extraction;
  const grouped = [];
  let currentGroup = [];
  
  for (let i = 0; i < candidates.length; i++) {
    const current = candidates[i];
    
    if (currentGroup.length === 0) {
      currentGroup.push(current);
    } else {
      const last = currentGroup[currentGroup.length - 1];
      if (current.wordIndex - last.wordIndex <= groupingThreshold) {
        currentGroup.push(current);
      } else {
        grouped.push(currentGroup);
        currentGroup = [current];
      }
    }
  }
  
  if (currentGroup.length > 0) {
    grouped.push(currentGroup);
  }
  
  // Build final candidates with shared context for lists
  const finalCandidates = [];
  
  for (const group of grouped) {
    if (group.length > 1) {
      // List: share context from first and last
      const first = group[0];
      const last = group[group.length - 1];
      const sharedBefore = first.before;
      const sharedAfter = last.after;
      
      for (const item of group) {
        const context = `${sharedBefore} ${item.originalFormat} ${sharedAfter}`;
        
        finalCandidates.push({
          number: item.number,
          originalFormat: item.originalFormat,
          context: context
        });
      }
    } else {
      // Single number
      const item = group[0];
      finalCandidates.push({
        number: item.number,
        originalFormat: item.originalFormat,
        context: `${item.before} ${item.originalFormat} ${item.after}`
      });
    }
  }
  
  return finalCandidates;
}

/**
 * Extract identification type from context
 * @param {string} context - Context text
 * @returns {string} Identification type
 */
export function extractIdentificationType(context) {
  const patterns = [
    /U\.S\.\s+Provisional\s+Application\s+Nos?\./i,
    /U\.S\.\s+Patent\s+Applications?\s+Publication\s+Nos?\./i,
    /U\.S\.\s+Patent\s+Applications?\s+Nos?\./i,
    /U\.S\.\s+Patents\s+Nos?\./i,
    /U\.S\.\s+Pat\.\s+Nos?\./i,
    /U\.S\.\s+Patent\s+Nos?\./i,
    /PCT\s+Application\s+Nos?\./i
  ];
  
  for (const pattern of patterns) {
    const match = context.match(pattern);
    if (match) {
      return match[0].replace(/\s+/g, ' ').trim();
    }
  }
  
  return 'U.S. Patent';
}
