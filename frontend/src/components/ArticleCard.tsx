import type { Article } from '../services/api';

interface ArticleCardProps {
  article: Article;
  onClick: () => void;
}

export default function ArticleCard({ article, onClick }: ArticleCardProps) {
  const date = new Date(article.publishDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const getSeoScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-300 border-green-200 dark:border-green-800';
    if (score >= 60) return 'text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800';
    return 'text-red-700 bg-red-100 dark:bg-red-900/30 dark:text-red-300 border-red-200 dark:border-red-800';
  };

  return (
    <div
      onClick={onClick}
      className="group bg-white dark:bg-slate-800 rounded-2xl shadow-sm hover:shadow-xl border border-slate-200 dark:border-slate-700 p-6 cursor-pointer transition-all duration-300 hover:-translate-y-1 flex flex-col h-full relative overflow-hidden"
    >
      {article.isAIEnhanced && (
        <div className="absolute top-0 right-0 p-0">
          <div className="bg-purple-600 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
            AI Enhanced
          </div>
        </div>
      )}

      <div className="flex items-start justify-between mb-4 mt-2">
        <div className="flex-1 pr-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {article.title}
          </h3>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-4 font-medium">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        {date}
        {article.enhancementMetadata && (
          <>
            <span className="mx-1">•</span>
            <span>{Math.ceil(article.enhancementMetadata.wordCount / 200)} min read</span>
          </>
        )}
      </div>

      <p className="text-slate-600 dark:text-slate-300 line-clamp-3 text-sm leading-relaxed mb-6 flex-grow">
        {article.enhancementMetadata?.suggestedMetaDescription || article.originalContent.substring(0, 150) + "..."}
      </p>

      <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
        {article.isAIEnhanced && article.enhancementMetadata ? (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-md border ${getSeoScoreColor(article.enhancementMetadata.seoScore)}`}>
            SEO Score: {article.enhancementMetadata.seoScore}
          </span>
        ) : (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
            Original
          </span>
        )}

        <div className="flex items-center text-blue-600 dark:text-blue-400 text-sm font-semibold group-hover:translate-x-1 transition-transform">
          Read Article
          <svg
            className="ml-1 w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 8l4 4m0 0l-4 4m4-4H3"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
