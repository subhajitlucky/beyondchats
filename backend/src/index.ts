import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './utils/database';
import articleRoutes from './routes/articleRoutes';
import scraperRoutes from './routes/scraperRoutes';

dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req: Request, res: Response) => {
  res.json({
    message: 'BeyondChats API',
    version: '1.0.0',
    endpoints: {
      articles: '/api/articles',
      scraper: '/api/scraper',
    },
  });
});

app.use('/api/articles', articleRoutes);
app.use('/api/scraper', scraperRoutes);

app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await connectDB();
});

export default app;
