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
    urls,
    includeHtml = false,
    includeText = true,
    includeMarkdown = true,
    maxTextLength = 4000,
  } = req.body ?? {};

  console.log("[scrape] request", {
    urlCount: Array.isArray(urls) ? urls.length : 0,
    includeHtml,
    includeText,
    includeMarkdown,
    maxTextLength,
  });

  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(422).json({
      error: "Invalid urls. Provide a non-empty array of http/https URLs in the 'urls' field.",
    });
  }

  const invalidUrls = urls.filter((value) => !isValidUrl(value));
  if (invalidUrls.length > 0) {
    return res.status(422).json({
      error: "One or more URLs are invalid. Provide only valid http/https URLs.",
      invalidUrls,
    });
  }

  try {
    console.log("[scrape] starting");
    const result = await scrapePage({
      urls,
      includeHtml,
      includeText,
      includeMarkdown,
      maxTextLength: clampNumber(maxTextLength, 200, 20000),
    });
    console.log("[scrape] success", {
      resultCount: result.length,
      textLengths: result.map((item) => item.text?.length ?? 0),
      markdownLengths: result.map((item) => item.markdown?.length ?? 0),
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
