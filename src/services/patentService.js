import { extractNumbersWithContext, extractIdentificationType } from './extractionService.js';
import { verifyBatchWithLLM } from './llmService.js';
import logger from '../utils/logger.js';

/**
 * Process all pages and extract patents
 * @param {Object} input - Input object with pages array
 * @returns {Promise<Array>} Array of extracted patents
 */
export async function processPages(input) {
  const startTime = Date.now();
  
  logger.info(`Starting patent extraction for ${input.pages.length} pages`);
  
  // Process all pages in parallel
  const pagePromises = input.pages.map(async (pageData) => {
    const pageStartTime = Date.now();
    const { page: pageNo, text } = pageData;
    
    logger.info(`Processing page ${pageNo}...`);
    
    const candidates = extractNumbersWithContext(text);
    logger.debug(`Found ${candidates.length} candidates on page ${pageNo}`);
    
    if (candidates.length === 0) {
      return { pageNo, results: [] };
    }
    
    // Batch verify with LLM
    const llmStartTime = Date.now();
    const verifications = await verifyBatchWithLLM(candidates);
    const llmTime = Date.now() - llmStartTime;
    logger.debug(`LLM verification completed for page ${pageNo} (${llmTime}ms)`);
    
    // Process results
    const pageResults = [];
    let validCount = 0;
    
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      const verification = verifications[i];
      
      if (verification.isValid) {
        validCount++;
        const identificationType = extractIdentificationType(candidate.context);
        
        pageResults.push({
          identificationType,
          patentNumber: candidate.originalFormat,
          pageNo
        });
      }
    }
    
    const pageTime = Date.now() - pageStartTime;
    logger.info(`Page ${pageNo} complete: ${validCount} patents found (${pageTime}ms)`);
    
    return { pageNo, results: pageResults };
  });
  
  // Wait for all pages to complete
  const allPageResults = await Promise.all(pagePromises);
  
  // Combine results and deduplicate
  const results = [];
  const seen = new Set();
  
  for (const { pageNo, results: pageResults } of allPageResults) {
    for (const result of pageResults) {
      const uniqueKey = `${pageNo}-${result.patentNumber}`;
      if (!seen.has(uniqueKey)) {
        seen.add(uniqueKey);
        results.push(result);
      }
    }
  }
  
  const totalTime = Date.now() - startTime;
  logger.info(`Extraction complete: ${results.length} patents found in ${(totalTime / 1000).toFixed(2)}s`);
  
  return results;
}
