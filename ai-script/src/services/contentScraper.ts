import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ScrapedArticle {
  url: string;
  title: string;
  content: string;
  metadata: ArticleMetadata;
}

export interface ArticleMetadata {
  wordCount: number;
  headings: HeadingInfo[];
  hasImages: boolean;
  imageCount: number;
  hasVideo: boolean;
  publishDate?: string;
  author?: string;
  estimatedReadTime: number;
}

export interface HeadingInfo {
  level: number;
  text: string;
}

class ContentScraper {
  private readonly MAX_CONTENT_LENGTH = 50000;
  private readonly MIN_CONTENT_LENGTH = 200;

  async scrapeArticle(url: string): Promise<ScrapedArticle> {
    try {
      console.log(`    Fetching: ${url}`);

      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
        },
        timeout: 15000,
        maxRedirects: 5,
      });

      const $ = cheerio.load(response.data);

      // Remove unwanted elements
      this.cleanDocument($);

      const title = this.extractTitle($);
      const content = this.extractContent($);
      const metadata = this.extractMetadata($, content);

      console.log(`    Extracted: "${title.substring(0, 50)}..." (${metadata.wordCount} words)`);

      return {
        url,
        title,
        content: content.substring(0, this.MAX_CONTENT_LENGTH),
        metadata,
      };
    } catch (error: any) {
      console.error(`    Failed to scrape ${url}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Clean the document by removing non-content elements
   */
  private cleanDocument($: cheerio.CheerioAPI): void {
    // Remove scripts, styles, and other non-content elements
    $(
      'script, style, nav, footer, header, aside, iframe, video, audio, ' +
      'form, button, input, select, textarea, ' +
      '.sidebar, .advertisement, .ad, .ads, .social-share, .comments, ' +
      '.related-posts, .recommended, .newsletter, .popup, .modal, ' +
      '[role="navigation"], [role="banner"], [role="complementary"], ' +
      '.cookie-notice, .gdpr, #cookie-banner'
    ).remove();
  }

  private extractTitle($: cheerio.CheerioAPI): string {
    const selectors = [
      'h1.entry-title',
      'h1.post-title',
      'h1.article-title',
      'article h1',
      '.post-header h1',
      'h1[itemprop="headline"]',
      'h1',
      'meta[property="og:title"]',
      'title',
    ];

    for (const selector of selectors) {
      if (selector.startsWith('meta')) {
        const metaContent = $(selector).attr('content');
        if (metaContent?.trim()) {
          return metaContent.trim().split('|')[0].trim();
        }
      } else {
        const element = $(selector).first();
        if (element.length > 0) {
          const text = element.text().trim();
          if (text && text.length > 5 && text.length < 200) {
            return text;
          }
        }
      }
    }

    return 'Untitled Article';
  }

  private extractContent($: cheerio.CheerioAPI): string {
    const contentSelectors = [
      'article .entry-content',
      'article .post-content',
      '.article-body',
      '.post-body',
      '.entry-content',
      '.post-content',
      'article',
      '[itemprop="articleBody"]',
      '.blog-content',
      '.content-area',
      'main .content',
      'main',
      '.content',
    ];

    for (const selector of contentSelectors) {
      const element = $(selector).first();
      if (element.length > 0) {
        // Get text with preserved structure
        const text = this.extractTextWithStructure($, element);
        if (text.length > this.MIN_CONTENT_LENGTH) {
          return text;
        }
      }
    }

    // Fallback: get body text
    const bodyText = this.extractTextWithStructure($, $('body'));
    return bodyText;
  }

  /**
   * Extract text while preserving some structure (headings, paragraphs)
   */
  private extractTextWithStructure($: cheerio.CheerioAPI, element: cheerio.Cheerio<any>): string {
    const parts: string[] = [];

    element.find('h1, h2, h3, h4, h5, h6, p, li, blockquote').each((_, el) => {
      const $el = $(el);
      const tagName = el.tagName?.toLowerCase() || '';
      const text = $el.text().trim();

      if (!text) return;

      if (tagName.startsWith('h')) {
        const level = parseInt(tagName.substring(1), 10);
        parts.push(`\n${'#'.repeat(level)} ${text}\n`);
      } else if (tagName === 'li') {
        parts.push(`• ${text}`);
      } else if (tagName === 'blockquote') {
        parts.push(`> ${text}`);
      } else {
        parts.push(text);
      }
    });

    // If structured extraction failed, fall back to plain text
    if (parts.length < 3) {
      return element
        .text()
        .replace(/\s+/g, ' ')
        .trim();
    }

    return parts.join('\n\n');
  }

  /**
   * Extract article metadata for analysis
   */
  private extractMetadata($: cheerio.CheerioAPI, content: string): ArticleMetadata {
    // Count words
    const wordCount = content
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0).length;

    // Extract headings
    const headings: HeadingInfo[] = [];
    $('h1, h2, h3, h4, h5, h6').each((_, el) => {
      const $el = $(el);
      const tagName = el.tagName?.toLowerCase() || 'h2';
      const level = parseInt(tagName.substring(1), 10);
      const text = $el.text().trim();
      if (text && text.length < 200) {
        headings.push({ level, text });
      }
    });

    // Count images
    const imageCount = $('img').length;

    // Check for video
    const hasVideo = $('video, iframe[src*="youtube"], iframe[src*="vimeo"]').length > 0;

    // Try to extract publish date
    const publishDate =
      $('time[datetime]').attr('datetime') ||
      $('meta[property="article:published_time"]').attr('content') ||
      $('[itemprop="datePublished"]').attr('content') ||
      undefined;

    // Try to extract author
    const author =
      $('[itemprop="author"]').text().trim() ||
      $('meta[property="article:author"]').attr('content') ||
      $('.author-name').text().trim() ||
      undefined;

    // Calculate estimated read time (average 200 words per minute)
    const estimatedReadTime = Math.max(1, Math.ceil(wordCount / 200));

    return {
      wordCount,
      headings,
      hasImages: imageCount > 0,
      imageCount,
      hasVideo,
      publishDate,
      author,
      estimatedReadTime,
    };
  }

  /**
   * Scrape multiple articles with concurrency control
   */
  async scrapeMultiple(
    urls: string[],
    maxConcurrent: number = 2
  ): Promise<Array<ScrapedArticle | null>> {
    const results: Array<ScrapedArticle | null> = [];

    for (let i = 0; i < urls.length; i += maxConcurrent) {
      const batch = urls.slice(i, i + maxConcurrent);
      const batchResults = await Promise.allSettled(
        batch.map((url) => this.scrapeArticle(url))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push(null);
        }
      }

      // Small delay between batches
      if (i + maxConcurrent < urls.length) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    return results;
  }
}

export default new ContentScraper();
