import type { FastifyInstance } from 'fastify';
import { curriculum, lessonById, units } from '@maijia/content';
import { httpError } from '../server.ts';

/**
 * Le contenu est statique et embarqué : il est servi tel quel plutôt que
 * stocké en base. Le client le met en cache pour jouer hors ligne, la version
 * lui dit quand rafraîchir.
 */
export function registerCurriculumRoutes(app: FastifyInstance): void {
  app.get('/curriculum', async () => curriculum);

  app.get('/curriculum/version', async () => ({ version: curriculum.version }));

  app.get('/units', async () =>
    units.map((u) => ({
      id: u.id,
      order: u.order,
      title: u.title,
      titleZh: u.titleZh,
      subtitle: u.subtitle,
      scene: u.scene,
      accent: u.accent,
      lessons: u.lessons.map((l) => ({
        id: l.id,
        title: l.title,
        subtitle: l.subtitle,
        xp: l.xp,
        exerciseCount: l.exercises.length,
      })),
    })),
  );

  app.get<{ Params: { id: string } }>('/lessons/:id', async (req) => {
    const lesson = lessonById(req.params.id);
    if (!lesson) throw httpError(404, 'Leçon introuvable');
    return lesson;
  });
}
