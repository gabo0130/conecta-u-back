import * as bcrypt from 'bcryptjs';
import { In, IsNull } from 'typeorm';
import type { AvailabilityStatus } from '../../domain/entities/availability-status.type';
import type { ExperienceType } from '../../domain/entities/experience-type.type';
import type { Level } from '../../domain/entities/level.type';
import type { PersonIdentification } from '../../domain/entities/person-identification';
import type { PersonType } from '../../domain/entities/person-type.type';
import type { TemplateField } from '../../domain/entities/template-field.type';
import { normalizeSkillName } from '../../shared/utils/normalize-skill-name';
import {
  UFPS_CAREER_SKILLS,
  type SeedSkill,
} from './seed-data/ufps-career-skills';
import { AppDataSource } from './data-source';
import {
  seedAcademicStructure,
  type SeedProgram,
} from './seed-academic-structure';
import { CollaboratorOrmEntity } from './typeorm/collaborator.orm-entity';
import { CollaboratorSkillOrmEntity } from './typeorm/collaborator-skill.orm-entity';
import { ExperienceOrmEntity } from './typeorm/experience.orm-entity';
import { ProjectCategoryOrmEntity } from './typeorm/project-category.orm-entity';
import { ProjectTypeOrmEntity } from './typeorm/project-type.orm-entity';
import { ProjectOrmEntity } from './typeorm/project.orm-entity';
import { SkillOrmEntity } from './typeorm/skill.orm-entity';
import { UserOrmEntity } from './typeorm/user.orm-entity';

const PASSWORD = 'Test1234!';

// ---------------------------------------------------------------------------
// Catálogos
// ---------------------------------------------------------------------------

// Catálogo oficial de pregrado (https://ww2.ufps.edu.co/universidad/perfiles/aspirantes/952).
// `DGR` (Diseño Gráfico) y `EST` (Estadística) ya estaban sembrados pero no aparecen en esa
// fuente; se conservan tal cual (no se borran datos) en lugar de asumir que están mal.
const PROGRAMS: SeedProgram[] = [
  { code: 'ISI', name: 'Ingeniería de Sistemas', faculty: 'Ingeniería' },
  { code: 'IEL', name: 'Ingeniería Electrónica', faculty: 'Ingeniería' },
  { code: 'IIN', name: 'Ingeniería Industrial', faculty: 'Ingeniería' },
  { code: 'DGR', name: 'Diseño Gráfico', faculty: 'Artes' },
  { code: 'EST', name: 'Estadística', faculty: 'Ciencias Básicas' },
  { code: 'ARQ', name: 'Arquitectura', faculty: 'Ingeniería' },
  { code: 'IAM', name: 'Ingeniería Ambiental', faculty: 'Ingeniería' },
  { code: 'IBT', name: 'Ingeniería Biotecnológica', faculty: 'Ingeniería' },
  { code: 'ICI', name: 'Ingeniería Civil', faculty: 'Ingeniería' },
  { code: 'IMI', name: 'Ingeniería de Minas', faculty: 'Ingeniería' },
  { code: 'IEM', name: 'Ingeniería Electromecánica', faculty: 'Ingeniería' },
  { code: 'IME', name: 'Ingeniería Mecánica', faculty: 'Ingeniería' },
  {
    code: 'IAG',
    name: 'Ingeniería Agroindustrial',
    faculty: 'Ciencias Agrarias y del Ambiente',
  },
  {
    code: 'IAN',
    name: 'Ingeniería Agronómica',
    faculty: 'Ciencias Agrarias y del Ambiente',
  },
  {
    code: 'ZOO',
    name: 'Zootecnia',
    faculty: 'Ciencias Agrarias y del Ambiente',
  },
  {
    code: 'LMA',
    name: 'Licenciatura en Matemáticas',
    faculty: 'Ciencias Básicas',
  },
  {
    code: 'LCN',
    name: 'Licenciatura en Ciencias Naturales y Educación Ambiental',
    faculty: 'Ciencias Básicas',
  },
  { code: 'QIN', name: 'Química Industrial', faculty: 'Ciencias Básicas' },
  {
    code: 'ADE',
    name: 'Administración de Empresas',
    faculty: 'Ciencias Empresariales',
  },
  {
    code: 'CIN',
    name: 'Comercio Internacional',
    faculty: 'Ciencias Empresariales',
  },
  {
    code: 'CPU',
    name: 'Contaduría Pública',
    faculty: 'Ciencias Empresariales',
  },
  { code: 'ENF', name: 'Enfermería', faculty: 'Ciencias de la Salud' },
  {
    code: 'SST',
    name: 'Seguridad y Salud en el Trabajo',
    faculty: 'Ciencias de la Salud',
  },
  { code: 'TSO', name: 'Trabajo Social', faculty: 'Ciencias de la Salud' },
  {
    code: 'CSO',
    name: 'Comunicación Social',
    faculty: 'Educación, Artes y Humanidades',
  },
  {
    code: 'LEI',
    name: 'Licenciatura en Educación Infantil',
    faculty: 'Educación, Artes y Humanidades',
  },
  { code: 'DER', name: 'Derecho', faculty: 'Educación, Artes y Humanidades' },
];

