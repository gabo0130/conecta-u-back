import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { consentFields } from '../../domain/entities/data-consent';
import type { SkillEntity } from '../../domain/entities/skill.entity';
import {
  type CollaboratorWorkbook,
  type CollaboratorWorkbookReader,
  InvalidWorkbookError,
  type WorkbookRow,
} from '../../domain/repositories/collaborator-workbook.interface';
import type { CollaboratorRepository } from '../../domain/repositories/collaborator.repository.interface';
import type { ImportRunRepository } from '../../domain/repositories/import-run.repository.interface';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import type {
  TransactionalRepositories,
  UnitOfWork,
} from '../../domain/repositories/unit-of-work.interface';
import {
  SHEET_COLLABORATORS,
  SHEET_EXPERIENCE,
  SHEET_SKILLS,
} from '../../shared/constants/import-collaborators.constants';
import {
  COLLABORATOR_REPOSITORY,
  COLLABORATOR_WORKBOOK_READER,
  IMPORT_RUN_REPOSITORY,
  PROGRAM_REPOSITORY,
  ACADEMIC_STRUCTURE_REPOSITORY,
  UNIT_OF_WORK,
} from '../../shared/interfaces/tokens';
import { AppLoggerService } from '../../shared/logging/logger.service';
import { emailOf } from '../import/cell-parsers';
import {
  type ParseResult,
  type ParsedCollaborator,
  type ParsedExperience,
  type ParsedSkill,
  parseCollaboratorRow,
  parseExperienceRow,
  parseSkillRow,
} from '../import/collaborator-row.parsers';
import {
  ImportReport,
  type RejectedRow,
  documentKey,
  emailKey,
  groupByPerson,
} from '../import/import-report';
import {
  type SkillProposal,
  resolveOrProposeSkill,
} from '../support/skill-resolver';

interface ValidRow<T> {
  row: number;
  value: T;
}

/** Colaborador validado, listo para guardarse con sus habilidades y experiencia. */
interface CollaboratorImport {
  row: number;
  collaborator: ParsedCollaborator;
  programId: string;
  /** v2.3 (F1): semillero o grupo del catálogo que coincide con el texto del Excel. */
  researchGroupId: string | null;
  /** El texto no coincide con ningún semillero o grupo del programa: se guarda sin vínculo. */
  researchGroupWarning: string | null;
  skills: ValidRow<ParsedSkill>[];
  experience: ValidRow<ParsedExperience>[];
  /** Filas hijas inválidas: se informan solo si el colaborador se guarda. */
  childRejections: RejectedRow[];
}

/** Estado compartido mientras se recorren las filas de la hoja Colaboradores. */
interface ImportContext {
  report: ImportReport;
  seenEmails: Set<string>;
  seenDocuments: Set<string>;
  skillRows: Map<string, WorkbookRow[]>;
  experienceRows: Map<string, WorkbookRow[]>;
}

/** Lo que produce guardar un colaborador dentro de su transacción. */
interface SaveContext {
  repositories: TransactionalRepositories;
  collaboratorId: string;
  email: string;
  proposedSkills: string[];
  rejected: RejectedRow[];
}

const SAVE_FAILED =
  'No se pudo guardar el colaborador ni sus habilidades o experiencia';

/**
 * RF19–RF20: importa colaboradores desde la plantilla Excel. Cada colaborador se guarda
 * con sus habilidades y experiencia en una sola transacción (RNF9): o entra completo o se
 * reporta como rechazado, sin cortar el resto de la carga.
 */
@Injectable()
export class ImportCollaboratorsUseCase {
  private readonly logger: ReturnType<AppLoggerService['forContext']>;

  constructor(
    @Inject(COLLABORATOR_WORKBOOK_READER)
    private readonly workbookReader: CollaboratorWorkbookReader,
    @Inject(COLLABORATOR_REPOSITORY)
    private readonly collaboratorRepository: CollaboratorRepository,
    @Inject(PROGRAM_REPOSITORY)
    private readonly programRepository: ProgramRepository,
    @Inject(IMPORT_RUN_REPOSITORY)
    private readonly importRunRepository: ImportRunRepository,
    @Inject(UNIT_OF_WORK) private readonly unitOfWork: UnitOfWork,
    appLogger: AppLoggerService,
    @Inject(ACADEMIC_STRUCTURE_REPOSITORY)
    private readonly academicStructure: AcademicStructureRepository,
  ) {
    this.logger = appLogger.forContext(ImportCollaboratorsUseCase.name);
  }

