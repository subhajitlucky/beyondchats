import mongoose, { Document, Schema } from 'mongoose';

export interface IEnhancementMetadata {
  wordCount: number;
  readabilityScore: 'Easy' | 'Medium' | 'Advanced';
  primaryKeywords: string[];
  seoScore: number;
  contentSections: string[];
  suggestedMetaDescription: string;
  suggestedTitle: string;
  enhancedAt: Date;
  serpFeatures?: {
    hasFeaturedSnippet: boolean;
    peopleAlsoAsk: string[];
  };
}

export interface IArticle extends Document {
  title: string;
  url: string;
  publishDate: Date;
  originalContent: string;
  updatedContent?: string;
  competitorArticles?: Array<{
    url: string;
    title: string;
    content: string;
  }>;
  citations?: string[];
  createdAt: Date;
  updatedAt: Date;
  isAIEnhanced: boolean;
  enhancementMetadata?: IEnhancementMetadata;
}

const EnhancementMetadataSchema = new Schema(
  {
    wordCount: {
      type: Number,
      default: 0,
    },
    readabilityScore: {
      type: String,
      enum: ['Easy', 'Medium', 'Advanced'],
      default: 'Medium',
    },
    primaryKeywords: [String],
    seoScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    contentSections: [String],
    suggestedMetaDescription: String,
    suggestedTitle: String,
    enhancedAt: Date,
    serpFeatures: {
      hasFeaturedSnippet: Boolean,
      peopleAlsoAsk: [String],
    },
  },
  { _id: false }
);

const ArticleSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: true,
    },
    url: {
      type: String,
      required: true,
      unique: true,
    },
    publishDate: {
      type: Date,
      required: true,
    },
    originalContent: {
      type: String,
      required: true,
    },
    updatedContent: {
      type: String,
    },
    competitorArticles: [
      {
        url: {
          type: String,
          required: true,
        },
        title: {
          type: String,
          required: true,
        },
        content: {
          type: String,
          required: true,
        },
      },
    ],
    citations: [String],
    isAIEnhanced: {
      type: Boolean,
      default: false,
    },
    enhancementMetadata: EnhancementMetadataSchema,
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries
ArticleSchema.index({ isAIEnhanced: 1 });
ArticleSchema.index({ 'enhancementMetadata.seoScore': -1 });
ArticleSchema.index({ createdAt: -1 });

const Article = mongoose.model<IArticle>('Article', ArticleSchema);
export default Article;
