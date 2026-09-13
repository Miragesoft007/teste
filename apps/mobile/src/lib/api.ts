import Constants from 'expo-constants';
import type { Curriculum, Lesson, Lexeme, SceneKey } from '@maijia/content';

/**
 * Client HTTP de l'API Maijia.
 *
 * Le jeton est injecté par la session plutôt que lu ici : garder le client sans
 * état permet de le tester et de le réutiliser avant connexion (le contenu est
 * public).
 */

const baseUrl: string =
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
  'http://localhost:3000';

export interface User {
  id: string;
  email: string;
  displayName: string;
  xp: number;
  streak: number;
  lastActiveDay: string | null;
  dailyGoalWords: number;
}

export interface UnitSummary {
  id: string;
  order: number;
  title: string;
  titleZh: string;
  subtitle: string;
  scene: SceneKey;
  accent: string;
  lessons: Array<{
    id: string;
    title: string;
    subtitle: string;
    xp: number;
    exerciseCount: number;
  }>;
}

export interface Progress {
  totalXp: number;
  streak: number;
  /** XP gagnés aujourd'hui ; l'objectif du jour, lui, est en mots (voir /daily). */
  todayXp: number;
  dueCount: number;
  lessons: Array<{
    lessonId: string;
    bestCorrect: number;
    total: number;
    xpEarned: number;
    completedAt: string;
  }>;
}

export interface DueCard {
  cardId: string;
  lexeme: Lexeme;
  dueAt: string;
  intervalDays: number;
  reps: number;
}

export interface DailyPlan {
  goalWords: number;
  introducedToday: number;
  remaining: number;
  newLexemeIds: string[];
  goalReached: boolean;
  curriculumExhausted: boolean;
  newWords: Lexeme[];
  dueCount: number;
  streak: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    // Distinguer « serveur injoignable » d'une vraie réponse d'erreur : c'est
    // le cas le plus fréquent en développement, et le message doit le dire.
    throw new ApiError(0, `Serveur injoignable (${baseUrl})`);
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload
        ? String((payload as { error: unknown }).error)
        : `Erreur ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return payload as T;
}

export const api = {
  baseUrl,

  register: (email: string, password: string, displayName?: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: { email, password, displayName },
    }),

  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    }),

  me: (token: string) => request<{ user: User }>('/auth/me', { token }),

  daily: (token: string) => request<DailyPlan>('/daily', { token }),

  learnWord: (token: string, lexemeId: string) =>
    request<{ lexemeId: string; introducedToday: number }>('/daily/learn', {
      method: 'POST',
      token,
      body: { lexemeId },
    }),

  setDailyGoal: (token: string, dailyGoalWords: number) =>
    request<{ dailyGoalWords: number }>('/daily/goal', {
      method: 'PATCH',
      token,
      body: { dailyGoalWords },
    }),

  units: () => request<UnitSummary[]>('/units'),

  curriculum: () => request<Curriculum>('/curriculum'),

  lesson: (id: string) => request<Lesson>(`/lessons/${id}`),

  progress: (token: string) => request<Progress>('/progress', { token }),

  completeLesson: (
    token: string,
    lessonId: string,
    correctCount: number,
    totalCount: number,
  ) =>
    request<{
      lessonId: string;
      xpEarned: number;
      totalXp: number;
      streak: number;
      perfect: boolean;
    }>(`/lessons/${lessonId}/complete`, {
      method: 'POST',
      token,
      body: { correctCount, totalCount },
    }),

  dueCards: (token: string, limit = 20) =>
    request<{ cards: DueCard[] }>(`/review/due?limit=${limit}`, { token }),

  answerCard: (token: string, cardId: string, grade: string) =>
    request<{ cardId: string; dueAt: string; intervalDays: number }>(
      '/review/answer',
      { method: 'POST', token, body: { cardId, grade } },
    ),

  reviewStats: (token: string) =>
    request<{
      perDay: Array<{ day: string; n: number }>;
      consolidated: number;
      totalCards: number;
    }>('/review/stats', { token }),
};
