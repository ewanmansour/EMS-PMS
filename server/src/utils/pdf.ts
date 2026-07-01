import PDFDocument from 'pdfkit';

interface PayrollData {
  month: number;
  year: number;
  baseSalary: number;
  bonuses: number;
  deductions: number;
  insurance: number;
  taxes: number;
  overtimePay: number;
  netSalary: number;
}

interface EmployeeData {
  employeeId: string;
  firstName: string;
  lastName: string;
  position: string;
  departmentName?: string;
  bankAccount?: string; // Optional field
}

export const generateSalarySlipPDF = (payroll: PayrollData, employee: EmployeeData): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const buffers: Buffer[] = [];

      doc.on('data', (chunk) => buffers.push(chunk));
      doc.on('end', () => {
        const pdfData = Buffer.concat(buffers);
        resolve(pdfData);
      });

      // Colors
      const primaryColor = '#4d70ff';
      const textColor = '#1e293b';
      const mutedColor = '#64748b';
      const lightBg = '#f8fafc';
      const borderTheme = '#e2e8f0';

      // Header
      doc.fillColor(primaryColor).fontSize(20).text('EMPLOYEE MANAGEMENT SYSTEM', 50, 50, { align: 'left' });
      doc.fillColor(textColor).fontSize(10).text('EMS Corporate HQ', 50, 75, { align: 'left' });
      doc.text('100 Broad Street, New York, NY', 50, 90, { align: 'left' });
      doc.text('support@ems.company.com', 50, 105, { align: 'left' });

      doc.fillColor(textColor).fontSize(16).text('SALARY SLIP', 400, 50, { align: 'right' });
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      doc.fontSize(10).fillColor(mutedColor).text(`Period: ${monthNames[payroll.month - 1]} ${payroll.year}`, 400, 75, { align: 'right' });
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 400, 90, { align: 'right' });

      // Line Separator
      doc.moveTo(50, 125).lineTo(545, 125).strokeColor(borderTheme).lineWidth(1).stroke();

      // Employee Details Block
      doc.fillColor(textColor).fontSize(12).text('Employee Details', 50, 145, { underline: true });
      
      doc.fontSize(10).fillColor(textColor);
      doc.text(`Employee ID:   ${employee.employeeId}`, 50, 170);
      doc.text(`Full Name:     ${employee.firstName} ${employee.lastName}`, 50, 185);
      doc.text(`Department:    ${employee.departmentName || 'N/A'}`, 50, 200);
      doc.text(`Designation:   ${employee.position}`, 50, 215);

      // Financials Table
      const tableTop = 250;
      doc.rect(50, tableTop, 495, 25).fill(primaryColor);
      doc.fillColor('#ffffff').fontSize(11).text('Description', 60, tableTop + 7);
      doc.text('Earnings', 250, tableTop + 7);
      doc.text('Deductions', 400, tableTop + 7);

      // Earnings rows
      let rowY = tableTop + 25;
      
      const drawRow = (desc: string, earn: string, ded: string, isAlternate: boolean) => {
        if (isAlternate) {
          doc.rect(50, rowY, 495, 20).fill(lightBg);
        }
        doc.fillColor(textColor).fontSize(10);
        doc.text(desc, 60, rowY + 5);
        if (earn) doc.text(earn, 250, rowY + 5);
        if (ded) doc.text(ded, 400, rowY + 5);
        
        doc.moveTo(50, rowY + 20).lineTo(545, rowY + 20).strokeColor(borderTheme).lineWidth(0.5).stroke();
        rowY += 20;
      };

      drawRow('Base Salary', `$${payroll.baseSalary.toFixed(2)}`, '', false);
      drawRow('Overtime Pay', payroll.overtimePay > 0 ? `$${payroll.overtimePay.toFixed(2)}` : '$0.00', '', true);
      drawRow('Bonuses', payroll.bonuses > 0 ? `$${payroll.bonuses.toFixed(2)}` : '$0.00', '', false);
      drawRow('Income Tax', '', `$${payroll.taxes.toFixed(2)}`, true);
      drawRow('Health Insurance', '', `$${payroll.insurance.toFixed(2)}`, false);
      drawRow('Other Deductions', '', `$${payroll.deductions.toFixed(2)}`, true);

      // Total Summaries
      const totalEarnings = payroll.baseSalary + payroll.overtimePay + payroll.bonuses;
      const totalDeductions = payroll.taxes + payroll.insurance + payroll.deductions;

      rowY += 10;
      doc.fillColor(textColor).fontSize(10).text('Total Earnings:', 150, rowY);
      doc.text(`$${totalEarnings.toFixed(2)}`, 250, rowY);

      doc.text('Total Deductions:', 300, rowY);
      doc.text(`$${totalDeductions.toFixed(2)}`, 400, rowY);

      // Net Pay Highlight Box
      rowY += 30;
      doc.rect(50, rowY, 495, 40).fill(primaryColor);
      doc.fillColor('#ffffff').fontSize(14);
      doc.font('Helvetica-Bold');
      doc.text('NET SALARY (PAID):', 70, rowY + 13);
      doc.text(`$${payroll.netSalary.toFixed(2)}`, 400, rowY + 13);
      doc.font('Helvetica');

      // Note
      rowY += 70;
      doc.fillColor(mutedColor).fontSize(9).text('Note: This is a computer generated pay slip and does not require a physical signature.', 50, rowY, { align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
};
