import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Ajustes v2.3 (sustentación del Corte Tres), migración única y reversible:
 *
 * F1 · Estructura académica (RF12): Facultad → Departamento → Programa → Grupo de investigación
 * o Semillero. La facultad de texto de cada programa pasa a ser una facultad del catálogo con un
 * departamento «Sin departamento»; el semillero de texto de cada persona pasa al catálogo de su
 * programa cuando se reconoce como semillero o grupo.
 *
 * F2 · Áreas de conocimiento (RF5, RF12): catálogo con la clasificación OCDE; cada proyecto
 * queda con el área de su programa cuando la correspondencia es evidente.
 *
 * F3 · Foto de perfil (RF3, RF11): la persona guarda su foto en el almacenamiento privado
 * (RT16); aquí solo quedan la clave, el tipo y la fecha (columnas nulas).
 *
 * No se borra ningún dato: `programs.faculty`, `collaborators.researchGroup` y
 * `projects.programId` se conservan (en desuso), así `down` deja todo como estaba.
 */
export class AdjustAcademicStructureV231791800000000 implements MigrationInterface {
  name = 'AdjustAcademicStructureV231791800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // --- F1: catálogo de la estructura académica -------------------------------------------
    await queryRunner.query(
      `CREATE TABLE "faculties" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_faculties_name" UNIQUE ("name"), CONSTRAINT "PK_faculties" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "departments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "facultyId" uuid NOT NULL, "active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_departments_faculty_name" UNIQUE ("facultyId", "name"), CONSTRAINT "PK_departments" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "departments" ADD CONSTRAINT "FK_departments_faculty" FOREIGN KEY ("facultyId") REFERENCES "faculties"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "programs" ADD "departmentId" uuid`);
    await queryRunner.query(
      `ALTER TABLE "programs" ADD CONSTRAINT "FK_programs_department" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."research_group_type" AS ENUM('GRUPO_INVESTIGACION', 'SEMILLERO')`,
    );
    await queryRunner.query(
      `CREATE TABLE "research_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(160) NOT NULL, "type" "public"."research_group_type" NOT NULL, "programId" uuid NOT NULL, "active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_research_groups_program_name" UNIQUE ("programId", "name"), CONSTRAINT "PK_research_groups" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "research_groups" ADD CONSTRAINT "FK_research_groups_program" FOREIGN KEY ("programId") REFERENCES "programs"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" ADD "researchGroupId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" ADD CONSTRAINT "FK_collaborators_research_group" FOREIGN KEY ("researchGroupId") REFERENCES "research_groups"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    // Facultades desde el texto de cada programa; los programas sin facultad van a «Sin facultad».
    await queryRunner.query(
      `INSERT INTO "faculties" ("name")
       SELECT DISTINCT COALESCE(NULLIF(TRIM("faculty"), ''), 'Sin facultad') FROM "programs"`,
    );
    await queryRunner.query(
      `INSERT INTO "departments" ("name", "facultyId")
       SELECT 'Sin departamento', "id" FROM "faculties"`,
    );
    await queryRunner.query(
      `UPDATE "programs" p SET "departmentId" = d."id"
       FROM "departments" d JOIN "faculties" f ON f."id" = d."facultyId"
       WHERE d."name" = 'Sin departamento'
         AND f."name" = COALESCE(NULLIF(TRIM(p."faculty"), ''), 'Sin facultad')`,
    );

    // Semilleros y grupos desde el texto de cada persona (solo si se reconoce y tiene programa).
    await queryRunner.query(
      `INSERT INTO "research_groups" ("name", "type", "programId")
       SELECT DISTINCT ON (c."programId", LOWER(TRIM(c."researchGroup")))
              LEFT(TRIM(c."researchGroup"), 160),
              (CASE WHEN TRIM(c."researchGroup") ILIKE 'semillero%' THEN 'SEMILLERO'
                    ELSE 'GRUPO_INVESTIGACION' END)::"public"."research_group_type",
              c."programId"
       FROM "collaborators" c
       WHERE c."programId" IS NOT NULL
         AND (TRIM(c."researchGroup") ILIKE 'semillero%' OR TRIM(c."researchGroup") ILIKE 'grupo%')
       ORDER BY c."programId", LOWER(TRIM(c."researchGroup")), TRIM(c."researchGroup")`,
    );
    await queryRunner.query(
      `UPDATE "collaborators" c SET "researchGroupId" = g."id"
       FROM "research_groups" g
       WHERE g."programId" = c."programId"
         AND LOWER(g."name") = LOWER(LEFT(TRIM(c."researchGroup"), 160))`,
    );

    // --- F2: áreas de conocimiento --------------------------------------------------------
    await queryRunner.query(
      `CREATE TABLE "knowledge_areas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying(120) NOT NULL, "parentId" uuid, "active" boolean NOT NULL DEFAULT true, CONSTRAINT "UQ_knowledge_areas_name" UNIQUE ("name"), CONSTRAINT "PK_knowledge_areas" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "knowledge_areas" ADD CONSTRAINT "FK_knowledge_areas_parent" FOREIGN KEY ("parentId") REFERENCES "knowledge_areas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE TABLE "project_knowledge_areas" ("projectId" uuid NOT NULL, "knowledgeAreaId" uuid NOT NULL, CONSTRAINT "PK_project_knowledge_areas" PRIMARY KEY ("projectId", "knowledgeAreaId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_project_knowledge_areas_area" ON "project_knowledge_areas" ("knowledgeAreaId")`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_knowledge_areas" ADD CONSTRAINT "FK_project_knowledge_areas_project" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "project_knowledge_areas" ADD CONSTRAINT "FK_project_knowledge_areas_area" FOREIGN KEY ("knowledgeAreaId") REFERENCES "knowledge_areas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    for (const [area, subareas] of OECD_AREAS) {
      await queryRunner.query(
        `INSERT INTO "knowledge_areas" ("name") VALUES ($1)`,
        [area],
      );
      for (const subarea of subareas) {
        await queryRunner.query(
          `INSERT INTO "knowledge_areas" ("name", "parentId")
           SELECT $1, "id" FROM "knowledge_areas" WHERE "name" = $2`,
          [subarea, area],
        );
      }
    }

    // Cada proyecto con programa queda con el área evidente de ese programa (la primera regla que
    // coincide con el nombre); si ninguna coincide, el proyecto queda sin áreas.
    for (const [pattern, area] of PROGRAM_AREA_RULES) {
      await queryRunner.query(
        `INSERT INTO "project_knowledge_areas" ("projectId", "knowledgeAreaId")
         SELECT p."id", a."id"
         FROM "projects" p
         JOIN "programs" pr ON pr."id" = p."programId"
         JOIN "knowledge_areas" a ON a."name" = $2
         WHERE pr."name" ILIKE $1
           AND NOT EXISTS (SELECT 1 FROM "project_knowledge_areas" x WHERE x."projectId" = p."id")`,
        [pattern, area],
      );
    }

    // --- F3: foto de perfil ---------------------------------------------------------------
    await queryRunner.query(
      `ALTER TABLE "collaborators" ADD "photoKey" character varying(300)`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" ADD "photoMimeType" character varying(20)`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" ADD "photoUpdatedAt" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "collaborators" DROP COLUMN "photoUpdatedAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" DROP COLUMN "photoMimeType"`,
    );
    await queryRunner.query(`ALTER TABLE "collaborators" DROP COLUMN "photoKey"`);
    await queryRunner.query(`DROP TABLE "project_knowledge_areas"`);
    await queryRunner.query(`DROP TABLE "knowledge_areas"`);
    await queryRunner.query(
      `ALTER TABLE "collaborators" DROP CONSTRAINT "FK_collaborators_research_group"`,
    );
    await queryRunner.query(
      `ALTER TABLE "collaborators" DROP COLUMN "researchGroupId"`,
    );
    await queryRunner.query(`DROP TABLE "research_groups"`);
    await queryRunner.query(`DROP TYPE "public"."research_group_type"`);
    await queryRunner.query(
      `ALTER TABLE "programs" DROP CONSTRAINT "FK_programs_department"`,
    );
    await queryRunner.query(`ALTER TABLE "programs" DROP COLUMN "departmentId"`);
    await queryRunner.query(`DROP TABLE "departments"`);
    await queryRunner.query(`DROP TABLE "faculties"`);
  }
}

/** Clasificación OCDE (Manual de Frascati): seis áreas con sus subáreas principales. */
const OECD_AREAS: [string, string[]][] = [
  [
    'Ciencias naturales',
    [
      'Matemáticas',
      'Ciencias de la computación y de la información',
      'Ciencias físicas',
      'Ciencias químicas',
      'Ciencias de la tierra y medioambientales',
      'Ciencias biológicas',
    ],
  ],
  [
    'Ingeniería y tecnología',
    [
      'Ingeniería civil',
      'Ingeniería eléctrica, electrónica e informática',
      'Ingeniería mecánica',
      'Ingeniería química',
      'Ingeniería de materiales',
      'Ingeniería médica',
      'Ingeniería ambiental',
      'Biotecnología industrial',
      'Nanotecnología',
    ],
  ],
  [
    'Ciencias médicas y de la salud',
    [
      'Medicina básica',
      'Medicina clínica',
      'Ciencias de la salud',
      'Biotecnología en salud',
    ],
  ],
  [
    'Ciencias agrícolas',
    [
      'Agricultura, silvicultura y pesca',
      'Ciencias animales y lechería',
      'Ciencias veterinarias',
      'Biotecnología agrícola',
    ],
  ],
  [
    'Ciencias sociales',
    [
      'Psicología',
      'Economía y negocios',
      'Ciencias de la educación',
      'Sociología',
      'Derecho',
      'Ciencias políticas',
      'Geografía social y económica',
      'Periodismo y comunicaciones',
    ],
  ],
  [
    'Humanidades',
    [
      'Historia y arqueología',
      'Idiomas y literatura',
      'Filosofía, ética y religión',
      'Arte',
    ],
  ],
];

/** Patrón del nombre del programa → área o subárea OCDE; gana la primera que coincide. */
const PROGRAM_AREA_RULES: [string, string][] = [
  ['Licenciatura%', 'Ciencias de la educación'],
  ['%Sistemas%', 'Ingeniería eléctrica, electrónica e informática'],
  ['%Electr%', 'Ingeniería eléctrica, electrónica e informática'],
  ['%Civil%', 'Ingeniería civil'],
  ['%Mecánica%', 'Ingeniería mecánica'],
  ['%Ambiental%', 'Ingeniería ambiental'],
  ['%Biotecnol%', 'Biotecnología industrial'],
  ['Química%', 'Ciencias químicas'],
  ['%Agro%', 'Agricultura, silvicultura y pesca'],
  ['Zootecnia%', 'Ciencias animales y lechería'],
  ['Ingeniería%', 'Ingeniería y tecnología'],
  ['Estadística%', 'Matemáticas'],
  ['Arquitectura%', 'Arte'],
  ['Diseño%', 'Arte'],
  ['Administración%', 'Economía y negocios'],
  ['Comercio%', 'Economía y negocios'],
  ['Contaduría%', 'Economía y negocios'],
  ['Enfermería%', 'Ciencias de la salud'],
  ['%Salud%', 'Ciencias de la salud'],
  ['Trabajo Social%', 'Sociología'],
  ['Comunicación%', 'Periodismo y comunicaciones'],
  ['Derecho%', 'Derecho'],
];
