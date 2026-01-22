# Crawlee Page Scraper API

REST API that accepts a URL and scrapes it using `Crawlee` with `CheerioCrawler`.

## Setup

```bash
npm install
cp .env.example .env
npm run start
```

## Docker

```bash
docker build -t crawlee-page-scraper .
docker run --rm -p 3000:3000 crawlee-page-scraper
```

## Docker Compose

```bash
docker compose up --build
```

## Quick test

```bash
curl -X POST http://localhost:3000/scrape \
  -H "Content-Type: application/json" \
  -d '{"urls":["https://www.connect-wit.ru/it-trendy-gornodobyvayushhej-industrii.html"],"includeText":true,"includeMarkdown":true,"includeHtml":false}'
```

## API

### `POST /scrape`

**Body**

```json
{
  "urls": ["https://example.com"],
  "includeHtml": false,
  "includeText": true,
  "includeMarkdown": false,
  "maxTextLength": 4000
}
```

**Response**

```json
{
  "data": [
    {
      "url": "https://example.com",
      "statusCode": 200,
      "title": "Example Domain",
      "headings": ["Example Domain"],
      "text": "Example Domain ...",
      "markdown": "# Example Domain\n..."
    }
  ]
}
```

### `GET /health`

Simple health check endpoint.

## Notes

- `includeHtml` adds raw HTML to the response (can be large).
- `includeMarkdown` converts Readability HTML to Markdown (via Turndown).
- `maxTextLength` is clamped between 200 and 20000 characters.
