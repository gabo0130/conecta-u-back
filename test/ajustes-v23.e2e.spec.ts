import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { RequestProjectAnalysisUseCase } from '../src/application/use-cases/request-project-analysis.use-case';
import {
  EMAILS,
  resetData,
  seedScenario,
  type Scenario,
} from './support/fixtures';
import { createTestApp, login } from './support/test-app';

// Ajustes v2.3 (sustentación del Corte Tres) por HTTP con la base de pruebas:
// F1 estructura académica (RF12, RF3), F2 áreas de conocimiento (RF5, RF10) y F3 foto (RF3, RF8).

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const PDF = Buffer.from('%PDF-1.7\n% no es una foto\n');

describe('Ajustes v2.3 (integración)', () => {
  let app: INestApplication;
  let scenario: Scenario;
  let admin: string;
  let owner: string;
  let otherLeader: string;
  let collaborator: string;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    await resetData(app);
    scenario = await seedScenario(app);
    [admin, owner, otherLeader, collaborator] = await Promise.all([
      login(app, EMAILS.admin),
      login(app, EMAILS.owner),
      login(app, EMAILS.otherLeader),
      login(app, EMAILS.collaborator),
    ]);
  });

  afterAll(() => app.close());

  describe('F1 · Facultad → Departamento → Programa → Grupo o Semillero', () => {
    let facultyId: string;
    let departmentId: string;
    let programId: string;
    let seedbedId: string;

    it('el ADMIN crea cada nivel asociado a su superior', async () => {
      facultyId = (
        await http()
          .post('/api/admin/catalogs/faculties')
          .auth(admin, { type: 'bearer' })
          .send({ name: 'Facultad de Ingeniería' })
          .expect(201)
      ).body.id;
      departmentId = (
        await http()
          .post('/api/admin/catalogs/departments')
          .auth(admin, { type: 'bearer' })
          .send({ name: 'Sistemas e Informática', facultyId })
          .expect(201)
      ).body.id;
      programId = (
        await http()
          .post('/api/admin/catalogs/programs')
          .auth(admin, { type: 'bearer' })
          .send({ code: 'ISW', name: 'Ingeniería de Software', departmentId })
          .expect(201)
      ).body.id;
      seedbedId = (
        await http()
          .post('/api/admin/catalogs/research-groups')
          .auth(admin, { type: 'bearer' })
          .send({ name: 'Semillero de Datos', type: 'SEMILLERO', programId })
          .expect(201)
      ).body.id;

      const tree = await http()
        .get('/api/catalogs/academic-structure')
        .expect(200);
      expect(tree.body.faculties).toContainEqual({
        id: facultyId,
        name: 'Facultad de Ingeniería',
        departments: [
          {
            id: departmentId,
            name: 'Sistemas e Informática',
            programs: [
              {
                id: programId,
                code: 'ISW',
                name: 'Ingeniería de Software',
                researchGroups: [
                  {
                    id: seedbedId,
                    name: 'Semillero de Datos',
                    type: 'SEMILLERO',
                  },
                ],
              },
            ],
          },
        ],
      });
    });

    it('un programa nuevo exige su departamento y no repite nombres de semillero', async () => {
      await http()
        .post('/api/admin/catalogs/programs')
        .auth(admin, { type: 'bearer' })
        .send({ code: 'XYZ', name: 'Sin departamento' })
        .expect(422);
      await http()
        .post('/api/admin/catalogs/research-groups')
        .auth(admin, { type: 'bearer' })
        .send({ name: 'Semillero de Datos', type: 'SEMILLERO', programId })
        .expect(409);
    });

    it('no desactiva un nivel con hijos activos', async () => {
      const response = await http()
        .patch(`/api/admin/catalogs/faculties/${facultyId}`)
        .auth(admin, { type: 'bearer' })
        .send({ active: false })
        .expect(409);
      expect(response.body.message).toContain('departamentos activos');

      await http()
        .patch(`/api/admin/catalogs/programs/${programId}`)
        .auth(admin, { type: 'bearer' })
        .send({ active: false })
        .expect(409);
    });

    it('lista los semilleros por programa sin sesión (registro) y solo el ADMIN gestiona', async () => {
      const groups = await http()
        .get(`/api/catalogs/research-groups?programId=${programId}`)
        .expect(200);
      expect(groups.body.researchGroups).toHaveLength(1);

      await http()
        .post('/api/admin/catalogs/faculties')
        .auth(owner, { type: 'bearer' })
        .send({ name: 'Otra' })
        .expect(403);
    });

    it('la persona elige un semillero del catálogo de su programa', async () => {
      const own = (
        await http()
          .post('/api/admin/catalogs/research-groups')
          .auth(admin, { type: 'bearer' })
          .send({
            name: 'Grupo GIDIS',
            type: 'GRUPO_INVESTIGACION',
            programId: scenario.programId,
          })
          .expect(201)
      ).body.id as string;

      await http()
        .patch('/api/collaborators/me')
        .auth(collaborator, { type: 'bearer' })
        .send({ truthfulnessDeclared: true, researchGroupId: seedbedId })
        .expect(422);

      const saved = await http()
        .patch('/api/collaborators/me')
        .auth(collaborator, { type: 'bearer' })
        .send({ truthfulnessDeclared: true, researchGroupId: own })
        .expect(200);
      expect(saved.body).toMatchObject({
        researchGroupId: own,
        researchGroup: 'Grupo GIDIS',
      });
    });
  });

  describe('F2 · áreas de conocimiento del proyecto', () => {
    let areaId: string;
    let subareaId: string;

    beforeAll(async () => {
      areaId = (
        await http()
          .post('/api/admin/catalogs/knowledge-areas')
          .auth(admin, { type: 'bearer' })
          .send({ name: 'Ciencias sociales' })
          .expect(201)
      ).body.id;
      subareaId = (
        await http()
          .post('/api/admin/catalogs/knowledge-areas')
          .auth(admin, { type: 'bearer' })
          .send({ name: 'Ciencias de la educación', parentId: areaId })
          .expect(201)
      ).body.id;
    });

    const project = (knowledgeAreaIds?: string[]) => ({
      title: 'Plataforma educativa',
      summary: 'Resumen',
      objectives: 'Objetivos',
      executingEntity: 'UFPS',
      durationMonths: 6,
      typeId: scenario.typeId,
      categoryId: scenario.categoryId,
      deliverables: [{ name: 'Informe', scope: 'Final' }],
      ...(knowledgeAreaIds ? { knowledgeAreaIds } : {}),
    });

    it('el proyecto se registra con una o varias áreas, no con un programa', async () => {
      await http()
        .post('/api/projects')
        .auth(owner, { type: 'bearer' })
        .send(project())
        .expect(422);
      await http()
        .post('/api/projects')
        .auth(owner, { type: 'bearer' })
        .send({ ...project([subareaId]), programId: scenario.programId })
        .expect(422);

      const created = await http()
        .post('/api/projects')
        .auth(owner, { type: 'bearer' })
        .send(project([subareaId, scenario.knowledgeAreaId]))
        .expect(201);
      expect(
        (created.body.knowledgeAreas as { id: string }[]).map((a) => a.id),
      ).toEqual(expect.arrayContaining([subareaId, scenario.knowledgeAreaId]));
      expect(created.body).not.toHaveProperty('programId');
    });

    it('las estadísticas cuentan proyectos por área y filtran por ella (con sus subáreas)', async () => {
      const all = await http()
        .get('/api/admin/stats')
        .auth(admin, { type: 'bearer' })
        .expect(200);
      expect(all.body.projects.byKnowledgeArea).toContainEqual({
        key: areaId,
        label: 'Ciencias sociales',
        count: 1,
      });
      expect(all.body.people).toHaveProperty('byFaculty');

      const filtered = await http()
        .get(`/api/admin/stats?knowledgeAreaId=${areaId}`)
        .auth(admin, { type: 'bearer' })
        .expect(200);
      expect(filtered.body.projects.total).toBe(1);
    });

    it('un área con subáreas activas no se desactiva', async () => {
      await http()
        .patch(`/api/admin/catalogs/knowledge-areas/${areaId}`)
        .auth(admin, { type: 'bearer' })
        .send({ active: false })
        .expect(409);
    });
  });

  describe('F3 · foto de perfil', () => {
    it('la persona sube una JPG o PNG validada por su contenido', async () => {
      await http()
        .put('/api/collaborators/me/photo')
        .auth(collaborator, { type: 'bearer' })
        .attach('file', PDF, 'foto.png')
        .expect(422);

      const uploaded = await http()
        .put('/api/collaborators/me/photo')
        .auth(collaborator, { type: 'bearer' })
        .attach('file', PNG, 'foto.png')
        .expect(200);
      expect(uploaded.body.photoUpdatedAt).toEqual(expect.any(String));

      const photo = await http()
        .get('/api/collaborators/me/photo')
        .auth(collaborator, { type: 'bearer' })
        .expect(200);
      expect(photo.headers['content-type']).toBe('image/png');
      expect(photo.headers['cache-control']).toBe('private, max-age=300');
      expect(Buffer.from(photo.body as Buffer)).toEqual(PNG);
    });

    it('el líder la ve solo de quien le fue recomendado', async () => {
      await http()
        .post(`/api/projects/${scenario.projectId}/analysis`)
        .auth(owner, { type: 'bearer' })
        .expect(202);
      await app.get(RequestProjectAnalysisUseCase).whenIdle();
      const recommendations = await http()
        .post(`/api/projects/${scenario.projectId}/recommendations`)
        .auth(owner, { type: 'bearer' })
        .send({ includeUnavailable: true })
        .expect(200);
      expect(JSON.stringify(recommendations.body)).toContain('photoUpdatedAt');

      const url = `/api/collaborators/${scenario.candidates.available}/photo`;
      await http().get(url).auth(owner, { type: 'bearer' }).expect(200);
      await http().get(url).auth(otherLeader, { type: 'bearer' }).expect(403);
      await http().get(url).auth(admin, { type: 'bearer' }).expect(200);
    });

    it('el ADMIN la quita y vuelven las iniciales', async () => {
      await http()
        .delete(
          `/api/admin/collaborators/${scenario.candidates.available}/photo`,
        )
        .auth(admin, { type: 'bearer' })
        .expect(204);
      await http()
        .get('/api/collaborators/me/photo')
        .auth(collaborator, { type: 'bearer' })
        .expect(404);
      const me = await http()
        .get('/api/collaborators/me')
        .auth(collaborator, { type: 'bearer' })
        .expect(200);
      expect(me.body.photoUpdatedAt).toBeNull();
    });
  });
});
