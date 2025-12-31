import ReactMarkdown from 'react-markdown';
import type { Article } from '../services/api';

interface ArticleDetailProps {
  article: Article;
  onClose: () => void;
}

export default function ArticleDetail({ article, onClose }: ArticleDetailProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto z-50">
      <div className="min-h-screen px-4 py-8 flex items-start justify-center">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-2xl max-w-4xl w-full my-8 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          <div className="p-8">
            <div className="flex items-start justify-between mb-4">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex-1">
                {article.title}
              </h1>
              {article.isAIEnhanced && (
                <span className="ml-4 px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 text-sm font-medium rounded-full shrink-0">
                  AI Enhanced
                </span>
              )}
            </div>

            <div className="text-sm text-gray-600 dark:text-gray-400 mb-6 pb-6 border-b">
              <p>Published: {formatDate(article.publishDate)}</p>
              {article.updatedAt && (
                <p>Last Updated: {formatDate(article.updatedAt)}</p>
              )}
              <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 dark:text-blue-400 hover:underline"
              >
                View Original Article
              </a>
            </div>

            {article.isAIEnhanced && article.updatedContent ? (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  AI Enhanced Content
                </h2>
                <div className="prose dark:prose-invert max-w-none mb-8 text-gray-700 dark:text-gray-300">
                  <ReactMarkdown>{article.updatedContent}</ReactMarkdown>
                </div>

                {article.citations && article.citations.length > 0 && (
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6 mt-8">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Citations
                    </h3>
                    <ul className="space-y-2">
                      {article.citations.map((citation, index) => (
                        <li
                          key={index}
                          className="text-gray-700 dark:text-gray-300"
                        >
                          <a href={citation} target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline break-all">
                            {citation}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                  Original Content
                </h2>
                <div className="prose dark:prose-invert max-w-none text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {article.originalContent}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
