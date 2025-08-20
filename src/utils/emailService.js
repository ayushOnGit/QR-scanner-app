const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  async sendTicketEmail(ticketData, qrCodePath) {
    try {
      const emailTemplate = this.generateTicketEmailTemplate(ticketData);
      
      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Ticket System'}" <${process.env.SMTP_USER}>`,
        to: ticketData.email,
        subject: `Your Ticket for ${ticketData.eventDetails?.eventName || 'Event'} - ${ticketData.bookingId}`,
        html: emailTemplate,
        attachments: [
          {
            filename: `ticket_${ticketData.bookingId}.png`,
            path: qrCodePath,
            cid: 'qr-code'
          }
        ]
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log(`Email sent successfully to ${ticketData.email}`);
      return result;
    } catch (error) {
      console.error('Email sending error:', error);
      throw new Error(`Failed to send email to ${ticketData.email}: ${error.message}`);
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
              <p><strong>Date:</strong> ${eventDate}</p>
              <p><strong>Location:</strong> ${eventLocation}</p>
            </div>
          </div>
          
          <div class="qr-section">
            <h3>Your QR Code</h3>
            <p>Please present this QR code at the event entrance:</p>
            <img src="cid:qr-code" alt="QR Code" style="max-width: 200px; height: auto;">
          </div>
          
          <div class="footer">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>If you have any questions, please contact our support team.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async sendBatchSummaryEmail(userEmail, batchSummary) {
    try {
      const summaryTemplate = this.generateBatchSummaryTemplate(batchSummary);
      
      const mailOptions = {
        from: `"${process.env.EMAIL_FROM_NAME || 'Ticket System'}" <${process.env.SMTP_USER}>`,
        to: userEmail,
        subject: `Ticket Generation Summary - Batch ${batchSummary.batchId}`,
        html: summaryTemplate
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log(`Batch summary email sent successfully to ${userEmail}`);
      return result;
    } catch (error) {
      console.error('Batch summary email error:', error);
      throw new Error(`Failed to send batch summary email: ${error.message}`);
    }
  }

  generateBatchSummaryTemplate(batchSummary) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Batch Summary</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; }
          .summary { background: #fff; padding: 20px; margin: 20px 0; border: 1px solid #ddd; border-radius: 8px; }
          .stats { display: flex; justify-content: space-around; margin: 20px 0; }
          .stat { text-align: center; }
          .success { color: #28a745; }
          .error { color: #dc3545; }
          .pending { color: #ffc107; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📊 Batch Processing Summary</h1>
            <p>Your ticket generation batch has been processed</p>
          </div>
          
          <div class="summary">
            <h2>Batch Details</h2>
            <p><strong>Batch ID:</strong> ${batchSummary.batchId}</p>
            <p><strong>Processed At:</strong> ${new Date().toLocaleString()}</p>
            
            <div class="stats">
              <div class="stat">
                <h3 class="success">${batchSummary.successCount}</h3>
                <p>Successfully Sent</p>
              </div>
              <div class="stat">
                <h3 class="error">${batchSummary.failedCount}</h3>
                <p>Failed</p>
              </div>
              <div class="stat">
                <h3 class="pending">${batchSummary.pendingCount}</h3>
                <p>Pending</p>
              </div>
            </div>
            
            <p><strong>Total Tickets:</strong> ${batchSummary.totalCount}</p>
          </div>
          
          <div class="footer">
            <p>You can view detailed results in your dashboard.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async testConnection() {
    try {
      await this.transporter.verify();
      console.log('Email service connection verified');
      return true;
    } catch (error) {
      console.error('Email service connection failed:', error);
      return false;
    }
  }
}

module.exports = new EmailService(); 