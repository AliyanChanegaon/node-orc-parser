import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const PORT = process.env.PORT || 3000;

if (!OPENROUTER_API_KEY) {
  console.error('ERROR: OPENROUTER_API_KEY not set!');
  process.exit(1);
}

// Extract all numbers and their context (5 words before and after)
function extractNumbersWithContext(text) {
  const cleanText = text.replace(/\n/g, ' ').replace(/\s+/g, ' ');
  const words = cleanText.split(/\s+/);
  
  const candidates = [];
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    
    // Match numbers with various formats: 6,895,280 or 63/299,458 or 2012/0197375
    const hasDigits = /\d/.test(word);
    const hasFormatting = /[\d,\.\/]/.test(word);
    
    if (hasDigits && hasFormatting) {
      // Remove trailing punctuation (semicolons, commas at end)
      const cleanWord = word.replace(/[;,]+$/, '');
      const cleanNumber = cleanWord.replace(/[,\.]/g, ''); // Remove commas/dots but keep slashes
      const digitCount = cleanNumber.replace(/\D/g, '').length;
      
      // Must have at least 6 digits to be a potential patent
      if (digitCount >= 6) {
        // Get 5 words before
        const beforeStart = Math.max(0, i - 5);
        const beforeWords = words.slice(beforeStart, i);
        
        // Get 5 words after
        const afterEnd = Math.min(words.length, i + 6);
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
  
  // Group numbers that are close together (lists separated by semicolons/commas)
  const grouped = [];
  let currentGroup = [];
  
  for (let i = 0; i < candidates.length; i++) {
    const current = candidates[i];
    
    if (currentGroup.length === 0) {
      currentGroup.push(current);
    } else {
      const last = currentGroup[currentGroup.length - 1];
      // If numbers are within 2 words of each other (separated by ; or ,), they're in a list
      if (current.wordIndex - last.wordIndex <= 2) {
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
        // For each number in the list, show its actual position in context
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

// Extract identification type from context
function extractIdentificationType(context) {
  // Look for patent-related phrases in the context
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

// Verify multiple candidates with LLM in batch
async function verifyBatchWithLLM(candidates) {
  // Process in batches of 10 to avoid overwhelming the API
  const batchSize = 10;
  const results = [];
  
  for (let i = 0; i < candidates.length; i += batchSize) {
    const batch = candidates.slice(i, i + batchSize);
    
    // Process batch in parallel
    const batchPromises = batch.map(candidate => verifyWithLLM(candidate));
    const batchResults = await Promise.all(batchPromises);
    
    results.push(...batchResults);
  }
  
  return results;
}

// Verify with LLM (optimized prompt)
async function verifyWithLLM(candidate) {
  const prompt = `Analyze if this number is a patent/application citation.

Context: "${candidate.context}"

The number in question is: ${candidate.originalFormat}

A valid patent citation has patent-related keywords BEFORE the number:
- "Patent No.", "Patents Nos.", "Application No.", "Pat. No.", "Publication Nos."

REJECT if:
- No patent keywords before the number
- It's a date, measurement, or random number in a sentence
- Examples to REJECT: "why are you gay 6,895,280", "Attorney Docket No. 6279.335US1"

ACCEPT if:
- Patent keywords appear right before the number
- Examples to ACCEPT: "U.S. Patent No. 6,895,280", "Application No. 63/299,458", "Patents Nos. 6,181,969"

Is this a valid patent citation?

Respond ONLY with JSON:
{"isValid": true}
or
{"isValid": false}`;

  try {
    const response = await axios.post(
      OPENROUTER_URL,
      {
        model: 'openai/gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You validate patent citations. Only return true if patent keywords (Patent, Application, etc.) appear before the number. Reject attorney docket numbers, dates, and random numbers.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0,
        max_tokens: 50
      },
      {
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Patent Extractor'
        },
        timeout: 5000
      }
    );

    const content = response.data.choices[0].message.content.trim();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(content);
  } catch (error) {
    console.error('LLM error:', error.message);
    return { isValid: false };
  }
}

// Main processing
async function processPages(input) {
  const startTime = Date.now();
  
  console.log(`\n=== Starting patent extraction ===`);
  console.log(`Total pages: ${input.pages.length}`);
  
  // Process all pages in parallel
  const pagePromises = input.pages.map(async (pageData) => {
    const pageStartTime = Date.now();
    const pageNo = pageData.page;
    const text = pageData.text;
    
    console.log(`\nProcessing page ${pageNo}...`);
    
    const extractStartTime = Date.now();
    const candidates = extractNumbersWithContext(text);
    const extractTime = Date.now() - extractStartTime;
    console.log(`  Found ${candidates.length} number candidates (${extractTime}ms)`);
    
    if (candidates.length === 0) {
      return { pageNo, results: [] };
    }
    
    console.log(`  Verifying ${candidates.length} candidates...`);
    
    // Batch verify with LLM
    const llmStartTime = Date.now();
    const verifications = await verifyBatchWithLLM(candidates);
    const llmTime = Date.now() - llmStartTime;
    console.log(`  LLM verification completed (${llmTime}ms)`);
    
    // Process results
    const pageResults = [];
    let validCount = 0;
    
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      const verification = verifications[i];
      
      if (verification.isValid) {
        validCount++;
        console.log(`    ✓ ${candidate.originalFormat}`);
        
        const identificationType = extractIdentificationType(candidate.context);
        
        pageResults.push({
          identificationType: identificationType,
          patentNumber: candidate.originalFormat,
          pageNo: pageNo
        });
      }
    }
    
    const pageTime = Date.now() - pageStartTime;
    console.log(`  Page ${pageNo} complete: ${validCount} patents found (${pageTime}ms total)`);
    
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
  console.log(`\n=== Extraction complete ===`);
  console.log(`Total patents found: ${results.length}`);
  console.log(`Total time: ${totalTime}ms (${(totalTime / 1000).toFixed(2)}s)`);
  console.log(`Average per page: ${(totalTime / input.pages.length).toFixed(0)}ms`);
  console.log(`Speedup: ~${(21300 / totalTime).toFixed(1)}x faster`);
  
  return results;
}

// POST endpoint
app.post('/extract-patents', async (req, res) => {
  try {
    const input = req.body;
    
    if (!input.pages || !Array.isArray(input.pages)) {
      return res.status(400).json({ error: 'Invalid input format' });
    }
    
    const results = await processPages(input);
    
    res.json({
      success: true,
      results: results
    });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Patent extractor server running on port ${PORT}`);
  console.log(`POST to http://localhost:${PORT}/extract-patents`);
});

export { processPages };
