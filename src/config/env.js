import dotenv from 'dotenv';

dotenv.config();

const config = {
  port: process.env.PORT || 3000,
  openRouter: {
    apiKey: process.env.OPENROUTER_API_KEY,
    apiUrl: process.env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions',
    model: process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free',
    timeout: parseInt(process.env.OPENROUTER_TIMEOUT || '5000', 10),
    maxTokens: parseInt(process.env.OPENROUTER_MAX_TOKENS || '20', 10),
    batchSize: parseInt(process.env.BATCH_SIZE || '10', 10)
  },
  xapi: {
    apiKey: process.env.X_API_KEY,
    baseURL: process.env.X_BASE_URL
  },
  grok: {
    apiKey: process.env.GROK_API_KEY,
    baseURL: process.env.GROK_BASE_URL
  },
  extraction: {
    minDigits: parseInt(process.env.MIN_PATENT_DIGITS || '6', 10),
    contextWords: parseInt(process.env.CONTEXT_WORDS || '5', 10),
    groupingThreshold: parseInt(process.env.GROUPING_THRESHOLD || '2', 10)
  }
};

// Validate required environment variables
if (!config.openRouter.apiKey) {
  throw new Error('OPENROUTER_API_KEY environment variable is required');
}

export default config;
