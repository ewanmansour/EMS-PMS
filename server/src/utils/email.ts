import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io';
const port = parseInt(process.env.SMTP_PORT || '2525');
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const from = process.env.SMTP_FROM || 'EMS Portal <no-reply@ems.company.com>';

const getTransporter = () => {
  if (user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      auth: { user, pass },
    });
  } else {
    // Return a mock transport for development logging
    return {
      sendMail: async (options: any) => {
        console.log('\n--- [MOCK EMAIL DISPATCH] ---');
        console.log(`To:      ${options.to}`);
        console.log(`Subject: ${options.subject}`);
        console.log(`Body:\n${options.html || options.text}`);
        console.log('-------------------------------\n');
        return { messageId: 'mock-id-' + Math.random().toString(36).substring(2) };
      }
    } as any;
  }
};

export const sendVerificationEmail = async (email: string, token: string): Promise<void> => {
  const transporter = getTransporter();
  const verifyLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email?token=${token}&email=${email}`;
  
  await transporter.sendMail({
    from,
    to: email,
    subject: 'Verify Your Email Address - EMS Portal',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4d70ff; text-align: center;">Welcome to the EMS Portal</h2>
        <p>Hello,</p>
        <p>Your account has been registered on the Employee Management System. Please verify your email address to activate your account.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verifyLink}" style="background-color: #4d70ff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verify Email Address</a>
        </div>
        <p>Or copy and paste this link in your browser:</p>
        <p style="word-break: break-all; color: #64748b;">${verifyLink}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; text-align: center;">This is an automated system email. Please do not reply.</p>
      </div>
    `,
  });
};

export const sendResetPasswordEmail = async (email: string, token: string): Promise<void> => {
  const transporter = getTransporter();
  const resetLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${token}&email=${email}`;
  
  await transporter.sendMail({
    from,
    to: email,
    subject: 'Reset Password Request - EMS Portal',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4d70ff; text-align: center;">Reset Your Password</h2>
        <p>Hello,</p>
        <p>You are receiving this email because a password reset request was submitted for your EMS account.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" style="background-color: #ef4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p>If you did not request a password reset, please ignore this email.</p>
        <p>Or copy and paste this link in your browser:</p>
        <p style="word-break: break-all; color: #64748b;">${resetLink}</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="font-size: 12px; color: #64748b; text-align: center;">This link will expire in 1 hour.</p>
      </div>
    `,
  });
};