const BASE_SKILLS: SeedSkill[] = [
  {
    name: 'React',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['reactjs'],
  },
  {
    name: 'Next.js',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['nextjs'],
  },
  {
    name: 'TypeScript',
    type: 'CONOCIMIENTO',
    category: 'LENGUAJE',
    synonyms: ['ts'],
  },
  {
    name: 'JavaScript',
    type: 'CONOCIMIENTO',
    category: 'LENGUAJE',
    synonyms: ['js'],
  },
  {
    name: 'Node.js',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['nodejs'],
  },
  {
    name: 'NestJS',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['nest'],
  },
  {
    name: 'PostgreSQL',
    type: 'CONOCIMIENTO',
    category: 'BASE_DATOS',
    synonyms: ['postgres'],
  },
  { name: 'MySQL', type: 'CONOCIMIENTO', category: 'BASE_DATOS' },
  {
    name: 'MongoDB',
    type: 'CONOCIMIENTO',
    category: 'BASE_DATOS',
    synonyms: ['mongo'],
  },
  { name: 'Docker', type: 'CONOCIMIENTO', category: 'NUBE_DEVOPS' },
  { name: 'AWS', type: 'CONOCIMIENTO', category: 'NUBE_DEVOPS' },
  { name: 'Git', type: 'CONOCIMIENTO', category: 'HERRAMIENTA' },
  { name: 'Figma', type: 'CONOCIMIENTO', category: 'DISENO_UX' },
  { name: 'Prototipado', type: 'CONOCIMIENTO', category: 'DISENO_UX' },
  { name: 'Usabilidad', type: 'CONOCIMIENTO', category: 'DISENO_UX' },
  { name: 'Análisis de datos', type: 'CONOCIMIENTO', category: 'DATOS_IA' },
  { name: 'SQL', type: 'CONOCIMIENTO', category: 'BASE_DATOS' },
  {
    name: 'Power BI',
    type: 'CONOCIMIENTO',
    category: 'DATOS_IA',
    synonyms: ['powerbi'],
  },
  { name: 'Python', type: 'CONOCIMIENTO', category: 'LENGUAJE' },
  { name: 'Java', type: 'CONOCIMIENTO', category: 'LENGUAJE' },
  {
    name: 'Spring Boot',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['springboot'],
  },
  { name: 'IoT', type: 'CONOCIMIENTO', category: 'OTRA' },
  { name: 'Arduino', type: 'CONOCIMIENTO', category: 'HERRAMIENTA' },
  {
    name: 'Excel avanzado',
    type: 'CONOCIMIENTO',
    category: 'HERRAMIENTA',
    synonyms: ['excel'],
  },
  { name: 'Lean Manufacturing', type: 'CONOCIMIENTO', category: 'METODOLOGIA' },
  { name: 'HTML', type: 'CONOCIMIENTO', category: 'LENGUAJE' },
  { name: 'CSS', type: 'CONOCIMIENTO', category: 'LENGUAJE' },
  {
    name: 'Tailwind CSS',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['tailwind'],
  },
  { name: 'Scrum', type: 'CONOCIMIENTO', category: 'METODOLOGIA' },
  {
    name: 'Trabajo en equipo',
    type: 'HABILIDAD_BLANDA',
    category: 'TRABAJO_EQUIPO',
  },
  { name: 'Liderazgo', type: 'HABILIDAD_BLANDA', category: 'LIDERAZGO' },
  { name: 'Comunicación', type: 'HABILIDAD_BLANDA', category: 'COMUNICACION' },
  {
    name: 'Resolución de problemas',
    type: 'HABILIDAD_BLANDA',
    category: 'OTRA',
  },
  { name: 'Pensamiento analítico', type: 'HABILIDAD_BLANDA', category: 'OTRA' },
  { name: 'Gestión del tiempo', type: 'HABILIDAD_BLANDA', category: 'GESTION' },
  {
    name: 'Gestión de proyectos',
    type: 'HABILIDAD_BLANDA',
    category: 'GESTION',
  },
  { name: 'Creatividad', type: 'HABILIDAD_BLANDA', category: 'OTRA' },
  { name: 'Adaptabilidad', type: 'HABILIDAD_BLANDA', category: 'OTRA' }, // Ampliación del catálogo (Iteración 2): más vocabulario para que el análisis con IA mapee sus habilidades.
  {
    name: 'C#',
    type: 'CONOCIMIENTO',
    category: 'LENGUAJE',
    synonyms: ['csharp', 'c sharp'],
  },
  { name: 'PHP', type: 'CONOCIMIENTO', category: 'LENGUAJE' },
  {
    name: 'C++',
    type: 'CONOCIMIENTO',
    category: 'LENGUAJE',
    synonyms: ['cpp'],
  },
  {
    name: 'Angular',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['angularjs'],
  },
  {
    name: 'Vue.js',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['vue', 'vuejs'],
  },
  { name: 'Django', type: 'CONOCIMIENTO', category: 'FRAMEWORK' },
  { name: 'Laravel', type: 'CONOCIMIENTO', category: 'FRAMEWORK' },
  {
    name: '.NET',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['dotnet', 'asp.net'],
  },
  {
    name: 'Flutter',
    type: 'CONOCIMIENTO',
    category: 'FRAMEWORK',
    synonyms: ['dart'],
  },
  {
    name: 'SQL Server',
    type: 'CONOCIMIENTO',
    category: 'BASE_DATOS',
    synonyms: ['sqlserver', 'mssql', 'microsoft sql server'],
  },
  { name: 'Firebase', type: 'CONOCIMIENTO', category: 'BASE_DATOS' },
  {
    name: 'Linux',
    type: 'CONOCIMIENTO',
    category: 'NUBE_DEVOPS',
    synonyms: ['ubuntu', 'debian'],
  },
  {
    name: 'Kubernetes',
    type: 'CONOCIMIENTO',
    category: 'NUBE_DEVOPS',
    synonyms: ['k8s'],
  },
  {
    name: 'CI/CD',
    type: 'CONOCIMIENTO',
    category: 'NUBE_DEVOPS',
    synonyms: ['cicd', 'integración continua', 'despliegue continuo'],
  },
  {
    name: 'Estadística',
    type: 'CONOCIMIENTO',
    category: 'DATOS_IA',
    synonyms: ['estadistica'],
  },
  {
    name: 'Inteligencia artificial',
    type: 'CONOCIMIENTO',
    category: 'DATOS_IA',
    synonyms: ['ia', 'ai'],
  },
  {
    name: 'TensorFlow',
    type: 'CONOCIMIENTO',
    category: 'DATOS_IA',
    synonyms: ['keras'],
  },
  { name: 'Tableau', type: 'CONOCIMIENTO', category: 'DATOS_IA' },
  {
    name: 'Machine Learning',
    type: 'CONOCIMIENTO',
    category: 'DATOS_IA',
    synonyms: ['aprendizaje automático', 'ml'],
  },
  {
    name: 'GitHub',
    type: 'CONOCIMIENTO',
    category: 'HERRAMIENTA',
    synonyms: ['gitlab'],
  },
  {
    name: 'Raspberry Pi',
    type: 'CONOCIMIENTO',
    category: 'HERRAMIENTA',
    synonyms: ['raspberrypi'],
  },
  {
    name: 'Diseño de interfaces',
    type: 'CONOCIMIENTO',
    category: 'DISENO_UX',
    synonyms: ['ui', 'diseño ui'],
  },
  {
    name: 'Investigación de usuarios',
    type: 'CONOCIMIENTO',
    category: 'DISENO_UX',
    synonyms: ['user research', 'ux research'],
  },
  {
    name: 'Metodologías ágiles',
    type: 'CONOCIMIENTO',
    category: 'METODOLOGIA',
    synonyms: ['agile', 'agiles', 'kanban'],
  },
  {
    name: 'Design Thinking',
    type: 'CONOCIMIENTO',
    category: 'METODOLOGIA',
    synonyms: ['pensamiento de diseño'],
  },
  {
    name: 'Metodología de la investigación',
    type: 'CONOCIMIENTO',
    category: 'METODOLOGIA',
    synonyms: ['investigación científica', 'método científico'],
  },
  {
    name: 'Ciberseguridad',
    type: 'CONOCIMIENTO',
    category: 'OTRA',
    synonyms: ['seguridad informática', 'seguridad de la información'],
  },
  {
    name: 'Redes de computadores',
    type: 'CONOCIMIENTO',
    category: 'OTRA',
    synonyms: ['redes', 'networking'],
  },
  {
    name: 'APIs REST',
    type: 'CONOCIMIENTO',
    category: 'OTRA',
    synonyms: ['rest', 'api rest', 'restful', 'web services'],
  },
  {
    name: 'Desarrollo de software',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['programación', 'ingeniería de software'],
  },
  {
    name: 'Desarrollo web',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['frontend', 'backend', 'full stack', 'fullstack'],
  },
  {
    name: 'Desarrollo móvil',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['apps móviles', 'aplicaciones móviles', 'android', 'ios'],
  },
  {
    name: 'Análisis de requisitos',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['levantamiento de requisitos', 'ingeniería de requisitos'],
  },
  {
    name: 'Pruebas de software',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['testing', 'qa', 'aseguramiento de calidad'],
  },
  {
    name: 'Arquitectura de software',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['microservicios', 'arquitectura de sistemas'],
  },
  {
    name: 'Diseño de bases de datos',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['modelado de datos', 'modelo entidad relación'],
  },
  {
    name: 'Documentación técnica',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['documentación', 'manuales técnicos'],
  },
  {
    name: 'Redacción académica',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: [
      'escritura académica',
      'artículos científicos',
      'redacción científica',
    ],
  },
  {
    name: 'Capacitación y docencia',
    type: 'COMPETENCIA',
    category: 'OTRA',
    synonyms: ['docencia', 'enseñanza', 'capacitación', 'tutoría'],
  },
  { name: 'Pensamiento crítico', type: 'HABILIDAD_BLANDA', category: 'OTRA' },
  {
    name: 'Empatía',
    type: 'HABILIDAD_BLANDA',
    category: 'TRABAJO_EQUIPO',
    synonyms: ['empatia'],
  },
  {
    name: 'Iniciativa',
    type: 'HABILIDAD_BLANDA',
    category: 'LIDERAZGO',
    synonyms: ['proactividad'],
  },
  {
    name: 'Responsabilidad',
    type: 'HABILIDAD_BLANDA',
    category: 'OTRA',
    synonyms: ['compromiso'],
  },
  { name: 'Negociación', type: 'HABILIDAD_BLANDA', category: 'COMUNICACION' },
  {
    name: 'Manejo de conflictos',
    type: 'HABILIDAD_BLANDA',
    category: 'TRABAJO_EQUIPO',
    synonyms: ['resolución de conflictos'],
  },
  {
    name: 'Hablar en público',
    type: 'HABILIDAD_BLANDA',
    category: 'COMUNICACION',
    synonyms: ['oratoria', 'presentaciones orales'],
  },
  {
    name: 'Aprendizaje autónomo',
    type: 'HABILIDAD_BLANDA',
    category: 'OTRA',
    synonyms: ['autoaprendizaje', 'aprendizaje continuo'],
  },
  {
    name: 'Orientación al detalle',
    type: 'HABILIDAD_BLANDA',
    category: 'GESTION',
    synonyms: ['atención al detalle'],
  },
  {
    name: 'Escucha activa',
    type: 'HABILIDAD_BLANDA',
    category: 'COMUNICACION',
  },
];

