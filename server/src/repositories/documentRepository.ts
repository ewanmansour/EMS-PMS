import prisma from '../prisma/client';
import { Document } from '@prisma/client';

export class DocumentRepository {
  async create(data: {
    employeeId: string;
    fileName: string;
    fileType: string;
    fileUrl: string;
    fileSize: number;
  }): Promise<Document> {
    return prisma.document.create({
      data: {
        employeeId: data.employeeId,
        fileName: data.fileName,
        fileType: data.fileType,
        fileUrl: data.fileUrl,
        fileSize: data.fileSize,
      },
    });
  }

  async delete(id: string): Promise<Document> {
    return prisma.document.delete({ where: { id } });
  }

  async findById(id: string): Promise<Document | null> {
    return prisma.document.findUnique({ where: { id } });
  }

  async findByEmployeeId(employeeId: string): Promise<Document[]> {
    return prisma.document.findMany({
      where: { employeeId },
      orderBy: { uploadedAt: 'desc' },
    });
  }
}
