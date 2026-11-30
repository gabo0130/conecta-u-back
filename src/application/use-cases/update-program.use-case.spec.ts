import { ConflictException, NotFoundException } from '@nestjs/common';
import { UpdateProgramUseCase } from './update-program.use-case';
import { DepartmentEntity } from '../../domain/entities/department.entity';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import { buildProgram, createMock } from '../../testing/test-doubles.testing';

describe('UpdateProgramUseCase', () => {
  const programRepository = createMock<ProgramRepository>();
  const academicStructure = createMock<AcademicStructureRepository>();
  const useCase = new UpdateProgramUseCase(
    programRepository,
    academicStructure,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    academicStructure.hasActiveResearchGroups.mockResolvedValue(false);
  });

  it('updates the program and returns it', async () => {
    programRepository.update.mockResolvedValue(buildProgram({ active: false }));

    const result = await useCase.execute('program-1', { active: false });

    expect(programRepository.update).toHaveBeenCalledWith('program-1', {
      active: false,
    });
    expect(result.active).toBe(false);
  });

  it('does not deactivate a program with active research groups (v2.3 F1)', async () => {
    academicStructure.hasActiveResearchGroups.mockResolvedValue(true);

    await expect(
      useCase.execute('program-1', { active: false }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(programRepository.update).not.toHaveBeenCalled();
  });

  it('moves the program only to an active department', async () => {
    academicStructure.findDepartmentById.mockResolvedValue(null);

    await expect(
      useCase.execute('program-1', { departmentId: 'department-9' }),
    ).rejects.toBeInstanceOf(NotFoundException);

    academicStructure.findDepartmentById.mockResolvedValue(
      new DepartmentEntity('department-2', 'Sistemas', 'faculty-1'),
    );
    programRepository.update.mockResolvedValue(buildProgram());
    await useCase.execute('program-1', { departmentId: 'department-2' });
    expect(programRepository.update).toHaveBeenCalledWith('program-1', {
      departmentId: 'department-2',
    });
  });

  it('throws 404 when the program does not exist', async () => {
    programRepository.update.mockResolvedValue(null);

    await expect(useCase.execute('missing', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
