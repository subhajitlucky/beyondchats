import express from 'express';
import { scrapeAndStoreArticles } from '../controllers/scraperController';

const router = express.Router();

router.post('/scrape', scrapeAndStoreArticles);

export default router;
