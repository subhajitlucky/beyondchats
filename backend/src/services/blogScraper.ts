import axios from 'axios';
import * as cheerio from 'cheerio';

export interface BlogArticle {
  title: string;
  url: string;
  publishDate: Date;
  content: string;
}

class BlogScraper {
  private baseUrl: string = 'https://beyondchats.com/blogs/';

  async scrapeLastPage(): Promise<BlogArticle[]> {
    try {
      // Step 1: Get the main page to find the last page number
      const response = await axios.get(this.baseUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(response.data);
      
      // Find pagination links to determine the last page
      let maxPage = 1;
      const pageLinks = $('a[href*="/blogs/page/"]');
      
      pageLinks.each((_, element) => {
        const href = $(element).attr('href');
        if (href) {
          const match = href.match(/\/page\/(\d+)\//);
          if (match && match[1]) {
            const pageNum = parseInt(match[1], 10);
            if (pageNum > maxPage) {
              maxPage = pageNum;
            }
          }
        }
      });

      console.log(`Found ${maxPage} pages of blogs. Scraping page ${maxPage}...`);

      // Step 2: Scrape the last page
      const lastPageUrl = `${this.baseUrl}page/${maxPage}/`;
      const lastPageResponse = await axios.get(lastPageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $lastPage = cheerio.load(lastPageResponse.data);
      const articles: BlogArticle[] = [];
      
      // Find article links on the last page
      const uniqueUrls = new Set<string>();
      const blogLinks = $lastPage('a[href*="/blogs/"]');
      
      blogLinks.each((_, element) => {
        const href = $lastPage(element).attr('href');
        // Filter out pagination links, tag links, author links, etc.
        if (href && 
            href.includes('/blogs/') && 
            !href.includes('/page/') && 
            !href.includes('/tag/') && 
            !href.includes('/author/') &&
            !href.endsWith('/blogs/')) {
          const fullUrl = href.startsWith('http') ? href : `https://beyondchats.com${href}`;
          uniqueUrls.add(fullUrl);
        }
      });

      const allUrls = Array.from(uniqueUrls);
      console.log(`Found ${allUrls.length} articles on the last page.`);

      // We want the oldest articles. On the last page, the articles at the bottom are usually the oldest.
      // However, let's scrape all of them and sort by date to be sure.
      
      for (const url of allUrls) {
        try {
          const article = await this.scrapeArticle(url);
          articles.push(article);
        } catch (error) {
          console.error(`Failed to scrape article: ${url}`, error);
        }
      }

      // If we have fewer than 5 articles, scrape the previous page as well
      if (articles.length < 5 && maxPage > 1) {
        console.log(`Only found ${articles.length} articles on the last page. Scraping page ${maxPage - 1}...`);
        const prevPageUrl = `${this.baseUrl}page/${maxPage - 1}/`;
        try {
          const prevPageResponse = await axios.get(prevPageUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            },
          });
          
          const $prevPage = cheerio.load(prevPageResponse.data);
          const prevPageLinks = $prevPage('a[href*="/blogs/"]');
          const prevPageUrls = new Set<string>();

          prevPageLinks.each((_, element) => {
            const href = $prevPage(element).attr('href');
            if (href && 
                href.includes('/blogs/') && 
                !href.includes('/page/') && 
                !href.includes('/tag/') && 
                !href.includes('/author/') &&
                !href.endsWith('/blogs/')) {
              const fullUrl = href.startsWith('http') ? href : `https://beyondchats.com${href}`;
              prevPageUrls.add(fullUrl);
            }
          });

          for (const url of Array.from(prevPageUrls)) {
            try {
              const article = await this.scrapeArticle(url);
              articles.push(article);
            } catch (error) {
              console.error(`Failed to scrape article from previous page: ${url}`, error);
            }
          }
        } catch (error) {
          console.error(`Failed to scrape page ${maxPage - 1}`, error);
        }
      }

      // Sort by date ascending (oldest first) and take the first 5
      articles.sort((a, b) => a.publishDate.getTime() - b.publishDate.getTime());
      
      return articles.slice(0, 5);
    } catch (error) {
      console.error('Error scraping last page:', error);
      throw error;
    }
  }

  private async scrapeArticle(url: string): Promise<BlogArticle> {
    try {
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      const $ = cheerio.load(response.data);

      const title = $('h1').first().text().trim() || $('title').text().trim();
      
      let publishDate = new Date();
      const dateElement = $('time').first();
      if (dateElement.length > 0) {
        const dateText = dateElement.attr('datetime') || dateElement.text();
        publishDate = new Date(dateText);
      }

      const contentSelectors = [
        'article',
        '.blog-content',
        '.post-content',
        '.content',
        'main',
        '[class*="content"]',
      ];

      let content = '';
      for (const selector of contentSelectors) {
        const element = $(selector).first();
        if (element.length > 0) {
          element.find('script, style, nav, footer, header').remove();
          content = element.text().trim();
          if (content.length > 500) {
            break;
          }
        }
      }

      if (!content || content.length < 100) {
        $('script, style, nav, footer, header').remove();
        content = $('body').text().trim();
      }

      return {
        title,
        url,
        publishDate,
        content: content.substring(0, 50000),
      };
    } catch (error) {
      console.error(`Error scraping article from ${url}:`, error);
      throw error;
    }
  }
}

export default new BlogScraper();
