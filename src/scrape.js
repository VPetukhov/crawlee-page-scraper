import { CheerioCrawler, RequestList } from "crawlee";
import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";
import TurndownService from "turndown";

export async function scrapePage({
  urls,
  includeHtml,
  includeText,
  includeMarkdown,
  maxTextLength,
}) {
  const outputs = new Array(urls.length);

  const requestList = await RequestList.open(
    null,
    urls.map((url, index) => ({
      url,
      userData: { index },
    }))
  );

  const crawler = new CheerioCrawler({
    requestList,
    maxRequestsPerCrawl: urls.length,
    requestHandlerTimeoutSecs: 30,
    maxConcurrency: 10,
    maxRequestsPerMinute: 1200,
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

      const result = {
        url: request.loadedUrl ?? request.url,
        statusCode: response?.statusCode,
        title,
        headings,
        meta: metaTags,
        text: includeText ? rawText?.slice(0, maxTextLength) : undefined,
        markdown: includeMarkdown ? markdown : undefined,
        html: includeHtml ? html : undefined,
      };

      outputs[request.userData.index] = result;
    },
    failedRequestHandler({ request }) {
      console.warn("[scrape] failed to download", request.url);
      outputs[request.userData.index] = [];
    },
  });

  await crawler.run();

  return outputs.map((item) => item ?? []);
}
