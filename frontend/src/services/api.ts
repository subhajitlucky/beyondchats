const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
  createdAt: string;
  updatedAt: string;
  enhancementMetadata?: EnhancementMetadata;
}

export const articleService = {
  async getAllArticles(): Promise<Article[]> {
    const response = await fetch(`${API_BASE_URL}/api/articles`);
    if (!response.ok) {
      throw new Error('Failed to fetch articles');
    }
    return response.json();
  },

  async getArticleById(id: string): Promise<Article> {
    const response = await fetch(`${API_BASE_URL}/api/articles/${id}`);
    if (!response.ok) {
      throw new Error('Failed to fetch article');
    }
    return response.json();
  },
};
