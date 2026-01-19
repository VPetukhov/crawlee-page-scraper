import { CheerioCrawler } from "crawlee";
import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";

export async function scrapePage({
  url,
  includeHtml,
  includeText,
  includeMarkdown,
  maxTextLength,
}) {
  let output;

  const crawler = new CheerioCrawler({
    maxRequestsPerCrawl: 1,
    requestHandlerTimeoutSecs: 30,
    async requestHandler({ request, $, response }) {
      const title = $("title").first().text().trim();
      const headings = $("h1, h2, h3")
        .map((index, element) => $(element).text().trim())
        .get()
        .filter(Boolean);
      const html = $.html();
      let readabilityText;
      let readabilityHtml;

      try {
        const dom = new JSDOM(html, {
          url: request.loadedUrl ?? request.url,
        });
        const article = new Readability(dom.window.document).parse();
        readabilityText = article?.textContent;
        readabilityHtml = article?.content;
        dom.window.close();
      } catch (error) {
        console.warn("Readability parse failed", error);
      }

      const rawText = includeText
        ? (readabilityText ?? $("body").text())
            .replace(/\s+/g, " ")
            .trim()
        : undefined;
      const markdown = includeMarkdown
        ? new TurndownService().turndown(readabilityHtml ?? "")
        : undefined;
      const metaTags = $("meta")
        .map((index, element) => ({ ...element.attribs }))
        .get();

      output = {
        url: request.loadedUrl ?? request.url,
        statusCode: response?.statusCode,
        title,
        headings,
        meta: metaTags,
        text: includeText ? rawText?.slice(0, maxTextLength) : undefined,
        markdown: includeMarkdown ? markdown : undefined,
        html: includeHtml ? html : undefined,
      };
    },
  });

  await crawler.run([url]);

  if (!output) {
    throw new Error("No content scraped");
  }

  if (!includeHtml) {
    delete output.html;
  }

  if (!includeText) {
    delete output.text;
  }

  if (!includeMarkdown) {
    delete output.markdown;
  }

  return output;
}
