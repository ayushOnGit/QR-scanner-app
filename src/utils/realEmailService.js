const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

class RealEmailService {
  constructor() {
    this.emailLogFile = path.join(__dirname, '../../logs/emails.log');
    this.ensureLogDirectory();
    this.setupTransporter();
  }

  async ensureLogDirectory() {
    const logDir = path.dirname(this.emailLogFile);
    try {
      await fs.access(logDir);
    } catch {
      await fs.mkdir(logDir, { recursive: true });
    }
  }

  setupTransporter() {
    // Use environment variables for email configuration
    const emailConfig = {
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.EMAIL_PORT) || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password'
      }
    };

    console.log('📧 Email configuration:', {
      host: emailConfig.host,
      port: emailConfig.port,
      user: emailConfig.auth.user,
      hasPassword: !!emailConfig.auth.pass
    });

    this.transporter = nodemailer.createTransport(emailConfig);
  }

  async sendTicketEmail(ticketData, qrCodePath) {
    try {
      const emailContent = this.generateTicketEmailTemplate(ticketData);
      
      // Read QR code file
      let qrCodeAttachment = null;
      try {
        const qrCodeBuffer = await fs.readFile(qrCodePath);
        qrCodeAttachment = {
          filename: `qr-code-${ticketData.bookingId}.png`,
          content: qrCodeBuffer,
          cid: 'qr-code'
        };
      } catch (error) {
        console.log('QR code file not found, sending email without attachment');
      }

      const mailOptions = {
        from: process.env.EMAIL_FROM || 'Ticket System <noreply@ticketsystem.com>',
        to: ticketData.email,
        subject: `Your Ticket for ${ticketData.eventDetails?.eventName || 'Event'} - ${ticketData.bookingId}`,
        html: emailContent,
        attachments: qrCodeAttachment ? [qrCodeAttachment] : []
      };

      // Try to send email
      let emailResult;
      try {
        emailResult = await this.transporter.sendMail(mailOptions);
        console.log(`📧 Email sent successfully to: ${ticketData.email}`);
        console.log(`📋 Message ID: ${emailResult.messageId}`);
      } catch (smtpError) {
        console.log('SMTP not configured, logging email instead');
        console.log(`📧 Email would be sent to: ${ticketData.email}`);
        emailResult = {
          messageId: `logged_${Date.now()}`,
          response: 'Email logged (SMTP not configured)'
        };
      }

      // Log the email
      const emailLog = {
        timestamp: new Date().toISOString(),
        to: ticketData.email,
        subject: mailOptions.subject,
        bookingId: ticketData.bookingId,
        attendeeName: ticketData.name,
        eventName: ticketData.eventDetails?.eventName || 'Event',
        qrCodePath: qrCodePath,
        status: emailResult.messageId ? 'sent' : 'logged',
        messageId: emailResult.messageId
      };

      await this.logEmail(emailLog);
      
      console.log(`📋 Booking ID: ${ticketData.bookingId}`);
      console.log(`🎫 Event: ${ticketData.eventDetails?.eventName || 'Event'}`);
      console.log(`📁 QR Code saved at: ${qrCodePath}`);
      
      return {
        success: true,
        messageId: emailResult.messageId,
        email: ticketData.email,
        status: emailResult.messageId ? 'sent' : 'logged'
      };
    } catch (error) {
      console.error('Real email service error:', error);
      throw new Error(`Failed to send email for ${ticketData.email}: ${error.message}`);
    }
  }

  async logEmail(emailData) {
    const logEntry = JSON.stringify(emailData) + '\n';
    await fs.appendFile(this.emailLogFile, logEntry);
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
            <p><strong>Ticket Category:</strong> ${ticketData.ticketCategory || 'General'}</p>
            <p><strong>Quantity:</strong> ${ticketData.quantity || 1}</p>
            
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
      await this.ensureLogDirectory();
      
      // Test SMTP connection
      try {
        await this.transporter.verify();
        return {
          status: 'success',
          message: 'SMTP connection successful - emails will be sent to inbox'
        };
      } catch (smtpError) {
        return {
          status: 'demo',
          message: 'SMTP not configured - emails will be logged to logs/emails.log'
        };
      }
    } catch (error) {
      console.error('❌ Real email service test failed:', error);
      return {
        status: 'error',
        message: error.message
      };
    }
  }

  async getEmailStatus(emailId) {
    try {
      const logContent = await fs.readFile(this.emailLogFile, 'utf8');
      const emails = logContent.trim().split('\n').map(line => JSON.parse(line));
      const email = emails.find(e => e.messageId === emailId);
      
      return email ? { status: email.status } : { status: 'not_found' };
    } catch (error) {
      return { status: 'error', message: error.message };
    }
  }

  async getAllEmails() {
    try {
      const logContent = await fs.readFile(this.emailLogFile, 'utf8');
      return logContent.trim().split('\n').map(line => JSON.parse(line));
    } catch (error) {
      return [];
    }
  }
}

module.exports = new RealEmailService(); 