// v2.2 (E6): el catálogo base más las habilidades de otras carreras de la UFPS.
const SKILLS: SeedSkill[] = [...BASE_SKILLS, ...UFPS_CAREER_SKILLS];

interface SeedProjectType {
  code: string;
  name: string;
  templateFields: TemplateField[];
}

const PROJECT_TYPES: SeedProjectType[] = [
  {
    code: 'INVESTIGACION',
    name: 'Investigación / Semillero',
    templateFields: [
      {
        key: 'grupoInvestigacion',
        label: 'Grupo de investigación',
        kind: 'text',
        required: true,
      },
      {
        key: 'lineaInvestigacion',
        label: 'Línea de investigación',
        kind: 'text',
        required: false,
      },
    ],
  },
  {
    code: 'CURSO',
    name: 'Curso',
    templateFields: [
      { key: 'asignatura', label: 'Asignatura', kind: 'text', required: true },
      {
        key: 'docente',
        label: 'Docente responsable',
        kind: 'text',
        required: true,
      },
    ],
  },
  {
    code: 'INTERDISCIPLINARIO',
    name: 'Interdisciplinario',
    templateFields: [
      {
        key: 'programasInvolucrados',
        label: 'Programas involucrados',
        kind: 'text',
        required: true,
      },
    ],
  },
  {
    code: 'EXTENSION',
    name: 'Extensión',
    templateFields: [
      {
        key: 'entidadAliada',
        label: 'Entidad aliada',
        kind: 'text',
        required: true,
      },
    ],
  },
];