  /**
   * @param content el .xlsx subido; su tamaño ya lo limitó la capa HTTP.
   * @param fileName nombre original del archivo, para el historial de importaciones.
   * @param importedByUserId admin que ejecuta la carga, para el historial.
   */
  async execute(
    content: Uint8Array,
    fileName: string,
    importedByUserId: string,
  ) {
    const workbook = await this.readWorkbook(content);
    const context: ImportContext = {
      report: new ImportReport(),
      seenEmails: new Set(),
      seenDocuments: new Set(),
      skillRows: groupByPerson(workbook.skills),
      experienceRows: groupByPerson(workbook.experience),
    };

    for (const row of workbook.collaborators) {
      await this.importRow(row, context);
    }

    context.report.rejectUnmatched(SHEET_SKILLS, context.skillRows);
    context.report.rejectUnmatched(SHEET_EXPERIENCE, context.experienceRows);
    const response = context.report.toResponse();

    const run = await this.importRunRepository.create({
      fileName,
      importedByUserId,
      createdCount: response.created,
      rejected: response.rejected,
      warnings: response.warnings,
    });

    return { id: run.id, ...response };
  }

  private async readWorkbook(
    content: Uint8Array,
  ): Promise<CollaboratorWorkbook> {
    try {
      return await this.workbookReader.read(content);
    } catch (error) {
      if (error instanceof InvalidWorkbookError) {
        throw new BadRequestException({ message: error.message });
      }
      throw error;
    }
  }

  private async importRow(
    { row, values }: WorkbookRow,
    context: ImportContext,
  ): Promise<void> {
    const email = emailOf(values.correo);
    const reject = (reason: string) =>
      context.report.reject({ sheet: SHEET_COLLABORATORS, row, email, reason });

    const prepared = await this.prepare(row, values, email, context);
    if (!prepared.ok) {
      reject(prepared.reason);
      return;
    }

    const saved = await this.save(prepared.value);
    if (!saved) {
      reject(SAVE_FAILED);
      return;
    }
    context.report.reject(...prepared.value.childRejections, ...saved.rejected);
    context.report.accept(
      personKeys(prepared.value.collaborator),
      saved.proposedSkills,
    );
    if (prepared.value.researchGroupWarning) {
      context.report.warn(prepared.value.researchGroupWarning);
    }
  }

  /** Valida la fila y sus filas hijas sin escribir nada. */
  private async prepare(
    row: number,
    values: WorkbookRow['values'],
    email: string,
    context: ImportContext,
  ): Promise<ParseResult<CollaboratorImport>> {
    if (email && context.seenEmails.has(email)) {
      return { ok: false, reason: 'Correo duplicado en el archivo' };
    }
    context.seenEmails.add(email);

    const parsed = parseCollaboratorRow(values);
    if (!parsed.ok) return parsed;

    // v2.1 (A1): el documento identifica a la persona; no puede repetirse en el archivo.
    const document = `${parsed.value.documentType}:${parsed.value.documentNumber}`;
    if (context.seenDocuments.has(document)) {
      return { ok: false, reason: 'Documento duplicado en el archivo' };
    }
    context.seenDocuments.add(document);

    const resolved = await this.resolveNewCollaborator(parsed.value);
    if (!resolved.ok) return resolved;

    const childRejections: RejectedRow[] = [];
    return {
      ok: true,
      value: {
        row,
        collaborator: parsed.value,
        ...resolved.value,
        skills: validRows(
          rowsOf(context.skillRows, parsed.value),
          parseSkillRow,
          SHEET_SKILLS,
          childRejections,
        ),
        experience: validRows(
          rowsOf(context.experienceRows, parsed.value),
          parseExperienceRow,
          SHEET_EXPERIENCE,
          childRejections,
        ),
        childRejections,
      },
    };
  }

  /** Resuelve el programa y confirma que el correo es nuevo antes de abrir la transacción. */
  private async resolveNewCollaborator(
    collaborator: ParsedCollaborator,
  ): Promise<
    ParseResult<
      Pick<
        CollaboratorImport,
        'programId' | 'researchGroupId' | 'researchGroupWarning'
      >
    >
  > {
    const program = await this.programRepository.findByCodeOrName(
      collaborator.program,
    );
    if (!program || !program.active) {
      return { ok: false, reason: 'Programa no encontrado' };
    }
    if (await this.collaboratorRepository.findByEmail(collaborator.email)) {
      return { ok: false, reason: 'El correo ya existe en la base de datos' };
    }
    if (
      await this.collaboratorRepository.findByDocument(
        collaborator.documentType,
        collaborator.documentNumber,
      )
    ) {
      return {
        ok: false,
        reason: 'El documento ya existe en la base de datos',
      };
    }
    return {
      ok: true,
      value: {
        programId: program.id,
        ...(await this.matchResearchGroup(program.id, collaborator)),
      },
    };
  }

  /** v2.3 (F1): el semillero o grupo del Excel se busca en el catálogo del programa. */
  private async matchResearchGroup(
    programId: string,
    { researchGroup, email }: ParsedCollaborator,
  ): Promise<
    Pick<CollaboratorImport, 'researchGroupId' | 'researchGroupWarning'>
  > {
    if (!researchGroup) {
      return { researchGroupId: null, researchGroupWarning: null };
    }
    const group = await this.academicStructure.findResearchGroupByName(
      programId,
      researchGroup,
    );
    if (group?.active) {
      return { researchGroupId: group.id, researchGroupWarning: null };
    }
    return {
      researchGroupId: null,
      researchGroupWarning: `${email}: el semillero o grupo "${researchGroup}" no está en el catálogo de su programa; se guardó sin vínculo`,
    };
  }

