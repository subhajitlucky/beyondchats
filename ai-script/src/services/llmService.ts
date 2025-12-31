import OpenAI from 'openai';

export interface EnhancementMetadata {
  wordCount: number;
  readabilityScore: 'Easy' | 'Medium' | 'Advanced';
  primaryKeywords: string[];
  seoScore: number;
  contentSections: string[];
  suggestedMetaDescription: string;
  suggestedTitle: string;
}

export interface RewriteResult {
  updatedContent: string;
  citations: string[];
  metadata: EnhancementMetadata;
}

export interface KeywordAnalysis {
  primaryKeywords: string[];
  secondaryKeywords: string[];
  lsiKeywords: string[];
  searchIntent: 'informational' | 'transactional' | 'navigational' | 'commercial';
  topicClusters: string[];
}

class LLMService {
  private client: OpenAI;
  private model: string;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY;
    const model = process.env.LLM_MODEL || 'gpt-4';

    if (!apiKey) {
      console.warn('OPENAI_API_KEY or OPENROUTER_API_KEY not set. LLM features will not work.');
    }

    const clientConfig: any = {};
    if (apiKey) {
      clientConfig.baseURL = 'https://openrouter.ai/api/v1';
      clientConfig.defaultHeaders = {
        'HTTP-Referer': 'https://beyondchats.com',
        'X-Title': 'BeyondChats',
        Authorization: `Bearer ${apiKey}`,
      };
    }

