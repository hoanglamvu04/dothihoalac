import mongoose from 'mongoose';
import { getOrCreateModel } from '../../utils/modelHelpers.js';

const schema = new mongoose.Schema(
  {
    contentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Content',
      required: true,
      unique: true,
      index: true,
    },
    articleType: {
      type: String,
      enum: [
        'news',
        'analysis',
        'guide',
        'interview',
        'photo',
        'sponsored',
      ],
      default: 'news',
      index: true,
    },
    presentation: {
      type: new mongoose.Schema({
        format: { type: String, enum: ['standard','longform','photo','video'], default:'standard' },
        credit: { type: String, trim: true, maxlength: 500, default: '' },
        rightsConfirmed: { type: Boolean, default: false },
        videoUrl: { type: String, trim: true, maxlength: 2000, default: '' },
      }, { _id: false }),
      default: undefined,
    },
    editorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sourceNote: {
      type: String,
      default: '',
      maxlength: 2000,
    },
    sourceUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    sourceCanonicalUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
      index: true,
    },
    sourceDomain: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      maxlength: 255,
      index: true,
    },
    sourceUrlHash: {
      type: String,
      trim: true,
      default: '',
      maxlength: 64,
      index: true,
    },
    factCheckedAt: {
      type: Date,
      default: null,
    },
    factCheckedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    originalPublishedAt: {
      type: Date,
      default: null,
    },
    coverMode: {
      type: String,
      enum: ['first_doc_image', 'custom'],
      default: 'first_doc_image',
      index: true,
    },

    documentCode: {
      type: String,
      default: '',
      index: true,
    },
    googleDraftToken: {
      type: String,
      default: '',
      maxlength: 180,
      index: true,
    },
    googleDocId: {
      type: String,
      default: '',
      index: true,
    },
    googleDocUrl: {
      type: String,
      default: '',
    },
    googleDocFileName: {
      type: String,
      default: '',
    },
    googleDocFolderId: {
      type: String,
      default: '',
    },
    googleDocStatus: {
      type: String,
      enum: [
        '',
        'draft',
        'review',
        'published',
        'archive',
      ],
      default: '',
      index: true,
    },
    googleDocYear: {
      type: Number,
      default: null,
      index: true,
    },
    googleDocSyncedAt: {
      type: Date,
      default: null,
    },
    googleDocImageMap: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    googleDocImageCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    urlImportImageMediaIds: {
      // Media copies created from source URLs when the Google Doc is first
      // imported. These provide a safe fallback if Google image contentUri
      // cannot be fetched during the first CMS synchronization.
      type: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Media',
      }],
      default: [],
    },

  },
  {
    timestamps: true,
    collection: 'articles',
  },
);

schema.index({ sourceUrlHash: 1, sourceCanonicalUrl: 1 });

export default getOrCreateModel(
  'Article',
  schema,
  'articles',
);
