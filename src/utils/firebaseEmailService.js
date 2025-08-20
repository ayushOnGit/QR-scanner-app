const { db } = require('../config/firebase');
const { collection, addDoc, serverTimestamp } = require('firebase/firestore');
const fs = require('fs').promises;
const path = require('path');

class FirebaseEmailService {
  constructor() {
    this.emailCollection = collection(db, 'emails');
  }

  async sendTicketEmail(ticketData, qrCodePath) {
    try {
      // Store email data in Firestore
      const emailData = {
        to: ticketData.email,
        subject: `Your Ticket for ${ticketData.eventDetails?.eventName || 'Event'} - ${ticketData.bookingId}`,
        html: this.generateTicketEmailTemplate(ticketData),
        qrCodePath: qrCodePath,
        ticketId: ticketData._id,
        bookingId: ticketData.bookingId,
        status: 'pending',
        createdAt: serverTimestamp(),
        eventName: ticketData.eventDetails?.eventName || 'Event',
        attendeeName: ticketData.name
      };

      // Add to Firestore
      const docRef = await addDoc(this.emailCollection, emailData);
      
      console.log(`Email data stored in Firestore with ID: ${docRef.id}`);
      console.log(`Email queued for: ${ticketData.email}`);
      
      // For now, we'll simulate email sending
      // In production, you can use Firebase Functions to actually send emails
      return {
        success: true,
        messageId: docRef.id,
        email: ticketData.email
      };
    } catch (error) {
      console.error('Firebase email service error:', error);
      throw new Error(`Failed to queue email for ${ticketData.email}: ${error.message}`);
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
            <p>If you have any questions, please contact the event organizer.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async testConnection() {
    try {
      // Test Firestore connection
      const testDoc = await addDoc(this.emailCollection, {
        test: true,
        timestamp: serverTimestamp()
      });
      
      console.log('Firebase connection test successful');
      return true;
    } catch (error) {
      console.error('Firebase connection test failed:', error);
      console.log('This is expected if Firebase credentials are not configured yet');
      return {
        status: 'demo',
        message: 'Firebase not configured - running in demo mode'
      };
    }
  }

  async getEmailStatus(emailId) {
    try {
      // This would query Firestore for email status
      // For now, return a mock status
      return {
        status: 'queued',
        emailId: emailId
      };
    } catch (error) {
      console.error('Error getting email status:', error);
      throw error;
    }
  }
}

module.exports = new FirebaseEmailService(); 