const fs = require('fs').promises;
const path = require('path');

class SimpleEmailService {
  constructor() {
    this.emailLogFile = path.join(__dirname, '../../logs/emails.log');
    this.ensureLogDirectory();
  }

  async ensureLogDirectory() {
    const logDir = path.dirname(this.emailLogFile);
    try {
      await fs.access(logDir);
    } catch {
      await fs.mkdir(logDir, { recursive: true });
    }
  }

  async sendTicketEmail(ticketData, qrCodePath) {
    try {
      const emailContent = this.generateTicketEmailTemplate(ticketData);
      const emailLog = {
        timestamp: new Date().toISOString(),
        to: ticketData.email,
        subject: `Your Ticket for ${ticketData.eventDetails?.eventName || 'Event'} - ${ticketData.bookingId}`,
        bookingId: ticketData.bookingId,
        eventName: ticketData.eventDetails?.eventName || 'Event',
        attendeeName: ticketData.name,
        qrCodePath: qrCodePath,
        status: 'queued',
        message: 'Email logged successfully (demo mode)'
      };

      // Append to log file
      await fs.appendFile(this.emailLogFile, JSON.stringify(emailLog) + '\n');
      
      console.log(`📧 Email queued for: ${ticketData.email}`);
      console.log(`📋 Booking ID: ${ticketData.bookingId}`);
      console.log(`🎫 Event: ${ticketData.eventDetails?.eventName || 'Event'}`);
      console.log(`📁 QR Code saved at: ${qrCodePath}`);
      
      return {
        success: true,
        messageId: `demo_${Date.now()}`,
        email: ticketData.email
      };
    } catch (error) {
      console.error('Simple email service error:', error);
      throw new Error(`Failed to log email for ${ticketData.email}: ${error.message}`);
    }
  }

  generateTicketEmailTemplate(ticketData) {
    const eventName = ticketData.eventDetails?.eventName || 'Event';
    const eventDate = ticketData.eventDetails?.eventDate ? 
      new Date(ticketData.eventDetails.eventDate).toLocaleDateString() : 'TBD';
    const eventLocation = ticketData.eventDetails?.eventLocation || 'TBD';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Your Ticket</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; }
          .ticket-info { background: #fff; padding: 20px; margin: 20px 0; border: 1px solid #ddd; border-radius: 8px; }
          .qr-section { text-align: center; margin: 20px 0; }
          .footer { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; font-size: 12px; }
          .booking-id { font-weight: bold; color: #007bff; }
          .event-details { margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎫 Your Ticket</h1>
            <p>Thank you for your booking!</p>
          </div>
          
          <div class="ticket-info">
            <h2>Booking Details</h2>
            <p><strong>Booking ID:</strong> <span class="booking-id">${ticketData.bookingId}</span></p>
            <p><strong>Name:</strong> ${ticketData.name}</p>
            <p><strong>Email:</strong> ${ticketData.email}</p>
            <p><strong>Phone:</strong> ${ticketData.phoneNumber}</p>
            
            <div class="event-details">
              <h3>Event Information</h3>
              <p><strong>Event:</strong> ${eventName}</p>
            </div>
          </div>
          
          <div class="qr-section">
            <h3>Your QR Code</h3>
            <p>Please present this QR code at the event entrance:</p>
            <img src="cid:qr-code" alt="QR Code" style="max-width: 200px; height: auto;">
          </div>
          
          <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>If you have any questions, please contact the event organizer.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async testConnection() {
    try {
      console.log('✅ Simple email service test successful');
      return {
        status: 'demo',
        message: 'Simple email service is working (demo mode)',
        instructions: {
          title: 'To send real emails, you need to:',
          steps: [
            '1. Go to https://myaccount.google.com/security',
            '2. Click "2-Step Verification"',
            '3. Scroll down to "App passwords"',
            '4. Click "Create new app password"',
            '5. Select "Mail" and "Other (Custom name)"',
            '6. Name it "QR Ticket System"',
            '7. Copy the 16-character password',
            '8. Update your .env file with the password'
          ]
        }
      };
    } catch (error) {
      console.error('Simple email test failed:', error);
      return {
        status: 'error',
        message: 'Simple email service test failed',
        error: error.message
      };
    }
  }

  async getAllEmails() {
    try {
      const logContent = await fs.readFile(this.emailLogFile, 'utf8');
      const emails = logContent.trim().split('\n').map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return null;
        }
      }).filter(email => email !== null);
      
      return emails;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }
}

module.exports = new SimpleEmailService(); 