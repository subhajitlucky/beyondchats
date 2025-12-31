import axios from 'axios';

export interface SearchResult {
  title: string;
  link: string;
  snippet: string;
  position: number;
}

export interface SERPFeatures {
  hasFeaturedSnippet: boolean;
  featuredSnippetContent?: string;
  peopleAlsoAsk: string[];
  relatedSearches: string[];
}

export interface EnhancedSearchResult {
  organicResults: SearchResult[];
  serpFeatures: SERPFeatures;
  searchIntent: 'informational' | 'transactional' | 'navigational' | 'commercial';
}

class GoogleSearchService {
  private apiKey: string;
  private apiUrl: string = 'https://serpapi.com/search';

  constructor() {
    this.apiKey = process.env.SERPAPI_KEY || '';

    if (!this.apiKey) {
      console.warn('SERPAPI_KEY not set. Google search will not work.');
    }
  }

  /**
   * Enhanced search with more results and SERP feature extraction
   */
  async search(query: string, numResults: number = 5): Promise<SearchResult[]> {
    try {
      if (!this.apiKey) {
        throw new Error('SERPAPI_KEY is not configured');
      }

      console.log(`  Searching for: "${query}" (requesting ${numResults} results)`);

      const response = await axios.get(this.apiUrl, {
        params: {
          q: query,
          api_key: this.apiKey,
          engine: 'google',
          num: numResults + 5, // Request extra to account for filtering
          gl: 'us', // Target US results for consistency
          hl: 'en', // English language
        },
        timeout: 15000,
      });

      const organicResults = response.data.organic_results || [];

      const results: SearchResult[] = organicResults
        .filter((result: any) => {
          const link = result.link || '';
          // Filter out the original site and common non-article URLs
          return (
            link &&
            !link.includes('beyondchats.com') &&
            !link.includes('youtube.com') &&
            !link.includes('twitter.com') &&
            !link.includes('facebook.com') &&
            !link.includes('linkedin.com/posts')
          );
        })
        .slice(0, numResults)
        .map((result: any, index: number) => ({
          title: result.title || '',
          link: result.link || '',
          snippet: result.snippet || '',
          position: index + 1,
        }));

      console.log(`  Found ${results.length} relevant competitor articles`);
      return results;
    } catch (error) {
      console.error('Error performing Google search:', error);
      throw error;
    }
  }

  /**
   * Enhanced search with SERP features extraction (Featured Snippets, PAA, etc.)
   */
  async enhancedSearch(query: string, numResults: number = 5): Promise<EnhancedSearchResult> {
    try {
      if (!this.apiKey) {
        throw new Error('SERPAPI_KEY is not configured');
      }

      console.log(`  Enhanced search for: "${query}"`);

      const response = await axios.get(this.apiUrl, {
        params: {
          q: query,
          api_key: this.apiKey,
          engine: 'google',
          num: numResults + 5,
          gl: 'us',
          hl: 'en',
        },
        timeout: 15000,
      });

      const data = response.data;
      const organicResults = data.organic_results || [];

      // Extract organic results
      const results: SearchResult[] = organicResults
        .filter((result: any) => {
          const link = result.link || '';
          return (
            link &&
            !link.includes('beyondchats.com') &&
            !link.includes('youtube.com') &&
            !link.includes('twitter.com') &&
            !link.includes('facebook.com')
          );
        })
        .slice(0, numResults)
        .map((result: any, index: number) => ({
          title: result.title || '',
          link: result.link || '',
          snippet: result.snippet || '',
          position: index + 1,
        }));

      // Extract SERP features
      const serpFeatures: SERPFeatures = {
        hasFeaturedSnippet: !!data.answer_box || !!data.featured_snippet,
        featuredSnippetContent:
          data.answer_box?.snippet ||
          data.answer_box?.answer ||
          data.featured_snippet?.snippet ||
          undefined,
        peopleAlsoAsk: (data.related_questions || [])
          .slice(0, 5)
          .map((q: any) => q.question || ''),
        relatedSearches: (data.related_searches || [])
          .slice(0, 8)
          .map((s: any) => s.query || ''),
      };

      // Determine search intent based on SERP features
      const searchIntent = this.determineSearchIntent(data, query);

      console.log(`  SERP Features: Featured Snippet: ${serpFeatures.hasFeaturedSnippet}, PAA: ${serpFeatures.peopleAlsoAsk.length}`);

      return {
        organicResults: results,
        serpFeatures,
        searchIntent,
      };
    } catch (error) {
      console.error('Error performing enhanced Google search:', error);
      // Return basic results on error
      return {
        organicResults: [],
        serpFeatures: {
          hasFeaturedSnippet: false,
          peopleAlsoAsk: [],
          relatedSearches: [],
        },
        searchIntent: 'informational',
      };
    }
  }

  /**
   * Determine search intent based on SERP features and query patterns
   */
  private determineSearchIntent(
    data: any,
    query: string
  ): 'informational' | 'transactional' | 'navigational' | 'commercial' {
    const lowerQuery = query.toLowerCase();

    // Transactional signals
    if (
      lowerQuery.includes('buy') ||
      lowerQuery.includes('price') ||
      lowerQuery.includes('discount') ||
      lowerQuery.includes('deal') ||
      data.shopping_results
    ) {
      return 'transactional';
    }

    // Commercial investigation signals
    if (
      lowerQuery.includes('best') ||
      lowerQuery.includes('review') ||
      lowerQuery.includes('comparison') ||
      lowerQuery.includes('vs') ||
      lowerQuery.includes('top')
    ) {
      return 'commercial';
    }

    // Navigational signals
    if (data.knowledge_graph?.website || lowerQuery.includes('login') || lowerQuery.includes('official')) {
      return 'navigational';
    }

    // Default to informational
    return 'informational';
  }

  /**
   * Search for related queries to expand content coverage
   */
  async searchRelatedQueries(baseQuery: string): Promise<string[]> {
    try {
      const result = await this.enhancedSearch(baseQuery, 1);
      return [
        ...result.serpFeatures.peopleAlsoAsk,
        ...result.serpFeatures.relatedSearches,
      ].filter((q) => q.length > 0);
    } catch (error) {
      console.error('Error fetching related queries:', error);
      return [];
    }
  }
}

export default new GoogleSearchService();
