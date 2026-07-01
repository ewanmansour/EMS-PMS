import * as bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { UserRepository } from '../repositories/userRepository';
import { RefreshTokenRepository } from '../repositories/refreshTokenRepository';
import { EmployeeRepository } from '../repositories/employeeRepository';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, TokenPayload } from '../utils/jwt';
import { sendVerificationEmail, sendResetPasswordEmail } from '../utils/email';
import { activityLogService } from './activityLogService';
import { AppError } from '../middleware/errorMiddleware';

export class AuthService {
  private userRepo = new UserRepository();
  private tokenRepo = new RefreshTokenRepository();
  private employeeRepo = new EmployeeRepository();

  async login(email: string, password: string): Promise<any> {
    // 1. Fetch user with role and permissions
    const user = await this.userRepo.findWithRoleAndPermissions(email);
    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    // 2. Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password.', 401);
    }

    // 3. Verify account status
    if (!user.isVerified) {
      throw new AppError('Please verify your email address before logging in.', 403);
    }

    // Check employee status if applicable
    const employee = await this.employeeRepo.findByUserId(user.id);
    if (employee && employee.status !== 'Active') {
      throw new AppError(`Your account is currently ${employee.status.toLowerCase()}. Please contact HR.`, 403);
    }

    // 4. Extract flat permissions list
    const permissions = user.role.permissions.map((rp) => rp.permission.name);

    // 5. Generate tokens
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role.name,
      permissions,
    };

    const accessToken = generateAccessToken(payload);
    const refreshTokenString = generateRefreshToken(payload);

    // 6. Save Refresh Token in Database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry
    await this.tokenRepo.createToken(user.id, refreshTokenString, expiresAt);

    // 7. Audit log the login
    await activityLogService.log({
      userId: user.id,
      action: 'LOGIN',
      table: 'users',
      recordId: user.id,
    });

    return {
      accessToken,
      refreshToken: refreshTokenString,
      user: {
        id: user.id,
        email: user.email,
        role: user.role.name,
        permissions,
        employeeDetails: employee ? {
          id: employee.id,
          employeeId: employee.employeeId,
          firstName: employee.firstName,
          lastName: employee.lastName,
          photo: employee.photo,
        } : null,
      }
    };
  }

  async refresh(token: string): Promise<any> {
    // 1. Find token in DB
    const dbToken = await this.tokenRepo.findToken(token);
    if (!dbToken || dbToken.revoked || dbToken.expiresAt < new Date()) {
      throw new AppError('Refresh token is invalid, expired, or revoked.', 401);
    }

    // 2. Verify token content
    const decoded = verifyRefreshToken(token);
    const user = await this.userRepo.findWithRoleAndPermissions(decoded.email);
    if (!user) {
      throw new AppError('User not found.', 401);
    }

    // 3. Rotate Refresh Token: Revoke old one, generate new one
    await this.tokenRepo.revokeToken(token);

    const permissions = user.role.permissions.map((rp) => rp.permission.name);
    const payload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role.name,
      permissions,
    };

    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await this.tokenRepo.createToken(user.id, newRefreshToken, expiresAt);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(token: string): Promise<void> {
    const dbToken = await this.tokenRepo.findToken(token);
    if (dbToken) {
      await this.tokenRepo.revokeToken(token);
      await activityLogService.log({
        userId: dbToken.userId,
        action: 'LOGOUT',
        table: 'users',
        recordId: dbToken.userId,
      });
    }
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      // For security, do not leak user existence. Act as if success.
      return;
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.userRepo.updateUser(user.id, {
      resetPasswordToken: resetToken,
      resetPasswordExpires: expiresAt,
    });

    await sendResetPasswordEmail(user.email, resetToken);

    await activityLogService.log({
      userId: user.id,
      action: 'REQUEST_PASSWORD_RESET',
      table: 'users',
      recordId: user.id,
    });
  }

  async resetPassword(token: string, email: string, newPassword: string): Promise<void> {
    const user = await this.userRepo.findByResetToken(token);
    if (!user || user.email !== email) {
      throw new AppError('Password reset link is invalid or has expired.', 400);
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password, clear token, and revoke all sessions for security
    await this.userRepo.updateUser(user.id, {
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    await this.tokenRepo.revokeAllForUser(user.id);

    await activityLogService.log({
      userId: user.id,
      action: 'RESET_PASSWORD',
      table: 'users',
      recordId: user.id,
    });
  }

  async verifyEmail(token: string, email: string): Promise<void> {
    const user = await this.userRepo.findByVerificationToken(token);
    if (!user || user.email !== email) {
      throw new AppError('Verification token is invalid.', 400);
    }

    await this.userRepo.updateUser(user.id, {
      isVerified: true,
      verificationToken: null,
    });

    await activityLogService.log({
      userId: user.id,
      action: 'VERIFY_EMAIL',
      table: 'users',
      recordId: user.id,
    });
  }

  async changePassword(userId: string, data: any): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const isMatch = await bcrypt.compare(data.oldPassword, user.password);
    if (!isMatch) {
      throw new AppError('Incorrect old password.', 400);
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);
    await this.userRepo.updateUser(userId, {
      password: hashedPassword,
    });

    // Revoke all refresh tokens on password change
    await this.tokenRepo.revokeAllForUser(userId);

    await activityLogService.log({
      userId,
      action: 'CHANGE_PASSWORD',
      table: 'users',
      recordId: userId,
    });
  }
}
export const authService = new AuthService();