// v2.1 (A6): campos que la cliente pidió como ejemplo; se agregan a cada tipo si no los tiene.
const V21_TEMPLATE_FIELDS: TemplateField[] = [
  {
    key: 'palabrasClave',
    label: 'Palabras clave',
    kind: 'tags',
    required: true,
    minItems: 3,
    maxItems: 5,
  },
  {
    key: 'costoEstimado',
    label: 'Costo estimado del proyecto',
    kind: 'currency',
    required: false,
  },
];

const PROJECT_CATEGORIES = [
  'Desarrollo de software',
  'Investigación aplicada',
  'Innovación social',
  'Automatización y control',
  'Analítica de datos',
];

// ---------------------------------------------------------------------------
// Personas
// ---------------------------------------------------------------------------

const LEADERS = [
  { fullName: 'Laura Méndez', email: 'laura.mendez@conectau.test' },
  { fullName: 'Mario Quintero', email: 'mario.quintero@conectau.test' },
];

// ---------------------------------------------------------------------------
// Identificación de las personas del seed (v2.1, A1–A4). DATOS FICTICIOS DE PRUEBA:
// documentos 99000000xx y teléfonos 30000000xx inventados, no pertenecen a nadie.
// ---------------------------------------------------------------------------

type SeedIdentity = Omit<PersonIdentification, 'alternateEmail'> & {
  alternateEmail?: string | null;
};

const fakeIdentity = (
  index: number,
  overrides: Partial<SeedIdentity> = {},
): SeedIdentity => ({
  documentType: 'CC',
  documentNumber: `99000000${String(index).padStart(2, '0')}`,
  phone: `30000000${String(index).padStart(2, '0')}`,
  nationality: 'Colombiana',
  institutionalCode: `11500${String(index).padStart(2, '0')}`,
  ...overrides,
});

const SEED_IDENTITIES: Record<string, SeedIdentity> = {
  'admin@conectau.test': fakeIdentity(1, { institutionalCode: null }),
  'laura.mendez@conectau.test': fakeIdentity(2),
  'mario.quintero@conectau.test': fakeIdentity(3),
  'carlos.contreras@conectau.test': fakeIdentity(4, {
    alternateEmail: 'carlos.contreras.alterno@conectau.test',
  }),
  'maria.rangel@conectau.test': fakeIdentity(5),
  'diego.luna@conectau.test': fakeIdentity(6),
  'sara.ayala@conectau.test': fakeIdentity(7),
  'andres.pardo@conectau.test': fakeIdentity(8),
  'valentina.ortiz@conectau.test': fakeIdentity(9),
  // Extranjeros: muestran CE y PPT con otra nacionalidad.
  'julian.caceres@conectau.test': fakeIdentity(10, {
    documentType: 'PPT',
    nationality: 'Venezolana',
  }),
  'camila.rojas@conectau.test': fakeIdentity(11, {
    documentType: 'CE',
    documentNumber: '990011',
    nationality: 'Ecuatoriana',
  }),
};

/** Cuentas del seed que no tenían persona: se crea una sin consentimiento (no se recomiendan). */
const ACCOUNT_PERSONS = [
  {
    email: 'mario.quintero@conectau.test',
    firstName: 'Mario',
    lastName: 'Quintero',
  },
];

interface SeedCollaboratorSkill {
  skillName: string;
  level: Level;
  experienceMonths: number;
  lastUsedYear?: number;
}

interface SeedExperience {
  type: ExperienceType;
  role: string;
  organization: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  weeklyHours: number;
  level: Level;
  description?: string;
  technologies?: string[];
}

interface SeedCollaborator {
  email: string;
  firstName: string;
  lastName: string;
  personType: PersonType;
  programCode: string;
  semester?: number;
  researchGroup?: string;
  summary?: string;
  availabilityStatus: AvailabilityStatus;
  weeklyHours: number;
  skills: SeedCollaboratorSkill[];
  experiences: SeedExperience[];
}

