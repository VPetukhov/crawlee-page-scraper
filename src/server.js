import express from "express";
import dotenv from "dotenv";
import { scrapePage } from "./scrape.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/scrape", async (req, res) => {
  const {
    url,
    includeHtml = false,
    includeText = true,
    includeMarkdown = true,
    maxTextLength = 4000,
  } = req.body ?? {};

  console.log("[scrape] request", {
    url,
    includeHtml,
    includeText,
    includeMarkdown,
    maxTextLength,
  });

  if (!isValidUrl(url)) {
    return res.status(422).json({
      error: "Invalid url. Provide a valid http/https URL in the 'url' field.",
    });
  }

  try {
    console.log("[scrape] starting");
    const result = await scrapePage({
      url,
      includeHtml,
      includeText,
      includeMarkdown,
      maxTextLength: clampNumber(maxTextLength, 200, 20000),
    });
    console.log("[scrape] success", {
      statusCode: result.statusCode,
      title: result.title,
      textLength: result.text?.length,
      markdownLength: result.markdown?.length,
      metaCount: result.meta?.length,
    });
    return res.json({ data: result });
  } catch (error) {
    console.error("Scrape failed", error);
    return res.status(500).json({
      error: "Failed to scrape the provided URL.",
    });
  }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Crawlee API listening on port ${port}`);
});

function isValidUrl(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function clampNumber(value, min, max) {
  const numeric = Number(value);
  if (Number.isNaN(numeric)) {
    return min;
  }
  return Math.max(min, Math.min(max, numeric));
}