  private async save(data: CollaboratorImport): Promise<SaveContext | null> {
    try {
      return await this.unitOfWork.run(async (repositories) => {
        const context: SaveContext = {
          repositories,
          collaboratorId: await this.createCollaborator(repositories, data),
          email: data.collaborator.email,
          proposedSkills: [],
          rejected: [],
        };
        await this.saveSkills(context, data.skills);
        await this.saveExperience(context, data.experience);
        return context;
      });
    } catch (error) {
      this.logger.error('No se pudo importar un colaborador', error, {
        method: 'save',
        row: data.row,
      });
      return null;
    }
  }

  private async createCollaborator(
    repositories: TransactionalRepositories,
    { collaborator, programId, researchGroupId }: CollaboratorImport,
  ): Promise<string> {
    const { id } = await repositories.collaborators.create({
      email: collaborator.email,
      firstName: collaborator.firstName,
      lastName: collaborator.lastName,
      personType: collaborator.personType,
      programId,
      semester: collaborator.semester,
      researchGroup: collaborator.researchGroup,
      researchGroupId,
      summary: collaborator.summary,
      profileUrl: collaborator.profileUrl,
      availabilityStatus: collaborator.availabilityStatus,
      weeklyHours: collaborator.weeklyHours,
      documentType: collaborator.documentType,
      documentNumber: collaborator.documentNumber,
      phone: collaborator.phone,
      nationality: collaborator.nationality,
      alternateEmail: collaborator.alternateEmail,
      institutionalCode: collaborator.institutionalCode,
      ...consentFields(true),
      source: 'IMPORTACION',
    });
    return id;
  }

  private async saveSkills(
    context: SaveContext,
    skills: ValidRow<ParsedSkill>[],
  ): Promise<void> {
    const addedSkillIds = new Set<string>();
    for (const { row, value } of skills) {
      const skill = await this.resolveSkill(context, value);
      // "React" y "ReactJS" resuelven a la misma habilidad del catálogo.
      if (addedSkillIds.has(skill.id)) {
        context.rejected.push({
          sheet: SHEET_SKILLS,
          row,
          email: context.email,
          reason: `Habilidad repetida para este colaborador: ${skill.name}`,
        });
        continue;
      }
      addedSkillIds.add(skill.id);
      await context.repositories.collaboratorSkills.create({
        collaboratorId: context.collaboratorId,
        skillId: skill.id,
        level: value.level,
        experienceMonths: value.experienceMonths,
        lastUsedYear: value.lastUsedYear,
      });
    }
  }

  private async saveExperience(
    context: SaveContext,
    experience: ValidRow<ParsedExperience>[],
  ): Promise<void> {
    for (const { value } of experience) {
      const technologyIds = new Set<string>();
      for (const name of value.technologies) {
        const skill = await this.resolveSkill(context, {
          name,
          type: 'CONOCIMIENTO',
        });
        technologyIds.add(skill.id);
      }
      await context.repositories.experiences.create({
        collaboratorId: context.collaboratorId,
        type: value.type,
        role: value.role,
        organization: value.organization,
        startDate: value.startDate,
        endDate: value.endDate,
        current: value.current,
        weeklyHours: value.weeklyHours,
        level: value.level,
        description: value.description,
        skillIds: [...technologyIds],
      });
    }
  }

  private async resolveSkill(
    context: SaveContext,
    proposal: SkillProposal,
  ): Promise<SkillEntity> {
    const { skill, proposed } = await resolveOrProposeSkill(
      context.repositories.skills,
      proposal,
    );
    if (proposed) {
      context.proposedSkills.push(skill.name);
    }
    return skill;
  }
}

/** Llaves por las que las filas hijas encuentran a esta persona: documento y correo. */
function personKeys(collaborator: ParsedCollaborator): string[] {
  return [
    documentKey(collaborator.documentNumber),
    emailKey(collaborator.email),
  ];
}

/** Filas hijas de la persona, por documento o por correo, en el orden del archivo. */
function rowsOf(
  rowsByPerson: Map<string, WorkbookRow[]>,
  collaborator: ParsedCollaborator,
): WorkbookRow[] {
  return personKeys(collaborator)
    .flatMap((key) => rowsByPerson.get(key) ?? [])
    .sort((a, b) => a.row - b.row);
}

function validRows<T>(
  rows: WorkbookRow[],
  parse: (values: WorkbookRow['values']) => ParseResult<T>,
  sheet: string,
  rejected: RejectedRow[],
): ValidRow<T>[] {
  const valid: ValidRow<T>[] = [];
  for (const { row, values } of rows) {
    const parsed = parse(values);
    if (parsed.ok) {
      valid.push({ row, value: parsed.value });
    } else {
      rejected.push({
        sheet,
        row,
        email: emailOf(values.correo),
        reason: parsed.reason,
      });
    }
  }
  return valid;
}
