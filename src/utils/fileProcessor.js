const multer = require('multer');
const xlsx = require('xlsx');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');

class FileProcessor {
  constructor() {
    this.uploadDir = path.join(__dirname, '../../uploads/temp');
    this.ensureUploadDirectory();
  }

  async ensureUploadDirectory() {
    try {
      await fs.promises.access(this.uploadDir);
    } catch (error) {
      await fs.promises.mkdir(this.uploadDir, { recursive: true });
    }
  }

  // Configure multer for file uploads
  getUploadMiddleware() {
    const storage = multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, this.uploadDir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
      }
    });

    const fileFilter = (req, file, cb) => {
      const allowedTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      ];
      
      // Check MIME type
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        // Fallback: check file extension for CSV files
        const fileExtension = file.originalname.toLowerCase();
        if (fileExtension.endsWith('.csv') || fileExtension.endsWith('.xlsx') || fileExtension.endsWith('.xls')) {
          cb(null, true);
        } else {
          cb(new Error('Invalid file type. Only CSV and Excel files are allowed.'), false);
        }
      }
    };

    return multer({
      storage: storage,
      fileFilter: fileFilter,
      limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
      }
    });
  }

  async processExcelFile(filePath) {
    try {
      const workbook = xlsx.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = xlsx.utils.sheet_to_json(worksheet, { header: 1 });

      if (data.length < 2) {
        throw new Error('File must contain at least a header row and one data row');
      }

      const headers = data[0];
      const rows = data.slice(1);

      return this.validateAndProcessData(headers, rows);
    } catch (error) {
      console.error('Excel processing error:', error);
      throw new Error(`Failed to process Excel file: ${error.message}`);
    }
  }

  async processCSVFile(filePath) {
    return new Promise((resolve, reject) => {
      const results = [];
      const headers = [];

      fs.createReadStream(filePath)
        .pipe(csv())
        .on('headers', (headerList) => {
          headers.push(...headerList);
        })
        .on('data', (data) => {
          results.push(data);
        })
        .on('end', () => {
          try {
            const processedData = this.validateAndProcessData(headers, results);
            resolve(processedData);
          } catch (error) {
            reject(error);
          }
        })
        .on('error', (error) => {
          reject(new Error(`Failed to process CSV file: ${error.message}`));
        });
    });
  }

  validateAndProcessData(headers, rows) {
    // Normalize headers (remove spaces, convert to lowercase)
    const normalizedHeaders = headers.map(header => 
      header.toString().toLowerCase().replace(/\s+/g, '')
    );

    console.log('Normalized headers:', normalizedHeaders);

    // Check for required columns
    const requiredColumns = ['name', 'email', 'phonenumber'];
    const missingColumns = requiredColumns.filter(col => 
      !normalizedHeaders.includes(col)
    );

    if (missingColumns.length > 0) {
      throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
    }

    // Map headers to their normalized versions
    const headerMap = {};
    headers.forEach((header, index) => {
      const normalized = header.toString().toLowerCase().replace(/\s+/g, '');
      headerMap[normalized] = header;
    });

    console.log('Header map:', headerMap);

    // Process rows
    const processedData = [];
    const errors = [];

    rows.forEach((row, index) => {
      try {
        const rowData = {};
        
        // Extract data using original headers
        rowData.name = (row[headerMap['name']] || row['name'] || row['Name'] || row['NAME'] || '').trim();
        rowData.email = (row[headerMap['email']] || row['email'] || row['Email'] || row['EMAIL'] || '').trim();
        rowData.phoneNumber = (row[headerMap['phonenumber']] || row['phonenumber'] || row['phone'] || row['Phone'] || row['PHONE'] || '').trim();
        rowData.ticketCategory = (row[headerMap['ticketcategory']] || row['ticketcategory'] || row['ticket_category'] || row['Ticket Category'] || row['TICKET_CATEGORY'] || row['category'] || row['Category'] || row['CATEGORY'] || 'General').trim();
        rowData.quantity = parseInt(row[headerMap['quantity']] || row['quantity'] || row['Quantity'] || row['QUANTITY'] || row['qty'] || row['Qty'] || row['QTY'] || '1') || 1;

        console.log('Processed row data:', rowData);

        // Validate row data
        const validation = this.validateRowData(rowData, index + 2);
        if (validation.isValid) {
          processedData.push(rowData);
        } else {
          errors.push({
            row: index + 2,
            errors: validation.errors
          });
        }
      } catch (error) {
        console.error('Row processing error:', error);
        errors.push({
          row: index + 2,
          errors: [`Row processing error: ${error.message}`]
        });
      }
    });

    return {
      data: processedData,
      errors: errors,
      totalRows: rows.length,
      validRows: processedData.length,
      invalidRows: errors.length
    };
  }

  validateRowData(rowData, rowNumber) {
    const errors = [];

    // Validate name
    if (!rowData.name || typeof rowData.name !== 'string' || rowData.name.trim().length < 2) {
      errors.push('Name must be at least 2 characters long');
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!rowData.email || !emailRegex.test(rowData.email)) {
      errors.push('Invalid email format');
    }

    // Validate phone number
    if (!rowData.phoneNumber || typeof rowData.phoneNumber !== 'string' || rowData.phoneNumber.trim().length < 10) {
      errors.push('Phone number must be at least 10 digits');
    }

    return {
      isValid: errors.length === 0,
      errors: errors
    };
  }

  async cleanupTempFile(filePath) {
    try {
      await fs.promises.unlink(filePath);
    } catch (error) {
      console.error('Error cleaning up temp file:', error);
    }
  }

  async cleanupOldTempFiles(hoursOld = 24) {
    try {
      const files = await fs.promises.readdir(this.uploadDir);
      const cutoffTime = Date.now() - (hoursOld * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(this.uploadDir, file);
        const stats = await fs.promises.stat(filePath);
        
        if (stats.mtime.getTime() < cutoffTime) {
          await this.cleanupTempFile(filePath);
        }
      }
    } catch (error) {
      console.error('Error cleaning up old temp files:', error);
    }
  }
}

module.exports = new FileProcessor(); 