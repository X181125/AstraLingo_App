import type { Feedback } from './learning';

export type WritingReview = {
  score: number;
  comment: string;
  criteria: Feedback['criteria'];
  suggestedText: string | null;
  publishedAt: string | null;
};

type WritingSubmission = {
  id: string;
  publicId: number;
  lesson: { id: string; title: string };
  submittedAt: string;
};

export type AdminWritingItem = WritingSubmission & {
  studentName: string;
  reviewState: 'PENDING' | 'DRAFT' | 'PUBLISHED';
};

export type AdminReview = WritingReview & {
  revision: number;
  updatedAt: string;
  placementBand: import('@/features/placement/placement').Band | null;
};

export type AdminWritingDetail = Omit<AdminWritingItem, 'reviewState'> & {
  text: string;
  assignment?: string;
  aiFeedback: Feedback | null;
  review: AdminReview | null;
  available: boolean;
  isPlacement: boolean;
};

export type WritingResultItem = {
  attempt: WritingSubmission;
  score: number;
  publishedAt: string;
};

export type WritingResult = { attempt: WritingSubmission; review: WritingReview; text: string };
