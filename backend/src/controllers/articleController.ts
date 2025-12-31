import { Request, Response } from 'express';
import Article from '../models/Article';

export const createArticle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, url, publishDate, originalContent } = req.body;

    if (!title || !url || !publishDate || !originalContent) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const existingArticle = await Article.findOne({ url });
    if (existingArticle) {
      res.status(409).json({ error: 'Article with this URL already exists' });
      return;
    }

    const article = new Article({
      title,
      url,
      publishDate,
      originalContent,
    });

    const savedArticle = await article.save();
    res.status(201).json(savedArticle);
  } catch (error) {
    console.error('Error creating article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllArticles = async (req: Request, res: Response): Promise<void> => {
  try {
    const articles = await Article.find().sort({ publishDate: -1 });
    res.status(200).json(articles);
  } catch (error) {
    console.error('Error fetching articles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getArticleById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const article = await Article.findById(id);

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    res.status(200).json(article);
  } catch (error) {
    console.error('Error fetching article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateArticle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const article = await Article.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    res.status(200).json(article);
  } catch (error) {
    console.error('Error updating article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteArticle = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const article = await Article.findByIdAndDelete(id);

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    res.status(200).json({ message: 'Article deleted successfully' });
  } catch (error) {
    console.error('Error deleting article:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const resetArticles = async (req: Request, res: Response): Promise<void> => {
  try {
    await Article.deleteMany({});
    res.status(200).json({ message: 'All articles deleted successfully' });
  } catch (error) {
    console.error('Error resetting articles:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
