import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  ManageDepartmentsUseCase,
  ManageFacultiesUseCase,
  ManageResearchGroupsUseCase,
} from './academic-structure.use-cases';
import { DepartmentEntity } from '../../domain/entities/department.entity';
import { FacultyEntity } from '../../domain/entities/faculty.entity';
import { ResearchGroupEntity } from '../../domain/entities/research-group.entity';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import { buildProgram, createMock } from '../../testing/test-doubles.testing';

describe('Academic structure (v2.3 F1, RF12)', () => {
  const repository = createMock<AcademicStructureRepository>();
  const programRepository = createMock<ProgramRepository>();
  const faculties = new ManageFacultiesUseCase(repository);
  const departments = new ManageDepartmentsUseCase(repository);
  const groups = new ManageResearchGroupsUseCase(repository, programRepository);

  const faculty = new FacultyEntity('faculty-1', 'Ingeniería');
  const department = new DepartmentEntity(
    'department-1',
    'Sistemas',
    'faculty-1',
  );

  beforeEach(() => jest.clearAllMocks());

  describe('faculties', () => {
    it('lists them with or without the inactive ones', async () => {
      repository.findFaculties.mockResolvedValue([faculty]);

      await expect(faculties.list(false)).resolves.toEqual({
        faculties: [faculty],
      });
      expect(repository.findFaculties).toHaveBeenCalledWith(false);
    });

    it('does not deactivate a faculty with active departments', async () => {
      repository.hasActiveDepartments.mockResolvedValue(true);

      await expect(
        faculties.update('faculty-1', { active: false }),
      ).rejects.toThrow(/departamentos activos/);
      expect(repository.updateFaculty).not.toHaveBeenCalled();
    });

    it('renames a faculty and answers 404 for a missing one', async () => {
      repository.updateFaculty.mockResolvedValueOnce(faculty);
      await expect(
        faculties.update('faculty-1', { name: 'Ingeniería' }),
      ).resolves.toBe(faculty);

      repository.updateFaculty.mockResolvedValueOnce(null);
      await expect(
        faculties.update('missing', { name: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('departments', () => {
    it('are created only in an active faculty', async () => {
      repository.findFacultyById.mockResolvedValue(
        new FacultyEntity('faculty-1', 'Ingeniería', false),
      );

      await expect(
        departments.create({ name: 'Sistemas', facultyId: 'faculty-1' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      repository.findFacultyById.mockResolvedValue(faculty);
      repository.createDepartment.mockResolvedValue(department);
      await departments.create({ name: 'Sistemas', facultyId: 'faculty-1' });
      expect(repository.createDepartment).toHaveBeenCalledWith({
        name: 'Sistemas',
        facultyId: 'faculty-1',
      });
    });

    it('are filtered by their faculty', async () => {
      repository.findDepartments.mockResolvedValue([department]);

      await departments.list({ facultyId: 'faculty-1', onlyActive: true });

      expect(repository.findDepartments).toHaveBeenCalledWith({
        facultyId: 'faculty-1',
        onlyActive: true,
      });
    });

    it('do not deactivate while they have active programs', async () => {
      repository.findDepartmentById.mockResolvedValue(department);
      repository.hasActivePrograms.mockResolvedValue(true);

      await expect(
        departments.update('department-1', { active: false }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('are not reactivated under an inactive faculty', async () => {
      repository.findDepartmentById.mockResolvedValue(
        new DepartmentEntity('department-1', 'Sistemas', 'faculty-1', false),
      );
      repository.findFacultyById.mockResolvedValue(
        new FacultyEntity('faculty-1', 'Ingeniería', false),
      );

      await expect(
        departments.update('department-1', { active: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(repository.updateDepartment).not.toHaveBeenCalled();
    });
  });

  describe('research groups and seedbeds', () => {
    const group = new ResearchGroupEntity(
      'group-1',
      'Semillero de Datos',
      'SEMILLERO',
      'program-1',
    );

    it('are created in an active program with their type', async () => {
      programRepository.findById.mockResolvedValue(buildProgram());
      repository.createResearchGroup.mockResolvedValue(group);

      await groups.create({
        name: 'Semillero de Datos',
        type: 'SEMILLERO',
        programId: 'program-1',
      });

      expect(repository.createResearchGroup).toHaveBeenCalledWith({
        name: 'Semillero de Datos',
        type: 'SEMILLERO',
        programId: 'program-1',
      });
    });

    it('are not moved to an inactive program', async () => {
      repository.findResearchGroupById.mockResolvedValue(group);
      programRepository.findById.mockResolvedValue(
        buildProgram({ id: 'program-2', active: false }),
      );

      await expect(
        groups.update('group-1', { programId: 'program-2' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('are deactivated without other checks', async () => {
      repository.findResearchGroupById.mockResolvedValue(group);
      repository.updateResearchGroup.mockResolvedValue(group);

      await groups.update('group-1', { active: false });

      expect(repository.updateResearchGroup).toHaveBeenCalledWith('group-1', {
        active: false,
      });
    });
  });
});
