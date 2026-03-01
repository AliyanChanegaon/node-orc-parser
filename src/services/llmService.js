import axios from 'axios';
import config from '../config/env.js';
import logger from '../utils/logger.js';
import grokClient from '../client/groqClient.js';
import limit from '../client/llmLimiter.js';
/**
 * Verify a single candidate with LLM
 * @param {Object} candidate - Candidate object
 * @returns {Promise<Object>} Verification result
 */
async function verifyWithLLM(candidate) {
  console.info('Verifying config:', config);

  const prompt = `Analyze if this number is a patent/application citation.

Context: "${candidate.context}"

The number in question is: ${candidate.originalFormat}

A valid patent citation has patent-related keywords BEFORE the number:
- "Patent No.", "Patents Nos.", "Application No.", "Pat. No.", "Publication Nos."

REJECT if:
- No patent keywords before the number
- It's a date, measurement, or random number in a sentence
- Examples to REJECT: "something random 6,895,280", "Attorney Docket No. 6279.335US1"

ACCEPT if:
- Patent keywords appear right before the number
- Examples to ACCEPT: "U.S. Patent No. 6,895,280", "Application No. 63/299,458", "Patents Nos. 6,181,969"

Is this a valid patent citation?

Respond ONLY with JSON:
{"isValid": true}
or
{"isValid": false}`;

  try {
    // ✅ GROK CALL
    const response =
     await limit(() =>grokClient.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content:
            'Validate patent citations. Return {"isValid": true} or {"isValid": false}'
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0,
      max_tokens: config.openRouter.maxTokens
    }));

    const content =
      response.choices[0].message.content.trim();

    const jsonMatch = content.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return JSON.parse(content);

  } catch (error) {
    logger.error('LLM verification error:', error.message);

    /* ===============================
       OPENROUTER FALLBACK (COMMENTED)
    =================================

    try {
      const response = await axios.post(
        config.openRouter.apiUrl,
        {
          model: config.openRouter.model,
          messages: [
            {
              role: 'system',
              content:
                'Validate patent citations. Return {"isValid": true} or {"isValid": false}'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0,
          max_tokens: config.openRouter.maxTokens
        },
        {
          headers: {
            Authorization: `Bearer ${config.openRouter.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: config.openRouter.timeout
        }
      );

      return JSON.parse(
        response.data.choices[0].message.content
      );
    } catch (fallbackError) {
      logger.error('Fallback LLM error:', fallbackError.message);
    }

    */

    return { isValid: false };
  }
}


/**
 * Verify multiple candidates in batch
 * @param {Array} candidates - Array of candidates
 * @returns {Promise<Array>} Array of verification results
 */
export async function verifyBatchWithLLM(candidates) {
  const { batchSize } = config.openRouter;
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
