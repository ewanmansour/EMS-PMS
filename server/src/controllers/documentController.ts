import { Response, NextFunction } from 'express';
import { DocumentRepository } from '../repositories/documentRepository';
import { AuthenticatedRequest } from '../types/express';
import { activityLogService } from '../services/activityLogService';
import { AppError } from '../middleware/errorMiddleware';
import fs from 'fs';
import path from 'path';

export class DocumentController {
  private docRepo = new DocumentRepository();

  async upload(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { employeeId } = req.params;
      const { fileType } = req.body; // CV, National_ID, Passport, Certificate, Contract
      const actorId = req.user?.userId || null;

      if (!req.file) {
        throw new AppError('No file uploaded or file format rejected.', 400);
      }

      if (!fileType) {
        throw new AppError('fileType is required.', 400);
      }

      const fileUrl = `/uploads/documents/${req.file.filename}`;

      const document = await this.docRepo.create({
        employeeId,
        fileName: req.file.originalname,
        fileType,
        fileUrl,
        fileSize: req.file.size,
      });

      await activityLogService.log({
        userId: actorId,
        action: 'UPLOAD_DOCUMENT',
        table: 'documents',
        recordId: document.id,
        newValue: document,
      });

      res.status(201).json({
        status: 'success',
        data: { document }
      });
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { employeeId } = req.params;
      const documents = await this.docRepo.findByEmployeeId(employeeId);

      res.status(200).json({
        status: 'success',
        data: { documents }
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const actorId = req.user?.userId || null;

      const document = await this.docRepo.findById(id);
      if (!document) {
        throw new AppError('Document not found.', 404);
      }

      // Delete database record
      await this.docRepo.delete(id);

      // Try to delete physical file from disk
      const physicalPath = path.join(__dirname, '../../../', document.fileUrl);
      if (fs.existsSync(physicalPath)) {
        fs.unlinkSync(physicalPath);
      }

      await activityLogService.log({
        userId: actorId,
        action: 'DELETE_DOCUMENT',
        table: 'documents',
        recordId: id,
        previousValue: document,
      });

      res.status(200).json({
        status: 'success',
        message: 'Document deleted successfully.'
      });
    } catch (error) {
      next(error);
    }
  }
}
