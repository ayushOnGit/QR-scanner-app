const QRCode = require('qrcode');
const fs = require('fs').promises;
const path = require('path');

class QRGenerator {
  constructor() {
    this.uploadDir = path.join(__dirname, '../../uploads/qr-codes');
    this.ensureUploadDirectory();
  }

  async ensureUploadDirectory() {
    try {
      await fs.access(this.uploadDir);
    } catch (error) {
      await fs.mkdir(this.uploadDir, { recursive: true });
    }
  }

  async generateQRCode(data, filename) {
    try {
      const qrData = JSON.stringify(data);
      const filePath = path.join(this.uploadDir, `${filename}.png`);
      
      // Generate QR code as PNG
      await QRCode.toFile(filePath, qrData, {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        quality: 0.92,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      return {
        data: qrData,
        imageUrl: `/uploads/qr-codes/${filename}.png`,
        filePath: filePath
      };
    } catch (error) {
      console.error('QR code generation error:', error);
      throw new Error('Failed to generate QR code');
    }
  }

  async generateTicketQR(ticketData) {
    const qrData = {
      bookingId: ticketData.bookingId,
      name: ticketData.name,
      email: ticketData.email,
      ticketCategory: ticketData.ticketCategory || 'General',
      quantity: ticketData.quantity || 1,
      eventName: ticketData.eventDetails?.eventName || 'General Event',
      eventDate: ticketData.eventDetails?.eventDate,
      eventLocation: ticketData.eventDetails?.eventLocation,
      timestamp: new Date().toISOString()
    };

    const filename = `ticket_${ticketData.bookingId}_${Date.now()}`;
    return await this.generateQRCode(qrData, filename);
  }

  async generateBookingQR(bookingId, eventDetails = {}) {
    const qrData = {
      bookingId: bookingId,
      eventName: eventDetails.eventName || 'General Event',
      eventDate: eventDetails.eventDate,
      eventLocation: eventDetails.eventLocation,
      timestamp: new Date().toISOString()
    };

    const filename = `booking_${bookingId}_${Date.now()}`;
    return await this.generateQRCode(qrData, filename);
  }

  async deleteQRFile(filePath) {
    try {
      await fs.unlink(filePath);
    } catch (error) {
      console.error('Error deleting QR file:', error);
    }
  }

  async cleanupOldFiles(daysOld = 7) {
    try {
      const files = await fs.readdir(this.uploadDir);
      const cutoffTime = Date.now() - (daysOld * 24 * 60 * 60 * 1000);

      for (const file of files) {
        const filePath = path.join(this.uploadDir, file);
        const stats = await fs.stat(filePath);
        
        if (stats.mtime.getTime() < cutoffTime) {
          await this.deleteQRFile(filePath);
        }
      }
    } catch (error) {
      console.error('Error cleaning up old QR files:', error);
    }
  }
}

module.exports = new QRGenerator(); 