import prisma from '../prisma/client';
import * as XLSX from 'xlsx';
import PDFDocument from 'pdfkit';
import { AppError } from '../middleware/errorMiddleware';

export class ReportService {
  
  // Helper to convert array of objects into CSV string
  private convertToCSV(data: any[], headers: string[], keys: string[]): string {
    const csvRows = [];
    csvRows.push(headers.join(',')); // Add headers
    
    for (const row of data) {
      const values = keys.map(key => {
        const val = row[key];
        const stringVal = val === null || val === undefined ? '' : String(val);
        // Escape quotes and wrap in quotes if contains comma, newline or quotes
        if (/[",\n\r]/.test(stringVal)) {
          return `"${stringVal.replace(/"/g, '""')}"`;
        }
        return stringVal;
      });
      csvRows.push(values.join(','));
    }
    
    return csvRows.join('\n');
  }

  // Helper to convert JSON data into Excel Buffer
  private convertToExcel(data: any[], sheetName: string): Buffer {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }

  // 1. Employee Report
  async generateEmployeeReport(format: 'pdf' | 'csv' | 'xlsx'): Promise<{ data: any; mimeType: string }> {
    const employees = await prisma.employee.findMany({
      include: { department: true }
    });

    const reportData = employees.map((emp) => ({
      'Employee ID': emp.employeeId,
      'First Name': emp.firstName,
      'Last Name': emp.lastName,
      'Email': emp.email,
      'Phone': emp.phone,
      'Department': emp.department?.name || 'N/A',
      'Position': emp.position,
      'Salary': emp.salary,
      'Employment Type': emp.employmentType,
      'Hire Date': emp.hireDate.toISOString().split('T')[0],
      'Status': emp.status,
    }));

    if (format === 'csv') {
      const headers = ['Employee ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Department', 'Position', 'Salary', 'Employment Type', 'Hire Date', 'Status'];
      const keys = ['Employee ID', 'First Name', 'Last Name', 'Email', 'Phone', 'Department', 'Position', 'Salary', 'Employment Type', 'Hire Date', 'Status'];
      return {
        data: Buffer.from(this.convertToCSV(reportData, headers, keys)),
        mimeType: 'text/csv',
      };
    }

    if (format === 'xlsx') {
      return {
        data: this.convertToExcel(reportData, 'Employees'),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, layout: 'landscape' });
      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      
      const pdfPromise = new Promise<Buffer>((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(buffers)));
      });

      // Draw PDF Table
      doc.fillColor('#4d70ff').fontSize(16).text('EMPLOYEE MASTER REPORT', 40, 40);
      doc.fillColor('#1e293b').fontSize(10).text(`Total Records: ${employees.length} | Date: ${new Date().toLocaleDateString()}`, 40, 60);
      doc.moveTo(40, 75).lineTo(750, 75).strokeColor('#cbd5e1').stroke();

      // Headers
      const colWidths = [80, 100, 150, 100, 100, 80, 80, 60];
      const colPositions = [40, 120, 220, 370, 470, 570, 650, 710];
      const headers = ['Emp ID', 'Name', 'Email', 'Department', 'Position', 'Salary', 'Type', 'Status'];

