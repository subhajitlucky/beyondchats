import { Request, Response } from 'express';
import Article from '../models/Article';
import blogScraper from '../services/blogScraper';

export const scrapeAndStoreArticles = async (req: Request, res: Response): Promise<void> => {
  try {
    const articles = await blogScraper.scrapeLastPage();
    const savedArticles = [];

    for (const article of articles) {
      const existingArticle = await Article.findOne({ url: article.url });
      
      if (!existingArticle) {
        const newArticle = new Article({
          title: article.title,
          url: article.url,
          publishDate: article.publishDate,
          originalContent: article.content,
        });

        const saved = await newArticle.save();
        savedArticles.push(saved);
      }
    }

    res.status(200).json({
      message: 'Articles scraped and stored successfully',
      count: savedArticles.length,
      articles: savedArticles,
    });
  } catch (error) {
    console.error('Error scraping articles:', error);
    res.status(500).json({ error: 'Failed to scrape articles', details: error instanceof Error ? error.message : 'Unknown error' });
  }
};
