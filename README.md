# Patent Extractor API

Extract US patent references from OCR text using LLM validation.

## Features

- Extract patent numbers from paginated text
- LLM-based validation to remove false positives
- Parallel processing for optimal performance
- Production-ready architecture
- Configurable via environment variables

## Project Structure

```
patent-extractor/
├── src/
│   ├── config/
│   │   └── env.js              # Environment configuration
│   ├── middleware/
│   │   ├── errorHandler.js     # Error handling middleware
│   │   └── validator.js        # Request validation
│   ├── routes/
│   │   └── patentRoutes.js     # API routes
│   ├── services/
│   │   ├── extractionService.js # Number extraction logic
│   │   ├── llmService.js       # LLM integration
│   │   └── patentService.js    # Main processing logic
│   ├── utils/
│   │   └── logger.js           # Logging utility
│   ├── app.js                  # Express app setup
│   └── server.js               # Server entry point
├── .env.example                # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Copy `.env.example` to `.env` and configure:
```bash
cp .env.example .env
```

4. Set your OpenRouter API key in `.env`:
```
OPENROUTER_API_KEY=your-api-key-here
```

## Usage

### Start the server

```bash
npm start
```

### Development mode (with auto-reload)

```bash
npm run dev
```

### API Endpoint

**POST** `/api/patents/extract`

**Request Body:**
```json
{
  "pages": [
    {
      "page": 1,
      "text": "Your OCR extracted text here..."
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "results": [
    {
      "identificationType": "U.S. Patent No.",
      "patentNumber": "6,895,280",
      "pageNo": 1
    }
  ]
}
```

### Health Check

**GET** `/api/patents/health`

## Configuration

All configuration is done via environment variables in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `LOG_LEVEL` | Logging level (ERROR, WARN, INFO, DEBUG) | INFO |
| `OPENROUTER_API_KEY` | OpenRouter API key | Required |
| `OPENROUTER_MODEL` | LLM model to use | openai/gpt-3.5-turbo |
| `MIN_PATENT_DIGITS` | Minimum digits for patent number | 6 |
| `CONTEXT_WORDS` | Words before/after number | 5 |
| `BATCH_SIZE` | LLM batch size | 10 |

## Performance

- Processes 29 pages in ~2-3 seconds
- Parallel page processing
- Batched LLM requests
- Optimized for large documents

## License

MIT
