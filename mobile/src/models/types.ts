export type User = { id: string; name: string; email: string; role?: 'LEARNER' | 'ADMIN'; nativeLang: string; targetLang: string; level: string; onboardedAt?: string | null; preferences?: {
  appearance?: 'light' | 'dark' | 'system'; dailyMinutes?: 5 | 10 | 15 | 20 | 30;
  goal?: 'study' | 'work' | 'travel' | 'daily'; ageGroup?: 'under18' | '18-24' | '25-34' | '35+';
  referral?: 'friends' | 'school' | 'internet' | 'other';
} | null };
export type Category = { id: string; name: string; icon: string; color: string; _count?: { courses: number } };
type Lesson = { id: string; title: string; minutes: number; contentType: string; preview: string; hasPractice?: boolean };
export type Course = { id: string; title: string; description: string; category: Category; categoryId: string; level: string; language: string; minutes: number; lessonsCount: number; accent: string; illustration: string; featured: boolean; lessons?: Lesson[] };
export type Enrollment = { courseId: string; createdAt: string; course: Course };
