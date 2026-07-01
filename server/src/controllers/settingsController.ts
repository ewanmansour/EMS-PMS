import { Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { AuthenticatedRequest } from '../types/express';
import { activityLogService } from '../services/activityLogService';
import { z } from 'zod';

const settingsFilePath = path.join(__dirname, '../prisma/settings.json');

const updateSettingsSchema = z.object({
  companyName: z.string().min(2).optional(),
  logo: z.string().optional(),
  timezone: z.string().optional(),
  workingHours: z.object({
    start: z.string(),
    end: z.string(),
    gracePeriodMinutes: z.number()
  }).optional(),
  holidays: z.array(z.object({
    name: z.string(),
    date: z.string()
  })).optional(),
  emailSettings: z.object({
    senderName: z.string(),
    senderEmail: z.string().email()
  }).optional(),
});

export class SettingsController {
  
  private readSettingsFile() {
    try {
      if (fs.existsSync(settingsFilePath)) {
        const fileContent = fs.readFileSync(settingsFilePath, 'utf-8');
        return JSON.parse(fileContent);
      }
      return {};
    } catch (error) {
      return {};
    }
  }

  async getSettings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settings = this.readSettingsFile();
      res.status(200).json({
        status: 'success',
        data: { settings }
      });
    } catch (error) {
      next(error);
    }
  }

  async updateSettings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const actorId = req.user!.userId;
      const validated = updateSettingsSchema.parse(req.body);
      
      const currentSettings = this.readSettingsFile();
      const updatedSettings = {
        ...currentSettings,
        ...validated,
      };

      fs.writeFileSync(settingsFilePath, JSON.stringify(updatedSettings, null, 2), 'utf-8');

      await activityLogService.log({
        userId: actorId,
        action: 'UPDATE_SETTINGS',
        table: 'settings',
        recordId: null,
        previousValue: currentSettings,
        newValue: updatedSettings,
      });

      res.status(200).json({
        status: 'success',
        data: { settings: updatedSettings }
      });
    } catch (error) {
      next(error);
    }
  }
}