const COLLABORATORS: SeedCollaborator[] = [
  {
    email: 'carlos.contreras@conectau.test',
    firstName: 'Carlos',
    lastName: 'Contreras',
    personType: 'ESTUDIANTE',
    programCode: 'ISI',
    semester: 7,
    researchGroup: 'Semillero de Software',
    availabilityStatus: 'DISPONIBLE',
    weeklyHours: 12,
    skills: [
      {
        skillName: 'React',
        level: 'AVANZADO',
        experienceMonths: 24,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Next.js',
        level: 'AVANZADO',
        experienceMonths: 18,
        lastUsedYear: 2026,
      },
      {
        skillName: 'TypeScript',
        level: 'INTERMEDIO',
        experienceMonths: 12,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Figma',
        level: 'BASICO',
        experienceMonths: 6,
        lastUsedYear: 2025,
      },
      {
        skillName: 'Trabajo en equipo',
        level: 'AVANZADO',
        experienceMonths: 24,
      },
    ],
    experiences: [
      {
        type: 'SEMILLERO_INVESTIGACION',
        role: 'Desarrollador Frontend',
        organization: 'Semillero de Software',
        startDate: '2024-01-15',
        current: true,
        weeklyHours: 10,
        level: 'AVANZADO',
        description: 'Módulos de gestión y dashboards con React y Next.js.',
        technologies: ['React', 'Next.js'],
      },
    ],
  },
  {
    email: 'maria.rangel@conectau.test',
    firstName: 'María',
    lastName: 'Rangel',
    personType: 'ESTUDIANTE',
    programCode: 'ISI',
    semester: 8,
    researchGroup: 'Semillero de Datos',
    availabilityStatus: 'DISPONIBLE',
    weeklyHours: 10,
    skills: [
      {
        skillName: 'NestJS',
        level: 'AVANZADO',
        experienceMonths: 18,
        lastUsedYear: 2026,
      },
      {
        skillName: 'PostgreSQL',
        level: 'AVANZADO',
        experienceMonths: 18,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Node.js',
        level: 'INTERMEDIO',
        experienceMonths: 14,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Docker',
        level: 'BASICO',
        experienceMonths: 6,
        lastUsedYear: 2025,
      },
      {
        skillName: 'Resolución de problemas',
        level: 'AVANZADO',
        experienceMonths: 18,
      },
    ],
    experiences: [
      {
        type: 'PROYECTO_ACADEMICO',
        role: 'Desarrolladora Backend',
        organization: 'Universidad Francisco de Paula Santander',
        startDate: '2023-02-01',
        endDate: '2023-11-30',
        current: false,
        weeklyHours: 8,
        level: 'INTERMEDIO',
        description: 'Backend con autenticación por roles y PostgreSQL.',
        technologies: ['NestJS', 'PostgreSQL'],
      },
      {
        type: 'SEMILLERO_INVESTIGACION',
        role: 'Auxiliar de base de datos',
        organization: 'Semillero de Datos',
        startDate: '2024-02-01',
        current: true,
        weeklyHours: 8,
        level: 'AVANZADO',
        description: 'Modelado relacional y consultas de optimización.',
        technologies: ['PostgreSQL'],
      },
    ],
  },
  {
    email: 'diego.luna@conectau.test',
    firstName: 'Diego',
    lastName: 'Luna',
    personType: 'ESTUDIANTE',
    programCode: 'DGR',
    semester: 6,
    researchGroup: 'Semillero de Innovación',
    availabilityStatus: 'PARCIAL',
    weeklyHours: 5,
    skills: [
      {
        skillName: 'Figma',
        level: 'AVANZADO',
        experienceMonths: 20,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Usabilidad',
        level: 'INTERMEDIO',
        experienceMonths: 12,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Prototipado',
        level: 'AVANZADO',
        experienceMonths: 18,
        lastUsedYear: 2026,
      },
      { skillName: 'Comunicación', level: 'INTERMEDIO', experienceMonths: 12 },
    ],
    experiences: [
      {
        type: 'SEMILLERO_INVESTIGACION',
        role: 'Diseñador UI/UX',
        organization: 'Semillero de Innovación',
        startDate: '2024-03-01',
        current: true,
        weeklyHours: 5,
        level: 'AVANZADO',
        description: 'Prototipos de alta fidelidad y pruebas de usabilidad.',
        technologies: ['Figma', 'Prototipado'],
      },
    ],
  },
  {
    email: 'sara.ayala@conectau.test',
    firstName: 'Sara',
    lastName: 'Ayala',
    personType: 'ESTUDIANTE',
    programCode: 'EST',
    semester: 9,
    researchGroup: 'Semillero de Datos',
    availabilityStatus: 'DISPONIBLE',
    weeklyHours: 10,
    skills: [
      {
        skillName: 'Análisis de datos',
        level: 'AVANZADO',
        experienceMonths: 20,
        lastUsedYear: 2026,
      },
      {
        skillName: 'SQL',
        level: 'INTERMEDIO',
        experienceMonths: 14,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Power BI',
        level: 'INTERMEDIO',
        experienceMonths: 10,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Pensamiento analítico',
        level: 'AVANZADO',
        experienceMonths: 20,
      },
    ],
    experiences: [
      {
        type: 'SEMILLERO_INVESTIGACION',
        role: 'Analista de datos junior',
        organization: 'Semillero de Datos',
        startDate: '2023-08-01',
        current: true,
        weeklyHours: 10,
        level: 'AVANZADO',
        description: 'Tableros de indicadores académicos.',
        technologies: ['SQL', 'Power BI'],
      },
    ],
  },
  {
    email: 'andres.pardo@conectau.test',
    firstName: 'Andrés',
    lastName: 'Pardo',
    personType: 'ESTUDIANTE',
    programCode: 'IEL',
    semester: 7,
    researchGroup: 'Semillero de Investigación',
    availabilityStatus: 'DISPONIBLE',
    weeklyHours: 8,
    skills: [
      {
        skillName: 'IoT',
        level: 'AVANZADO',
        experienceMonths: 16,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Arduino',
        level: 'AVANZADO',
        experienceMonths: 16,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Python',
        level: 'INTERMEDIO',
        experienceMonths: 12,
        lastUsedYear: 2026,
      },
      { skillName: 'Liderazgo', level: 'INTERMEDIO', experienceMonths: 12 },
    ],
    experiences: [
      {
        type: 'PROYECTO_ACADEMICO',
        role: 'Investigador auxiliar',
        organization: 'Semillero de Investigación',
        startDate: '2024-01-01',
        endDate: '2024-11-30',
        current: false,
        weeklyHours: 8,
        level: 'AVANZADO',
        description:
          'Prototipo IoT de temperatura y humedad para monitoreo de alimentos.',
        technologies: ['IoT', 'Arduino'],
      },
    ],
  },
  {
    email: 'valentina.ortiz@conectau.test',
    firstName: 'Valentina',
    lastName: 'Ortiz',
    personType: 'ESTUDIANTE',
    programCode: 'ISI',
    semester: 5,
    researchGroup: 'Semillero de Software',
    availabilityStatus: 'NO_DISPONIBLE',
    weeklyHours: 0,
    skills: [
      {
        skillName: 'Java',
        level: 'INTERMEDIO',
        experienceMonths: 10,
        lastUsedYear: 2025,
      },
      {
        skillName: 'Spring Boot',
        level: 'BASICO',
        experienceMonths: 4,
        lastUsedYear: 2025,
      },
      {
        skillName: 'Gestión del tiempo',
        level: 'INTERMEDIO',
        experienceMonths: 10,
      },
    ],
    experiences: [],
  },
  {
    email: 'julian.caceres@conectau.test',
    firstName: 'Julián',
    lastName: 'Cáceres',
    personType: 'ESTUDIANTE',
    programCode: 'IIN',
    semester: 8,
    researchGroup: 'Semillero de Investigación',
    availabilityStatus: 'PARCIAL',
    weeklyHours: 5,
    skills: [
      {
        skillName: 'Gestión de proyectos',
        level: 'INTERMEDIO',
        experienceMonths: 12,
      },
      {
        skillName: 'Excel avanzado',
        level: 'AVANZADO',
        experienceMonths: 18,
        lastUsedYear: 2026,
      },
      {
        skillName: 'Lean Manufacturing',
        level: 'INTERMEDIO',
        experienceMonths: 10,
        lastUsedYear: 2025,
      },
    ],
    experiences: [
      {
        type: 'PRACTICA',
        role: 'Practicante de logística',
        organization: 'Empresa local',
        startDate: '2024-06-01',
        endDate: '2024-12-15',
        current: false,
        weeklyHours: 20,
        level: 'INTERMEDIO',
        description: 'Optimización de inventario y rutas.',
        technologies: ['Excel avanzado'],
      },
    ],
  },
  {
    email: 'camila.rojas@conectau.test',
    firstName: 'Camila',
    lastName: 'Rojas',
    personType: 'ESTUDIANTE',
    programCode: 'ISI',
    availabilityStatus: 'DISPONIBLE',
    weeklyHours: 0,
    skills: [],
    experiences: [],
  },
];

