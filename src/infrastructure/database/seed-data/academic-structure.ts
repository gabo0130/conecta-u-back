import type { ResearchGroupType } from '../../../domain/entities/research-group.entity';

/**
 * v2.3 (F1): departamentos de la UFPS para los programas del seed. Los programas que no
 * aparecen quedan en «Sin departamento» de su facultad (como los deja la migración); el
 * administrador los mueve desde Configuración.
 */
export const PROGRAM_DEPARTMENTS: Record<string, string> = {
  ISI: 'Departamento de Sistemas e Informática',
  IEL: 'Departamento de Electricidad y Electrónica',
  IEM: 'Departamento de Electricidad y Electrónica',
  IIN: 'Departamento de Procesos Industriales',
  ICI: 'Departamento de Construcciones Civiles, Vías y Transportes',
  IME: 'Departamento de Fluidos y Térmicas',
  IMI: 'Departamento de Geotecnia y Minería',
  EST: 'Departamento de Matemáticas y Estadística',
  LMA: 'Departamento de Matemáticas y Estadística',
  QIN: 'Departamento de Química',
  ENF: 'Departamento de Enfermería',
};

export const NO_DEPARTMENT = 'Sin departamento';

export interface SeedResearchGroup {
  programCode: string;
  name: string;
  type: ResearchGroupType;
}

/** Semilleros y grupos de ejemplo (nombres ficticios), sobre todo de Ingeniería de Sistemas. */
export const RESEARCH_GROUPS: SeedResearchGroup[] = [
  { programCode: 'ISI', name: 'Semillero de Software', type: 'SEMILLERO' },
  { programCode: 'ISI', name: 'Semillero de Datos', type: 'SEMILLERO' },
  {
    programCode: 'ISI',
    name: 'Semillero de Inteligencia Artificial',
    type: 'SEMILLERO',
  },
  {
    programCode: 'ISI',
    name: 'Grupo de Investigación GIS',
    type: 'GRUPO_INVESTIGACION',
  },
  {
    programCode: 'ISI',
    name: 'Grupo de Investigación en Tecnologías de la Información',
    type: 'GRUPO_INVESTIGACION',
  },
  { programCode: 'DGR', name: 'Semillero de Innovación', type: 'SEMILLERO' },
  { programCode: 'EST', name: 'Semillero de Datos', type: 'SEMILLERO' },
  { programCode: 'IEL', name: 'Semillero de Investigación', type: 'SEMILLERO' },
  { programCode: 'IIN', name: 'Semillero de Investigación', type: 'SEMILLERO' },
];

/** Clasificación OCDE (Manual de Frascati): la misma que siembra la migración v2.3. */
export const KNOWLEDGE_AREAS: [string, string[]][] = [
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
