import { NotFoundException } from '@nestjs/common';
import { CreateProgramUseCase } from './create-program.use-case';
import { DepartmentEntity } from '../../domain/entities/department.entity';
import type { AcademicStructureRepository } from '../../domain/repositories/academic-structure.repository.interface';
import type { ProgramRepository } from '../../domain/repositories/program.repository.interface';
import { buildProgram, createMock } from '../../testing/test-doubles.testing';

describe('CreateProgramUseCase', () => {
  const programRepository = createMock<ProgramRepository>();
  const academicStructure = createMock<AcademicStructureRepository>();
  const useCase = new CreateProgramUseCase(
    programRepository,
    academicStructure,
  );
  const dto = {
    code: 'ISI',
    name: 'Ingeniería de Sistemas',
    departmentId: 'department-1',
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates a program in its department (v2.3 F1)', async () => {
    academicStructure.findDepartmentById.mockResolvedValue(
      new DepartmentEntity('department-1', 'Sistemas', 'faculty-1'),
    );
    programRepository.create.mockResolvedValue(buildProgram());

    await useCase.execute(dto);

    expect(programRepository.create).toHaveBeenCalledWith(dto);
  });

  it('rejects an inactive or missing department', async () => {
    academicStructure.findDepartmentById.mockResolvedValue(
      new DepartmentEntity('department-1', 'Sistemas', 'faculty-1', false),
    );

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(programRepository.create).not.toHaveBeenCalled();
  });
});