interface SeedDeliverable {
  name: string;
  scope: string;
}

interface SeedProject {
  leaderEmail: string;
  title: string;
  summary: string;
  objectives: string;
  typeCode: string;
  categoryName: string;
  /** v2.3 (F2): áreas de conocimiento asociadas (nombres del catálogo OCDE). */
  knowledgeAreas: string[];
  typeData: Record<string, unknown>;
  knownSkills: string[];
  deliverables: SeedDeliverable[];
  status: 'BORRADOR' | 'EN_ANALISIS' | 'ANALIZADO';
}

const PROJECTS: SeedProject[] = [
  {
    leaderEmail: 'laura.mendez@conectau.test',
    title: 'SISGELAB — Sistema de gestión de laboratorios',
    summary:
      'Plataforma web para reservar laboratorios y controlar préstamos e inventario con trazabilidad.',
    objectives:
      'Digitalizar reservas, registrar préstamos de equipos y generar reportes de uso para la coordinación.',
    typeCode: 'INVESTIGACION',
    categoryName: 'Desarrollo de software',
    knowledgeAreas: [
      'Ingeniería eléctrica, electrónica e informática',
      'Ciencias de la computación y de la información',
    ],
    typeData: { grupoInvestigacion: 'Grupo de Investigación GIS' },
    knownSkills: ['React', 'NestJS', 'PostgreSQL'],
    deliverables: [
      { name: 'Módulo de reservas', scope: 'Reserva de laboratorios en línea' },
      {
        name: 'Módulo de inventario',
        scope: 'Registro y trazabilidad de préstamos',
      },
    ],
    status: 'BORRADOR',
  },
  {
    leaderEmail: 'laura.mendez@conectau.test',
    title: 'Reducción de desperdicio de alimentos (IoT)',
    summary:
      'Monitoreo de temperatura y humedad en cafeterías para reducir el desperdicio de alimentos.',
    objectives:
      'Instalar sensores, analizar datos de conservación y proponer alertas tempranas.',
    typeCode: 'INVESTIGACION',
    categoryName: 'Automatización y control',
    knowledgeAreas: ['Ingeniería eléctrica, electrónica e informática'],
    typeData: { grupoInvestigacion: 'Semillero de Investigación' },
    knownSkills: ['IoT', 'Arduino', 'Python'],
    deliverables: [
      {
        name: 'Prototipo de sensores',
        scope: 'Sensores de temperatura y humedad',
      },
    ],
    status: 'EN_ANALISIS',
  },
  {
    leaderEmail: 'laura.mendez@conectau.test',
    title: 'Gestión de visitas empresariales',
    summary:
      'Aplicación para programar y documentar visitas empresariales del programa.',
    objectives:
      'Centralizar solicitudes, agendar visitas y registrar evidencias y asistentes.',
    typeCode: 'EXTENSION',
    categoryName: 'Innovación social',
    knowledgeAreas: ['Ingeniería y tecnología', 'Economía y negocios'],
    typeData: { entidadAliada: 'Cámara de Comercio' },
    knownSkills: ['Next.js'],
    deliverables: [
      { name: 'Módulo de agenda', scope: 'Programación de visitas' },
    ],
    status: 'ANALIZADO',
  },
  {
    leaderEmail: 'mario.quintero@conectau.test',
    title: 'Tablero de indicadores académicos',
    summary:
      'Dashboard con indicadores de deserción y desempeño por programa académico.',
    objectives:
      'Consolidar datos institucionales y visualizarlos para apoyar la toma de decisiones.',
    typeCode: 'CURSO',
    categoryName: 'Analítica de datos',
    knowledgeAreas: [
      'Ingeniería eléctrica, electrónica e informática',
      'Ciencias de la computación y de la información',
    ],
    typeData: {
      asignatura: 'Seminario Integrador III',
      docente: 'Mario Quintero',
    },
    knownSkills: ['SQL', 'Power BI', 'Análisis de datos'],
    deliverables: [{ name: 'Dashboard', scope: 'Indicadores de deserción' }],
    status: 'BORRADOR',
  },
  {
    leaderEmail: 'mario.quintero@conectau.test',
    title: 'Optimización de rutas de transporte universitario',
    summary:
      'Modelo de optimización de rutas para el transporte de estudiantes al campus.',
    objectives:
      'Reducir tiempos de desplazamiento y costos con un modelo de rutas basado en datos.',
    typeCode: 'INTERDISCIPLINARIO',
    categoryName: 'Automatización y control',
    knowledgeAreas: ['Ingeniería y tecnología', 'Economía y negocios'],
    typeData: { programasInvolucrados: 'Ing. Industrial, Ing. de Sistemas' },
    knownSkills: ['Python', 'Lean Manufacturing'],
    deliverables: [
      { name: 'Modelo de rutas', scope: 'Optimización de tiempos' },
    ],
    status: 'BORRADOR',
  },
];

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

