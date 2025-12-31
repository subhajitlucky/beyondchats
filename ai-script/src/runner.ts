import 'dotenv/config';
import apiClient, { Article } from './utils/apiClient';
import googleSearch from './services/googleSearch';
import contentScraper from './services/contentScraper';
import llmService, { KeywordAnalysis } from './services/llmService';

interface ProcessingStats {
  articlesProcessed: number;
  articlesSkipped: number;
  totalTime: number;
  averageQualityScore: number;
}

async function processArticle(id: string): Promise<{ success: boolean; seoScore?: number }> {
  const startTime = Date.now();

  try {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Processing article: ${id}`);

    // Step 1: Fetch the article
    const article = await apiClient.getArticleById(id);
    console.log(`Title: "${article.title}"`);
    console.log(`Original content length: ${article.originalContent.length} chars`);

    // Step 2: Enhanced Google Search for competitors
    console.log('\n📊 Step 1: Searching for competitor articles...');
    const searchResult = await googleSearch.enhancedSearch(article.title, 5);
    console.log(`  Search Intent: ${searchResult.searchIntent}`);
    console.log(`  Found ${searchResult.organicResults.length} competitor articles`);

    if (searchResult.serpFeatures.hasFeaturedSnippet) {
      console.log('  ✨ Featured Snippet detected - optimizing for it');
    }

    if (searchResult.serpFeatures.peopleAlsoAsk.length > 0) {
      console.log(`  ❓ People Also Ask: ${searchResult.serpFeatures.peopleAlsoAsk.slice(0, 3).join(', ')}...`);
    }

    if (searchResult.organicResults.length === 0) {
      console.log('⚠️  No competitor articles found, skipping...');
      return { success: false };
    }

    // Step 3: Scrape competitor articles
    console.log('\n📖 Step 2: Scraping competitor content...');
    const competitorArticles = [];
    const urls = searchResult.organicResults.map((r) => r.link);
    const scrapedResults = await contentScraper.scrapeMultiple(urls, 2);

    for (let i = 0; i < scrapedResults.length; i++) {
      const scraped = scrapedResults[i];
      if (scraped) {
        competitorArticles.push({
          url: scraped.url,
          title: scraped.title,
          content: scraped.content,
        });
      }
    }

    console.log(`  Successfully scraped ${competitorArticles.length} articles`);

    if (competitorArticles.length === 0) {
      console.log('⚠️  Could not scrape any competitor articles, skipping...');
      return { success: false };
    }

    // Minimum quality gate: need at least 2 competitor articles
    if (competitorArticles.length < 2) {
      console.log('⚠️  Not enough competitor data for quality enhancement, skipping...');
      return { success: false };
    }

    // Step 4: Analyze keywords and topics
    console.log('\n🔑 Step 3: Analyzing keywords and topics...');
    let keywordAnalysis: KeywordAnalysis | undefined;
    try {
      keywordAnalysis = await llmService.analyzeContent(
        article.title,
        article.originalContent,
        competitorArticles
      );
      console.log(`  Primary Keywords: ${keywordAnalysis.primaryKeywords.join(', ')}`);
      console.log(`  Search Intent: ${keywordAnalysis.searchIntent}`);
      console.log(`  Topics to Cover: ${keywordAnalysis.topicClusters.join(', ')}`);
    } catch (error) {
      console.log('  ⚠️  Keyword analysis failed, proceeding with basic enhancement');
    }

    // Step 5: Rewrite article with LLM
    console.log('\n✍️  Step 4: Enhancing article with AI...');
    const rewriteResult = await llmService.rewriteArticle(
      article.title,
      article.originalContent,
      competitorArticles,
      keywordAnalysis
    );

    console.log(`  Word Count: ${rewriteResult.metadata.wordCount}`);
    console.log(`  Readability: ${rewriteResult.metadata.readabilityScore}`);
    console.log(`  SEO Score: ${rewriteResult.metadata.seoScore}/100`);
    console.log(`  Sections: ${rewriteResult.metadata.contentSections.length}`);

    // Step 6: Update article in database
    console.log('\n💾 Step 5: Saving enhanced article...');
    await apiClient.updateArticle(id, {
      updatedContent: rewriteResult.updatedContent,
      competitorArticles,
      citations: rewriteResult.citations,
      isAIEnhanced: true,
      enhancementMetadata: {
        ...rewriteResult.metadata,
        enhancedAt: new Date().toISOString(),
        serpFeatures: {
          hasFeaturedSnippet: searchResult.serpFeatures.hasFeaturedSnippet,
          peopleAlsoAsk: searchResult.serpFeatures.peopleAlsoAsk,
        },
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✅ Article enhanced successfully in ${duration}s!`);
    console.log(`${'='.repeat(60)}\n`);

    return { success: true, seoScore: rewriteResult.metadata.seoScore };
  } catch (error) {
    console.error(`\n❌ Error processing article ${id}:`, error);
    return { success: false };
  }
}