    this.client = new OpenAI(clientConfig);
    this.model = model;
  }

  /**
   * Stage 1: Extract keywords and analyze topic for better enhancement
   */
  async analyzeContent(
    originalTitle: string,
    originalContent: string,
    competitorArticles: Array<{ url: string; title: string; content: string }>
  ): Promise<KeywordAnalysis> {
    try {
      if (!process.env.OPENAI_API_KEY && !process.env.OPENROUTER_API_KEY) {
        throw new Error('OPENAI_API_KEY or OPENROUTER_API_KEY is not configured');
      }

      const competitorTitles = competitorArticles.map((a) => a.title).join('\n- ');
      const competitorSnippets = competitorArticles
        .map((a) => a.content.substring(0, 2000))
        .join('\n\n---\n\n');

      const analysisPrompt = `
You are an expert SEO analyst. Analyze the following content to extract keywords and topic insights.

Original Article Title: ${originalTitle}
Original Content Preview: ${originalContent.substring(0, 3000)}

Competitor Titles:
- ${competitorTitles}

Competitor Content Snippets:
${competitorSnippets}

Analyze and return a JSON object with:
{
  "primaryKeywords": ["3-5 main keywords that should be targeted"],
  "secondaryKeywords": ["5-8 supporting keywords"],
  "lsiKeywords": ["5-10 semantically related terms (LSI keywords)"],
  "searchIntent": "informational | transactional | navigational | commercial",
  "topicClusters": ["3-5 related subtopics that should be covered"]
}

Return ONLY valid JSON, no other text.
`;

      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are an expert SEO analyst. Return only valid JSON responses.',
          },
          {
            role: 'user',
            content: analysisPrompt,
          },
        ],
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: 'json_object' },
      });

      const response = completion.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(response.replace(/```json\n?|\n?```/g, '').trim());

      return {
        primaryKeywords: parsed.primaryKeywords || [],
        secondaryKeywords: parsed.secondaryKeywords || [],
        lsiKeywords: parsed.lsiKeywords || [],
        searchIntent: parsed.searchIntent || 'informational',
        topicClusters: parsed.topicClusters || [],
      };
    } catch (error) {
      console.error('Error analyzing content:', error);
      // Return defaults on error
      return {
        primaryKeywords: [],
        secondaryKeywords: [],
        lsiKeywords: [],
        searchIntent: 'informational',
        topicClusters: [],
      };
    }
  }

  /**
   * Stage 2: Rewrite and enhance the article with comprehensive SEO optimization
   */
  async rewriteArticle(
    originalTitle: string,
    originalContent: string,
    competitorArticles: Array<{ url: string; title: string; content: string }>,
    keywordAnalysis?: KeywordAnalysis
  ): Promise<RewriteResult> {
    try {
      if (!process.env.OPENAI_API_KEY && !process.env.OPENROUTER_API_KEY) {
        throw new Error('OPENAI_API_KEY or OPENROUTER_API_KEY is not configured');
      }

      // If no keyword analysis provided, perform it first
      const keywords = keywordAnalysis || (await this.analyzeContent(originalTitle, originalContent, competitorArticles));

      const competitorContext = competitorArticles
        .map(
          (article, index) => `
## Competitor Article ${index + 1}:
**Title:** ${article.title}
**URL:** ${article.url}
**Content:** ${article.content.substring(0, 6000)}`
        )
        .join('\n\n');

      const keywordContext = `
## Keyword Intelligence:
- **Primary Keywords:** ${keywords.primaryKeywords.join(', ')}
- **Secondary Keywords:** ${keywords.secondaryKeywords.join(', ')}
- **LSI Keywords:** ${keywords.lsiKeywords.join(', ')}
- **Search Intent:** ${keywords.searchIntent}
- **Topic Clusters to Cover:** ${keywords.topicClusters.join(', ')}
`;

      const masterPrompt = `
You are a world-class content strategist and SEO expert. Your task is to transform the following article into the BEST possible resource on this topic, surpassing all competitors.

# ORIGINAL ARTICLE
**Title:** ${originalTitle}
**Content:**
${originalContent}

# COMPETITOR RESEARCH
${competitorContext}

${keywordContext}

# YOUR MISSION

Create an EXCEPTIONAL article that:

## 1. E-E-A-T Excellence (Experience, Expertise, Authoritativeness, Trustworthiness)
- Demonstrate deep subject expertise through precise, authoritative language
- Include real-world examples, case studies, or practical applications
- Use data, statistics, or research citations where relevant
- Maintain a professional yet engaging tone

## 2. Content Structure & SEO
- **Compelling Title:** Create an SEO-optimized title (include primary keyword naturally)
- **Hook Introduction:** Start with a compelling hook that addresses the reader's problem/goal
- **Table of Contents:** If the article has 4+ sections, include a markdown TOC
- **Logical Flow:** Use H2 and H3 headings with clear hierarchy
- **Key Takeaways:** Include a "Key Takeaways" or "TL;DR" section at the start
- **FAQ Section:** Add 3-5 commonly asked questions with concise answers
- **Strong Conclusion:** End with a clear call-to-action or key insight

## 3. Keyword Integration
- Naturally integrate primary keywords (aim for 1-2% density)
- Include secondary and LSI keywords throughout
- Use keywords in headings where natural
- Optimize for featured snippets with definition-style paragraphs

## 4. Engagement & Readability
- Use short paragraphs (2-4 sentences max)
- Include bullet points and numbered lists
- Add **bold** and *italic* formatting for emphasis
- Use analogies or metaphors to explain complex concepts
- Include practical examples and actionable advice
- Target 8th-10th grade reading level for accessibility

## 5. Value Addition
- Cover angles or points competitors missed
- Provide unique insights or perspectives
- Include actionable tips or step-by-step guidance
- Add relevant comparisons, pros/cons, or decision frameworks

## 6. Meta Optimization
- Create a compelling meta description (150-160 characters)
- Suggest an optimized title tag (50-60 characters)

# OUTPUT FORMAT

Return a JSON object with this exact structure:
{
  "content": "The full enhanced article in clean Markdown format...",
  "citations": ["url1", "url2", "..."],
  "metadata": {
    "wordCount": 1500,
    "readabilityScore": "Easy" | "Medium" | "Advanced",
    "primaryKeywords": ["keyword1", "keyword2", "..."],
    "seoScore": 85,
    "contentSections": ["Section 1 Heading", "Section 2 Heading", "..."],
    "suggestedMetaDescription": "Compelling meta description under 160 chars...",
    "suggestedTitle": "SEO-optimized title tag..."
  }
}

# CRITICAL RULES
- **NO PLAGIARISM:** Paraphrase everything, never copy verbatim
- **BE COMPREHENSIVE:** This should be THE definitive resource on this topic
- **BE ACTIONABLE:** Readers should leave with clear next steps
- **BE ORIGINAL:** Add unique value, don't just summarize competitors
- **WORD COUNT:** Aim for 1500-2500 words for comprehensive coverage
- **CITATIONS:** Include competitor URLs as references where their insights are used

Return ONLY the JSON object, no other text.
`;

      console.log('  Calling LLM with enhanced prompt...');
      const completion = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content:
              'You are a world-class content strategist and SEO expert. You create exceptional, comprehensive content that outranks competitors. Always return valid JSON.',
          },
          {
            role: 'user',
            content: masterPrompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 8000,
        response_format: { type: 'json_object' },
      });

      const response = completion.choices[0]?.message?.content || '';

      return this.parseEnhancedResponse(response, keywords);
    } catch (error) {
      console.error('Error rewriting article with LLM:', error);
      throw error;
    }
  }

  private parseEnhancedResponse(response: string, fallbackKeywords: KeywordAnalysis): RewriteResult {
    try {
      // Clean up potential markdown code blocks
      const cleanResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const parsed = JSON.parse(cleanResponse);

      // Ensure all metadata fields have defaults
      const metadata: EnhancementMetadata = {
        wordCount: parsed.metadata?.wordCount || this.countWords(parsed.content || ''),
        readabilityScore: parsed.metadata?.readabilityScore || 'Medium',
        primaryKeywords: parsed.metadata?.primaryKeywords || fallbackKeywords.primaryKeywords,
        seoScore: parsed.metadata?.seoScore || 70,
        contentSections: parsed.metadata?.contentSections || [],
        suggestedMetaDescription: parsed.metadata?.suggestedMetaDescription || '',
        suggestedTitle: parsed.metadata?.suggestedTitle || '',
      };

      return {
        updatedContent: parsed.content || '',
        citations: parsed.citations || [],
        metadata,
      };
    } catch (error) {
      console.warn('Failed to parse JSON response from LLM, attempting fallback parsing', error);

      // Fallback: return raw content with default metadata
      return {
        updatedContent: response,
        citations: [],
        metadata: {
          wordCount: this.countWords(response),
          readabilityScore: 'Medium',
          primaryKeywords: fallbackKeywords.primaryKeywords,
          seoScore: 50,
          contentSections: [],
          suggestedMetaDescription: '',
          suggestedTitle: '',
        },
      };
    }
  }

  private countWords(text: string): number {
    return text
      .trim()
      .split(/\s+/)
      .filter((word) => word.length > 0).length;
  }
}

export default new LLMService();
