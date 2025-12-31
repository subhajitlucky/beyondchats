import axios from 'axios';

const API_BASE_URL = process.env.BACKEND_API_URL || 'http://localhost:5000';

export interface EnhancementMetadata {
  wordCount: number;
  readabilityScore: 'Easy' | 'Medium' | 'Advanced';
  primaryKeywords: string[];
  seoScore: number;
  contentSections: string[];
  suggestedMetaDescription: string;
  suggestedTitle: string;
  enhancedAt: string;
  serpFeatures?: {
    hasFeaturedSnippet: boolean;
    peopleAlsoAsk: string[];
  };
}

export interface Article {
  _id: string;
  title: string;
  url: string;
  publishDate: string;
  originalContent: string;
  updatedContent?: string;
  competitorArticles?: Array<{
    url: string;
    title: string;
    content: string;
  }>;
  citations?: string[];
  isAIEnhanced: boolean;
  enhancementMetadata?: EnhancementMetadata;
}

export interface ArticleUpdate {
  updatedContent?: string;
  competitorArticles?: Array<{
    url: string;
    title: string;
    content: string;
  }>;
  citations?: string[];
  isAIEnhanced?: boolean;
  enhancementMetadata?: EnhancementMetadata;
}

class APIClient {
  private baseURL: string;
  private retryAttempts: number = 3;
  private retryDelay: number = 1000;

  constructor() {
    this.baseURL = API_BASE_URL;
  }

  private async withRetry<T>(operation: () => Promise<T>, operationName: string): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        return await operation();
      } catch (error: any) {
        lastError = error;
        console.warn(
          `  ⚠️  ${operationName} failed (attempt ${attempt}/${this.retryAttempts}): ${error.message}`
        );

        if (attempt < this.retryAttempts) {
          const delay = this.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    throw lastError;
  }

  async getAllArticles(): Promise<Article[]> {
    return this.withRetry(async () => {
      const response = await axios.get(`${this.baseURL}/api/articles`, {
        timeout: 10000,
      });
      return response.data;
    }, 'Fetch all articles');
  }

  async getArticleById(id: string): Promise<Article> {
    return this.withRetry(async () => {
      const response = await axios.get(`${this.baseURL}/api/articles/${id}`, {
        timeout: 10000,
      });
      return response.data;
    }, `Fetch article ${id}`);
  }

  async updateArticle(id: string, updates: ArticleUpdate): Promise<Article> {
    return this.withRetry(async () => {
      const response = await axios.put(`${this.baseURL}/api/articles/${id}`, updates, {
        timeout: 30000, // Longer timeout for updates with large content
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    }, `Update article ${id}`);
  }

  async getArticlesNotEnhanced(): Promise<Article[]> {
    const articles = await this.getAllArticles();
    return articles.filter((article) => !article.isAIEnhanced);
  }

  async getEnhancedArticles(): Promise<Article[]> {
    const articles = await this.getAllArticles();
    return articles.filter((article) => article.isAIEnhanced);
  }

  async getArticleStats(): Promise<{
    total: number;
    enhanced: number;
    pending: number;
    averageSeoScore: number;
  }> {
    const articles = await this.getAllArticles();
    const enhanced = articles.filter((a) => a.isAIEnhanced);
    const seoScores = enhanced
      .map((a) => a.enhancementMetadata?.seoScore || 0)
      .filter((s) => s > 0);

    return {
      total: articles.length,
      enhanced: enhanced.length,
      pending: articles.length - enhanced.length,
      averageSeoScore:
        seoScores.length > 0
          ? Math.round(seoScores.reduce((a, b) => a + b, 0) / seoScores.length)
          : 0,
    };
  }
}

export default new APIClient();