async function main(): Promise<void> {
  const overallStart = Date.now();
  const stats: ProcessingStats = {
    articlesProcessed: 0,
    articlesSkipped: 0,
    totalTime: 0,
    averageQualityScore: 0,
  };
  const seoScores: number[] = [];

  try {
    console.log('\n');
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║     BeyondChats AI Article Enhancement Engine v2.0      ║');
    console.log('║         Multi-Stage SEO & Content Optimization          ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    // Verify environment
    console.log('🔧 Checking configuration...');
    if (!process.env.SERPAPI_KEY) {
      console.error('❌ SERPAPI_KEY is not configured');
      process.exit(1);
    }
    if (!process.env.OPENAI_API_KEY && !process.env.OPENROUTER_API_KEY) {
      console.error('❌ OPENAI_API_KEY or OPENROUTER_API_KEY is not configured');
      process.exit(1);
    }
    console.log('✅ Configuration verified\n');

    // Fetch articles
    console.log('📚 Fetching articles from backend...');
    const articles = await apiClient.getArticlesNotEnhanced();

    if (articles.length === 0) {
      console.log('\n🎉 All articles are already AI-enhanced! Nothing to process.');
      return;
    }

    console.log(`📋 Found ${articles.length} articles to enhance\n`);

    // Process all articles
    for (let i = 0; i < articles.length; i++) {
      const article = articles[i] as Article;

      console.log(`\n┌─────────────────────────────────────────────────────────┐`);
      console.log(`│  Article ${i + 1} of ${articles.length}                                      │`);
      console.log(`└─────────────────────────────────────────────────────────┘`);

      const result = await processArticle(article._id);

      if (result.success) {
        stats.articlesProcessed++;
        if (result.seoScore) {
          seoScores.push(result.seoScore);
        }
      } else {
        stats.articlesSkipped++;
      }

      // Rate limiting: wait between articles
      if (i < articles.length - 1) {
        const waitTime = 3000; // 3 seconds
        console.log(`⏳ Rate limiting: waiting ${waitTime / 1000}s before next article...`);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }

    // Final stats
    stats.totalTime = (Date.now() - overallStart) / 1000;
    stats.averageQualityScore =
      seoScores.length > 0
        ? Math.round(seoScores.reduce((a, b) => a + b, 0) / seoScores.length)
        : 0;

    console.log('\n');
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║                    Processing Complete!                  ║');
    console.log('╠══════════════════════════════════════════════════════════╣');
    console.log(`║  ✅ Articles Enhanced: ${stats.articlesProcessed.toString().padEnd(34)}║`);
    console.log(`║  ⏭️  Articles Skipped: ${stats.articlesSkipped.toString().padEnd(34)}║`);
    console.log(`║  📊 Average SEO Score: ${(stats.averageQualityScore + '/100').padEnd(34)}║`);
    console.log(`║  ⏱️  Total Time: ${(stats.totalTime.toFixed(1) + 's').padEnd(40)}║`);
    console.log('╚══════════════════════════════════════════════════════════╝\n');
  } catch (error) {
    console.error('\n💥 Fatal error in main process:', error);
    process.exit(1);
  }
}

main();