      let y = 90;
      doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
      doc.fillColor('#ffffff').fontSize(9);
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], colPositions[i], y);
      }

      y += 20;
      doc.fillColor('#1e293b');
      
      for (const emp of employees) {
        if (y > 500) {
          doc.addPage();
          y = 40;
          doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
          doc.fillColor('#ffffff');
          for (let i = 0; i < headers.length; i++) {
            doc.text(headers[i], colPositions[i], y);
          }
          y += 20;
          doc.fillColor('#1e293b');
        }

        // Draw line separator
        doc.moveTo(40, y - 2).lineTo(750, y - 2).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.text(emp.employeeId, colPositions[0], y);
        doc.text(`${emp.firstName} ${emp.lastName}`, colPositions[1], y);
        doc.text(emp.email, colPositions[2], y);
        doc.text(emp.department?.name || 'N/A', colPositions[3], y);
        doc.text(emp.position, colPositions[4], y);
        doc.text(`$${emp.salary.toFixed(2)}`, colPositions[5], y);
        doc.text(emp.employmentType, colPositions[6], y);
        doc.text(emp.status, colPositions[7], y);

        y += 18;
      }

      doc.end();
      const pdfBuffer = await pdfPromise;
      return { data: pdfBuffer, mimeType: 'application/pdf' };
    }

    throw new AppError('Invalid format requested.', 400);
  }

  // 2. Attendance Report
  async generateAttendanceReport(startDate: Date, endDate: Date, format: 'pdf' | 'csv' | 'xlsx'): Promise<{ data: any; mimeType: string }> {
    const logs = await prisma.attendance.findMany({
      where: {
        date: { gte: startDate, lte: endDate }
      },
      include: { employee: true }
    });

    const reportData = logs.map((log) => ({
      'Employee ID': log.employee.employeeId,
      'Name': `${log.employee.firstName} ${log.employee.lastName}`,
      'Date': log.date.toISOString().split('T')[0],
      'Check In': log.checkIn.toLocaleTimeString(),
      'Check Out': log.checkOut ? log.checkOut.toLocaleTimeString() : 'N/A',
      'Hours Worked': log.workingHours || 0.0,
      'Status': log.status,
      'Late': log.isLate ? 'Yes' : 'No',
      'Early Leave': log.isEarlyLeave ? 'Yes' : 'No',
      'Overtime': log.overtime,
      'Check-in IP': log.checkInIp || 'N/A',
    }));

    if (format === 'csv') {
      const headers = ['Employee ID', 'Name', 'Date', 'Check In', 'Check Out', 'Hours Worked', 'Status', 'Late', 'Early Leave', 'Overtime', 'Check-in IP'];
      const keys = ['Employee ID', 'Name', 'Date', 'Check In', 'Check Out', 'Hours Worked', 'Status', 'Late', 'Early Leave', 'Overtime', 'Check-in IP'];
      return {
        data: Buffer.from(this.convertToCSV(reportData, headers, keys)),
        mimeType: 'text/csv',
      };
    }

    if (format === 'xlsx') {
      return {
        data: this.convertToExcel(reportData, 'Attendance'),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, layout: 'landscape' });
      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      const pdfPromise = new Promise<Buffer>((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(buffers)));
      });

      doc.fillColor('#4d70ff').fontSize(16).text('ATTENDANCE AUDIT REPORT', 40, 40);
      doc.fillColor('#1e293b').fontSize(10).text(`Range: ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()} | Count: ${logs.length}`, 40, 60);
      doc.moveTo(40, 75).lineTo(750, 75).strokeColor('#cbd5e1').stroke();

      const colPositions = [40, 110, 230, 310, 390, 470, 540, 590, 640, 690];
      const headers = ['Emp ID', 'Name', 'Date', 'Check In', 'Check Out', 'Hours', 'Status', 'Late', 'Early', 'OT'];

      let y = 90;
      doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
      doc.fillColor('#ffffff').fontSize(9);
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], colPositions[i], y);
      }

      y += 20;
      doc.fillColor('#1e293b');

      for (const log of logs) {
        if (y > 500) {
          doc.addPage();
          y = 40;
          doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
          doc.fillColor('#ffffff');
          for (let i = 0; i < headers.length; i++) {
            doc.text(headers[i], colPositions[i], y);
          }
          y += 20;
          doc.fillColor('#1e293b');
        }

        doc.moveTo(40, y - 2).lineTo(750, y - 2).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.text(log.employee.employeeId, colPositions[0], y);
        doc.text(`${log.employee.firstName} ${log.employee.lastName}`, colPositions[1], y);
        doc.text(log.date.toISOString().split('T')[0], colPositions[2], y);
        doc.text(log.checkIn.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), colPositions[3], y);
        doc.text(log.checkOut ? log.checkOut.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A', colPositions[4], y);
        doc.text((log.workingHours || 0).toFixed(2), colPositions[5], y);
        doc.text(log.status, colPositions[6], y);
        doc.text(log.isLate ? 'Yes' : 'No', colPositions[7], y);
        doc.text(log.isEarlyLeave ? 'Yes' : 'No', colPositions[8], y);
        doc.text(log.overtime.toFixed(2), colPositions[9], y);

        y += 18;
      }

      doc.end();
      return { data: await pdfPromise, mimeType: 'application/pdf' };
    }

    throw new AppError('Invalid format', 400);
  }

  // 3. Payroll Report
  async generatePayrollReport(month: number, year: number, format: 'pdf' | 'csv' | 'xlsx'): Promise<{ data: any; mimeType: string }> {
    const payrolls = await prisma.payroll.findMany({
      where: { month, year },
      include: { employee: true }
    });

    const reportData = payrolls.map((pr) => ({
      'Employee ID': pr.employee.employeeId,
      'Name': `${pr.employee.firstName} ${pr.employee.lastName}`,
      'Base Salary': pr.baseSalary,
      'Overtime Pay': pr.overtimePay,
      'Bonuses': pr.bonuses,
      'Taxes': pr.taxes,
      'Insurance': pr.insurance,
      'Deductions': pr.deductions,
      'Net Paid': pr.netSalary,
      'Status': pr.status,
    }));

    if (format === 'csv') {
      const headers = ['Employee ID', 'Name', 'Base Salary', 'Overtime Pay', 'Bonuses', 'Taxes', 'Insurance', 'Deductions', 'Net Paid', 'Status'];
      const keys = ['Employee ID', 'Name', 'Base Salary', 'Overtime Pay', 'Bonuses', 'Taxes', 'Insurance', 'Deductions', 'Net Paid', 'Status'];
      return {
        data: Buffer.from(this.convertToCSV(reportData, headers, keys)),
        mimeType: 'text/csv',
      };
    }

    if (format === 'xlsx') {
      return {
        data: this.convertToExcel(reportData, 'Payroll'),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, layout: 'landscape' });
      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      const pdfPromise = new Promise<Buffer>((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(buffers)));
      });

      doc.fillColor('#4d70ff').fontSize(16).text('PAYROLL SUMMARY REPORT', 40, 40);
      doc.fillColor('#1e293b').fontSize(10).text(`Period: ${month}/${year} | Count: ${payrolls.length}`, 40, 60);
      doc.moveTo(40, 75).lineTo(750, 75).strokeColor('#cbd5e1').stroke();

      const colPositions = [40, 110, 230, 290, 350, 410, 470, 530, 600, 670];
      const headers = ['Emp ID', 'Name', 'Base', 'OT Pay', 'Bonus', 'Taxes', 'Insur', 'Deduct', 'Net Salary', 'Status'];

      let y = 90;
      doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
      doc.fillColor('#ffffff').fontSize(9);
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], colPositions[i], y);
      }

      y += 20;
      doc.fillColor('#1e293b');

      for (const pr of payrolls) {
        if (y > 500) {
          doc.addPage();
          y = 40;
          doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
          doc.fillColor('#ffffff');
          for (let i = 0; i < headers.length; i++) {
            doc.text(headers[i], colPositions[i], y);
          }
          y += 20;
          doc.fillColor('#1e293b');
        }

        doc.moveTo(40, y - 2).lineTo(750, y - 2).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.text(pr.employee.employeeId, colPositions[0], y);
        doc.text(`${pr.employee.firstName} ${pr.employee.lastName}`, colPositions[1], y);
        doc.text(`$${pr.baseSalary.toFixed(2)}`, colPositions[2], y);
        doc.text(`$${pr.overtimePay.toFixed(2)}`, colPositions[3], y);
        doc.text(`$${pr.bonuses.toFixed(2)}`, colPositions[4], y);
        doc.text(`$${pr.taxes.toFixed(2)}`, colPositions[5], y);
        doc.text(`$${pr.insurance.toFixed(2)}`, colPositions[6], y);
        doc.text(`$${pr.deductions.toFixed(2)}`, colPositions[7], y);
        doc.text(`$${pr.netSalary.toFixed(2)}`, colPositions[8], y);
        doc.text(pr.status, colPositions[9], y);

        y += 18;
      }

      doc.end();
      return { data: await pdfPromise, mimeType: 'application/pdf' };
    }

    throw new AppError('Invalid format', 400);
  }

  // 4. Leave Report
  async generateLeaveReport(format: 'pdf' | 'csv' | 'xlsx'): Promise<{ data: any; mimeType: string }> {
    const leaves = await prisma.leaveRequest.findMany({
      include: { employee: true }
    });

    const reportData = leaves.map((lv) => ({
      'Employee ID': lv.employee.employeeId,
      'Name': `${lv.employee.firstName} ${lv.employee.lastName}`,
      'Type': lv.type,
      'Start Date': lv.startDate.toISOString().split('T')[0],
      'End Date': lv.endDate.toISOString().split('T')[0],
      'Reason': lv.reason,
      'Status': lv.status,
      'Rejection Reason': lv.rejectionReason || 'N/A',
    }));

    if (format === 'csv') {
      const headers = ['Employee ID', 'Name', 'Type', 'Start Date', 'End Date', 'Reason', 'Status', 'Rejection Reason'];
      const keys = ['Employee ID', 'Name', 'Type', 'Start Date', 'End Date', 'Reason', 'Status', 'Rejection Reason'];
      return {
        data: Buffer.from(this.convertToCSV(reportData, headers, keys)),
        mimeType: 'text/csv',
      };
    }

    if (format === 'xlsx') {
      return {
        data: this.convertToExcel(reportData, 'Leaves'),
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }

    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, layout: 'landscape' });
      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      const pdfPromise = new Promise<Buffer>((resolve, reject) => {
        doc.on('end', () => resolve(Buffer.concat(buffers)));
      });

      doc.fillColor('#4d70ff').fontSize(16).text('LEAVE REQUESTS REGISTER', 40, 40);
      doc.fillColor('#1e293b').fontSize(10).text(`Total Applications: ${leaves.length}`, 40, 60);
      doc.moveTo(40, 75).lineTo(750, 75).strokeColor('#cbd5e1').stroke();

      const colPositions = [40, 110, 230, 310, 390, 470, 600];
      const headers = ['Emp ID', 'Name', 'Type', 'Start', 'End', 'Reason', 'Status'];

      let y = 90;
      doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
      doc.fillColor('#ffffff').fontSize(9);
      for (let i = 0; i < headers.length; i++) {
        doc.text(headers[i], colPositions[i], y);
      }

      y += 20;
      doc.fillColor('#1e293b');

      for (const lv of leaves) {
        if (y > 500) {
          doc.addPage();
          y = 40;
          doc.rect(40, y - 4, 710, 20).fill('#4d70ff');
          doc.fillColor('#ffffff');
          for (let i = 0; i < headers.length; i++) {
            doc.text(headers[i], colPositions[i], y);
          }
          y += 20;
          doc.fillColor('#1e293b');
        }

        doc.moveTo(40, y - 2).lineTo(750, y - 2).strokeColor('#e2e8f0').lineWidth(0.5).stroke();

        doc.text(lv.employee.employeeId, colPositions[0], y);
        doc.text(`${lv.employee.firstName} ${lv.employee.lastName}`, colPositions[1], y);
        doc.text(lv.type, colPositions[2], y);
        doc.text(lv.startDate.toISOString().split('T')[0], colPositions[3], y);
        doc.text(lv.endDate.toISOString().split('T')[0], colPositions[4], y);
        
        // Truncate long reasons
        const reasonText = lv.reason.length > 25 ? lv.reason.substring(0, 22) + '...' : lv.reason;
        doc.text(reasonText, colPositions[5], y);
        doc.text(lv.status, colPositions[6], y);

        y += 18;
      }

      doc.end();
      return { data: await pdfPromise, mimeType: 'application/pdf' };
    }

    throw new AppError('Invalid format', 400);
  }
}
export const reportService = new ReportService();