async function seed() {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.SEED_FORCE !== 'true'
  ) {
    throw new Error(
      'Seed bloqueado en producción. Define SEED_FORCE=true si es intencional.',
    );
  }

  await AppDataSource.initialize();
  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const users = AppDataSource.getRepository(UserOrmEntity);
  const skills = AppDataSource.getRepository(SkillOrmEntity);
  const collaborators = AppDataSource.getRepository(CollaboratorOrmEntity);
  const collaboratorSkills = AppDataSource.getRepository(
    CollaboratorSkillOrmEntity,
  );
  const experiences = AppDataSource.getRepository(ExperienceOrmEntity);
  const projectTypes = AppDataSource.getRepository(ProjectTypeOrmEntity);
  const projectCategories = AppDataSource.getRepository(
    ProjectCategoryOrmEntity,
  );
  const projects = AppDataSource.getRepository(ProjectOrmEntity);

  const counters = {
    templateFields: 0,
    identities: 0,
    programs: 0,
    skills: 0,
    projectTypes: 0,
    projectCategories: 0,
    users: 0,
    collaborators: 0,
    projects: 0,
  };

  const seedSkillsFor = async (
    collaboratorId: string,
    list: SeedCollaboratorSkill[],
  ) => {
    for (const item of list) {
      const skillId = skillIdByName.get(item.skillName);
      if (!skillId) continue;
      await collaboratorSkills.save(
        collaboratorSkills.create({
          collaboratorId,
          skillId,
          level: item.level,
          experienceMonths: item.experienceMonths,
          lastUsedYear: item.lastUsedYear ?? null,
        }),
      );
    }
  };

  // Estructura académica (v2.3, F1): facultades, departamentos, programas y semilleros o
  // grupos; y áreas de conocimiento OCDE (F2).
  const academic = await seedAcademicStructure(AppDataSource, PROGRAMS);
  const { programIdByCode } = academic;
  counters.programs += academic.counters.programs;

  // Catálogo de habilidades
  const skillIdByName = new Map<string, string>();
  for (const skill of SKILLS) {
    const normalizedName = normalizeSkillName(skill.name);
    let entity = await skills.findOne({ where: { normalizedName } });
    const synonyms = (skill.synonyms ?? []).map(normalizeSkillName);
    if (!entity) {
      entity = await skills.save(
        skills.create({
          name: skill.name,
          normalizedName,
          type: skill.type,
          category: skill.category,
          synonyms: [...new Set(synonyms)],
          status: 'ACTIVA',
        }),
      );
      counters.skills++;
    } else if (entity.status === 'PENDIENTE') {
      // Una propuesta de un usuario que el catálogo oficial ya incluye: se adopta como ACTIVA.
      entity.status = 'ACTIVA';
      entity.type = skill.type;
      entity.category = skill.category;
      entity.synonyms = [...new Set([...entity.synonyms, ...synonyms])];
      entity = await skills.save(entity);
      counters.skills++;
    }
    skillIdByName.set(skill.name, entity.id);
  }

  // Tipos y categorías de proyecto
  const projectTypeIdByCode = new Map<string, string>();
  for (const type of PROJECT_TYPES) {
    let entity = await projectTypes.findOne({ where: { code: type.code } });
    if (!entity) {
      entity = await projectTypes.save(
        projectTypes.create({
          code: type.code,
          name: type.name,
          templateFields: [...type.templateFields, ...V21_TEMPLATE_FIELDS],
        }),
      );
      counters.projectTypes++;
    } else {
      // Tipos ya creados (o editados por el ADMIN): solo se agregan los campos v2.1 que falten.
      const keys = new Set(entity.templateFields.map((field) => field.key));
      const missing = V21_TEMPLATE_FIELDS.filter(
        (field) => !keys.has(field.key),
      );
      if (missing.length > 0) {
        entity.templateFields = [...entity.templateFields, ...missing];
        entity = await projectTypes.save(entity);
        counters.templateFields += missing.length;
      }
    }
    projectTypeIdByCode.set(type.code, entity.id);
  }

  const projectCategoryIdByName = new Map<string, string>();
  for (const name of PROJECT_CATEGORIES) {
    let entity = await projectCategories.findOne({ where: { name } });
    if (!entity) {
      entity = await projectCategories.save(projectCategories.create({ name }));
      counters.projectCategories++;
    }
    projectCategoryIdByName.set(name, entity.id);
  }

  // Administrador (desde variables de entorno)
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@conectau.test')
    .trim()
    .toLowerCase();
  // Fuera de desarrollo el admin no puede heredar la contraseña pública de los datos de prueba.
  if (!process.env.ADMIN_PASSWORD && process.env.NODE_ENV === 'production') {
    throw new Error('Define ADMIN_PASSWORD para crear el administrador.');
  }
  const adminPasswordHash = process.env.ADMIN_PASSWORD
    ? await bcrypt.hash(process.env.ADMIN_PASSWORD, 10)
    : passwordHash;
  const existingAdmin = await users.findOne({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await users.save(
      users.create({
        fullName: 'Administrador',
        email: adminEmail,
        role: 'ADMIN',
        passwordHash: adminPasswordHash,
      }),
    );
    counters.users++;
  }

  const ensureUser = async (
    fullName: string,
    email: string,
    role: 'LIDER' | 'COLABORADOR',
  ) => {
    const existing = await users.findOne({ where: { email } });
    if (existing) return { user: existing, created: false };
    const user = await users.save(
      users.create({ fullName, email, role, passwordHash }),
    );
    return { user, created: true };
  };

  // Líderes
  const leaderIdByEmail = new Map<string, string>();
  for (const leader of LEADERS) {
    const { user, created } = await ensureUser(
      leader.fullName,
      leader.email,
      'LIDER',
    );
    leaderIdByEmail.set(leader.email, user.id);
    if (created) counters.users++;
  }

  // Un líder también puede tener perfil técnico (RF3)
  const lauraId = leaderIdByEmail.get('laura.mendez@conectau.test');
  if (lauraId) {
    const existingProfile = await collaborators.findOne({
      where: { userId: lauraId },
    });
    if (!existingProfile) {
      const laura = await collaborators.save(
        collaborators.create({
          email: 'laura.mendez@conectau.test',
          userId: lauraId,
          firstName: 'Laura',
          lastName: 'Méndez',
          personType: 'DOCENTE',
          programId: programIdByCode.get('ISI'),
          researchGroup: 'Grupo de Investigación GIS',
          researchGroupId: academic.researchGroupId(
            'ISI',
            'Grupo de Investigación GIS',
          ),
          summary: 'Docente investigadora, líder de proyectos de software.',
          availabilityStatus: 'DISPONIBLE',
          weeklyHours: 5,
          dataConsent: true,
          dataConsentAt: new Date(),
          // v2.2 (E2): las cuentas del seed se registraron declarando la veracidad.
          truthfulnessDeclared: true,
          truthfulnessDeclaredAt: new Date(),
          source: 'REGISTRO',
        }),
      );
      counters.collaborators++;
      await seedSkillsFor(laura.id, [
        {
          skillName: 'Gestión de proyectos',
          level: 'AVANZADO',
          experienceMonths: 48,
        },
        { skillName: 'Liderazgo', level: 'AVANZADO', experienceMonths: 48 },
      ]);
    }
  }

  // Colaboradores
  for (const data of COLLABORATORS) {
    const { user, created } = await ensureUser(
      `${data.firstName} ${data.lastName}`,
      data.email,
      'COLABORADOR',
    );
    if (!created) continue;
    counters.users++;

    const collaborator = await collaborators.save(
      collaborators.create({
        email: data.email,
        userId: user.id,
        firstName: data.firstName,
        lastName: data.lastName,
        personType: data.personType,
        programId: programIdByCode.get(data.programCode),
        semester: data.semester ?? null,
        researchGroup: data.researchGroup ?? null,
        researchGroupId: academic.researchGroupId(
          data.programCode,
          data.researchGroup,
        ),
        summary: data.summary ?? null,
        availabilityStatus: data.availabilityStatus,
        weeklyHours: data.weeklyHours,
        dataConsent: true,
        dataConsentAt: new Date(),
        truthfulnessDeclared: true,
        truthfulnessDeclaredAt: new Date(),
        source: 'REGISTRO',
      }),
    );
    counters.collaborators++;

    await seedSkillsFor(collaborator.id, data.skills);

    for (const experience of data.experiences) {
      const technologyIds = (experience.technologies ?? [])
        .map((name) => skillIdByName.get(name))
        .filter((id): id is string => Boolean(id));
      const technologies = technologyIds.length
        ? await skills.find({ where: { id: In(technologyIds) } })
        : [];

      await experiences.save(
        experiences.create({
          collaboratorId: collaborator.id,
          type: experience.type,
          role: experience.role,
          organization: experience.organization,
          startDate: experience.startDate,
          endDate: experience.endDate ?? null,
          current: experience.current,
          weeklyHours: experience.weeklyHours,
          level: experience.level,
          description: experience.description ?? null,
          technologies,
        }),
      );
    }
  }

  // v2.1: toda cuenta del seed queda vinculada a una persona (Mario y el administrador no tenían).
  const adminUser = await users.findOne({ where: { email: adminEmail } });
  const accountPersons = [
    ...ACCOUNT_PERSONS,
    ...(adminUser
      ? [
          {
            email: adminEmail,
            firstName: 'Administrador',
            lastName: 'Conecta U',
          },
        ]
      : []),
  ];
  for (const person of accountPersons) {
    const user = await users.findOne({ where: { email: person.email } });
    if (!user) continue;
    const linked = await collaborators.findOne({ where: { userId: user.id } });
    const byEmail = await collaborators.findOne({
      where: { email: person.email },
    });
    if (linked || byEmail) continue;
    await collaborators.save(
      collaborators.create({
        email: person.email,
        userId: user.id,
        firstName: person.firstName,
        lastName: person.lastName,
        personType: 'DOCENTE',
        programId: programIdByCode.get('ISI'),
        dataConsent: false,
        source: 'REGISTRO',
      }),
    );
    counters.collaborators++;
  }

  // v2.1: identificación ficticia de las personas del seed; solo a quien aún no la tiene.
  for (const [email, identity] of Object.entries(SEED_IDENTITIES)) {
    const result = await collaborators.update(
      { email, documentNumber: IsNull() },
      { alternateEmail: null, ...identity },
    );
    counters.identities += result.affected ?? 0;
  }

  // Proyectos
  for (const project of PROJECTS) {
    const leaderId = leaderIdByEmail.get(project.leaderEmail);
    if (!leaderId) continue;

    const exists = await projects.findOne({
      where: { leaderId, title: project.title },
    });
    if (exists) continue;

    const knownSkillIds = project.knownSkills
      .map((name) => skillIdByName.get(name))
      .filter((id): id is string => Boolean(id));
    const knownSkills = knownSkillIds.length
      ? await skills.find({ where: { id: In(knownSkillIds) } })
      : [];

    await projects.save(
      projects.create({
        leaderId,
        title: project.title,
        summary: project.summary,
        objectives: project.objectives,
        typeId: projectTypeIdByCode.get(project.typeCode),
        categoryId: projectCategoryIdByName.get(project.categoryName),
        knowledgeAreas: project.knowledgeAreas
          .map((name) => academic.knowledgeAreaIdByName.get(name))
          .filter((id): id is string => Boolean(id))
          .map((id) => ({ id })),
        typeData: project.typeData,
        knownSkills,
        deliverables: project.deliverables,
        status: project.status,
      }),
    );
    counters.projects++;
  }

  console.log(
    `Seed completado: ${counters.programs} programas, ${academic.counters.researchGroups} semilleros o grupos, ` +
      `${academic.counters.knowledgeAreas} áreas de conocimiento, ${counters.skills} habilidades, ` +
      `${counters.projectTypes} tipos y ${counters.projectCategories} categorías de proyecto, ` +
      `${counters.users} usuarios, ${counters.collaborators} perfiles de colaborador y ` +
      `${counters.projects} proyectos nuevos; ${counters.templateFields} campos de plantilla v2.1 y ` +
      `${counters.identities} identificaciones completadas. Contraseña de los usuarios de prueba: ${PASSWORD}` +
      (process.env.ADMIN_PASSWORD
        ? ' (el administrador usa ADMIN_PASSWORD).'
        : ' (también la del administrador: define ADMIN_PASSWORD para cambiarla).'),
  );
  await AppDataSource.destroy();
}

seed().catch(async (error) => {
  console.error(error);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  process.exit(1);
});
