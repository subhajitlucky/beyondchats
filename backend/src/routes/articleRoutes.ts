import express from 'express';
import {
  createArticle,
  getAllArticles,
  getArticleById,
  updateArticle,
  deleteArticle,
  resetArticles,
} from '../controllers/articleController';

const router = express.Router();

router.post('/', createArticle);
router.get('/', getAllArticles);
router.delete('/reset', resetArticles); // Add reset endpoint before :id to avoid conflict
router.get('/:id', getArticleById);
router.put('/:id', updateArticle);
router.delete('/:id', deleteArticle);

export default router;
