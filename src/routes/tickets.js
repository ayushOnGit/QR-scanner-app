const express = require('express');
const { body, validationResult } = require('express-validator');
const router = express.Router();
// Authentication removed for simplified access
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');
const User = require('../models/User');
const fileProcessor = require('../utils/fileProcessor');
const qrGenerator = require('../utils/qrGenerator');
const simpleEmailService = require('../utils/simpleEmailService');
const realEmailService = require('../utils/realEmailService');
const path = require('path');
const fs = require('fs');

// Helper function to create or update event
async function createOrUpdateEvent(eventName, eventDate, eventLocation) {
  try {
    let event = await Event.findOne({ eventName });
    
    if (!event) {
      // Create new event
      const eventId = Event.generateEventId();
      event = new Event({
        eventId,
        eventName,
        eventDate: new Date(eventDate),
        eventLocation,
        description: '',
        createdBy: 'system'
      });
      await event.save();
      console.log(`📅 Created new event: ${eventName}`);
    } else {
      // Update existing event's last upload date
      event.lastUploadDate = new Date();
      await event.save();
      console.log(`📅 Updated existing event: ${eventName}`);
    }
    
    return event;
  } catch (error) {
    console.error('Error creating/updating event:', error);
    return null;
  }
}

// Upload and process file to generate tickets
router.post('/upload', 
  fileProcessor.getUploadMiddleware().single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { eventName, eventDate, eventLocation, shouldSendEmails, ticketCategory, quantity } = req.body;
      const shouldSendEmailsBool = shouldSendEmails === 'true' || shouldSendEmails === true;
      const batchId = `BATCH_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      let processedData;
      const fileExtension = path.extname(req.file.originalname).toLowerCase();

      // Process file based on type
      if (fileExtension === '.csv') {
        processedData = await fileProcessor.processCSVFile(req.file.path);
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        processedData = await fileProcessor.processExcelFile(req.file.path);
      } else {
        return res.status(400).json({ error: 'Unsupported file type' });
      }

      // Create or update event
      const event = await createOrUpdateEvent(eventName, eventDate, eventLocation);
      
      // Create tickets for valid data
      const tickets = [];
      const eventDetails = {
        eventName: eventName || 'General Event',
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      };

      for (const rowData of processedData.data) {
        const bookingId = Ticket.generateBookingId();
        
        const ticket = new Ticket({
          bookingId,
          name: rowData.name.trim(),
          email: rowData.email.toLowerCase().trim(),
          phoneNumber: rowData.phoneNumber.trim(),
          ticketCategory: rowData.ticketCategory || ticketCategory || 'General',
          quantity: rowData.quantity || parseInt(quantity) || 1,
          batchId,
          uploadedBy: 'system',
          eventDetails
        });

        tickets.push(ticket);
      }

      // Save all tickets to database
      await Ticket.insertMany(tickets);

      // Clean up uploaded file
      await fileProcessor.cleanupTempFile(req.file.path);

      // Automatically generate QR codes and send emails
      console.log(`📧 Auto-generating QR codes and sending emails for batch: ${batchId}`);
      const emailResults = {
        successCount: 0,
        failedCount: 0,
        errors: []
      };

      // Process each ticket to generate QR code and send email
      for (const ticket of tickets) {
        try {
          console.log(`📧 Processing ticket: ${ticket.bookingId} for ${ticket.name}`);

          // Generate QR code
          const qrResult = await qrGenerator.generateTicketQR(ticket);
          
          // Update ticket with QR code data
          ticket.qrCode = {
            data: qrResult.data,
            imageUrl: qrResult.imageUrl
          };
          ticket.status = 'generated';
          await ticket.save();

          if (shouldSendEmails) {
            // Send email using real email service
            const emailResult = await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
            
            // Mark as sent
            ticket.status = 'sent';
            ticket.emailSent = true;
            ticket.emailSentAt = new Date();
            await ticket.save();

            emailResults.successCount++;
            console.log(`✅ Email sent successfully to: ${ticket.email}`);
          } else {
            // Keep as generated but not sent
            ticket.status = 'generated';
            ticket.emailSent = false;
            await ticket.save();
            console.log(`📧 QR code generated for ${ticket.email} but email not sent`);
          }
        } catch (error) {
          console.error(`❌ Error processing ticket ${ticket.bookingId}:`, error.message);
          
          ticket.status = 'failed';
          ticket.emailError = error.message;
          await ticket.save();

          emailResults.failedCount++;
          emailResults.errors.push({
            bookingId: ticket.bookingId,
            name: ticket.name,
            error: error.message
          });
        }
      }

      res.status(201).json({
        message: shouldSendEmailsBool ? 'File processed and emails sent successfully' : 'File processed successfully - QR codes generated only',
        batchId,
        event: event ? event.displayInfo : null,
        summary: {
          totalRows: processedData.totalRows,
          validTickets: processedData.validRows,
          invalidRows: processedData.invalidRows,
          errors: processedData.errors,
          emailsSent: shouldSendEmailsBool
        },
        emailResults: emailResults,
        tickets: tickets.map(ticket => ticket.displayInfo)
      });

    } catch (error) {
      console.error('File upload error:', error);
      
      // Clean up file if it exists
      if (req.file) {
        await fileProcessor.cleanupTempFile(req.file.path);
      }

      res.status(500).json({ 
        error: 'Failed to process file',
        details: error.message 
      });
    }
  }
);

// Generate QR codes and send emails for a batch
router.post('/generate/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const tickets = await Ticket.getByBatch(batchId);

    if (tickets.length === 0) {
      return res.status(404).json({ error: 'No tickets found for this batch' });
    }

    const results = {
      successCount: 0,
      failedCount: 0,
      pendingCount: 0,
      errors: []
    };

    // Process each ticket
    for (const ticket of tickets) {
      try {
        // Generate QR code
        const qrResult = await qrGenerator.generateTicketQR(ticket);
        
        // Update ticket with QR code data
        ticket.qrCode.data = qrResult.data;
        ticket.qrCode.imageUrl = qrResult.imageUrl;
        ticket.status = 'generated';
        await ticket.save();

        // Send email
        await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
        
        // Mark as sent
        ticket.status = 'sent';
        ticket.emailSent = true;
        ticket.emailSentAt = new Date();
        await ticket.save();

        results.successCount++;
      } catch (error) {
        console.error(`Error processing ticket ${ticket.bookingId}:`, error);
        
        ticket.status = 'failed';
        ticket.emailError = error.message;
        await ticket.save();

        results.failedCount++;
        results.errors.push({
          bookingId: ticket.bookingId,
          error: error.message
        });
      }
    }

    // Send batch summary email to user
    try {
      await emailService.sendBatchSummaryEmail(req.user.email, {
        batchId,
        successCount: results.successCount,
        failedCount: results.failedCount,
        pendingCount: results.pendingCount,
        totalCount: tickets.length
      });
    } catch (error) {
      console.error('Failed to send batch summary email:', error);
    }

    res.json({
      message: 'Ticket generation completed',
      batchId,
      results
    });

  } catch (error) {
    console.error('Ticket generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate tickets',
      details: error.message 
    });
  }
});

// Get all tickets for a user
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, status, batchId } = req.query;
    const skip = (page - 1) * limit;

    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (batchId) {
      query.batchId = batchId;
    }

    const tickets = await Ticket.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Ticket.countDocuments(query);

    res.json({
      tickets: tickets.map(ticket => ticket.displayInfo),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({ error: 'Failed to fetch tickets' });
  }
});

// Get ticket statistics for dashboard
router.get('/stats', async (req, res) => {
  try {
    const stats = await Ticket.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          generated: {
            $sum: { $cond: [{ $eq: ['$status', 'generated'] }, 1, 0] }
          },
          sent: {
            $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] }
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
          }
        }
      }
    ]);

    const result = stats[0] || {
      total: 0,
      pending: 0,
      generated: 0,
      sent: 0,
      failed: 0
    };

    res.json({
      total: result.total,
      pending: result.pending,
      generated: result.generated,
      sent: result.sent,
      failed: result.failed
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// Get specific ticket
router.get('/:ticketId', async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.ticketId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json({ ticket: ticket.displayInfo });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({ error: 'Failed to fetch ticket' });
  }
});

// Get batch summary
router.get('/batch/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const tickets = await Ticket.getByBatch(batchId);

    if (tickets.length === 0) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    const summary = {
      batchId,
      totalTickets: tickets.length,
      statusCounts: {
        pending: tickets.filter(t => t.status === 'pending').length,
        generated: tickets.filter(t => t.status === 'generated').length,
        sent: tickets.filter(t => t.status === 'sent').length,
        failed: tickets.filter(t => t.status === 'failed').length
      },
      tickets: tickets.map(ticket => ticket.displayInfo)
    };

    res.json(summary);
  } catch (error) {
    console.error('Get batch summary error:', error);
    res.status(500).json({ error: 'Failed to fetch batch summary' });
  }
});

// Retry failed tickets
router.post('/retry/:batchId', async (req, res) => {
  try {
    const { batchId } = req.params;
    const failedTickets = await Ticket.find({
      batchId,
      status: 'failed'
    });

    if (failedTickets.length === 0) {
      return res.status(404).json({ error: 'No failed tickets found for this batch' });
    }

    const results = {
      successCount: 0,
      failedCount: 0,
      errors: []
    };

    for (const ticket of failedTickets) {
      try {
        // Generate QR code if not already generated
        if (!ticket.qrCode.data) {
          const qrResult = await qrGenerator.generateTicketQR(ticket);
          ticket.qrCode.data = qrResult.data;
          ticket.qrCode.imageUrl = qrResult.imageUrl;
        }

        // Send email
        const qrFilePath = path.join(__dirname, '../../uploads/qr-codes', 
          `ticket_${ticket.bookingId}_${Date.now()}.png`);
        
        await realEmailService.sendTicketEmail(ticket, qrFilePath);
        
        ticket.status = 'sent';
        ticket.emailSent = true;
        ticket.emailSentAt = new Date();
        ticket.emailError = null;
        await ticket.save();

        results.successCount++;
      } catch (error) {
        console.error(`Error retrying ticket ${ticket.bookingId}:`, error);
        
        ticket.status = 'failed';
        ticket.emailError = error.message;
        await ticket.save();

        results.failedCount++;
        results.errors.push({
          bookingId: ticket.bookingId,
          error: error.message
        });
      }
    }

    res.json({
      message: 'Retry completed',
      batchId,
      results
    });

  } catch (error) {
    console.error('Retry tickets error:', error);
    res.status(500).json({ 
      error: 'Failed to retry tickets',
      details: error.message 
    });
  }
});

// Delete ticket
router.delete('/:ticketId', async (req, res) => {
  try {
    const ticket = await Ticket.findOneAndDelete({
      _id: req.params.ticketId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Clean up QR code file if exists
    if (ticket.qrCode.imageUrl) {
      const qrFilePath = path.join(__dirname, '../..', ticket.qrCode.imageUrl);
      await qrGenerator.deleteQRFile(qrFilePath);
    }

    res.json({ message: 'Ticket deleted successfully' });
  } catch (error) {
    console.error('Delete ticket error:', error);
    res.status(500).json({ error: 'Failed to delete ticket' });
  }
});

// Get QR code image
router.get('/:ticketId/qr', async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.ticketId
    });

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    if (!ticket.qrCode.imageUrl) {
      return res.status(404).json({ error: 'QR code not generated' });
    }

    const qrFilePath = path.join(__dirname, '../..', ticket.qrCode.imageUrl);
    res.sendFile(qrFilePath);
  } catch (error) {
    console.error('Get QR code error:', error);
    res.status(500).json({ error: 'Failed to fetch QR code' });
  }
});

// Test email configuration
router.get('/test/email', async (req, res) => {
  try {
    const testResult = await realEmailService.testConnection();
    res.json({ 
      message: 'Real email service test',
      result: testResult 
    });
  } catch (error) {
    console.error('Simple email test error:', error);
    res.status(500).json({ 
      error: 'Simple email configuration failed',
      details: error.message 
    });
  }
});

// Get all emails (for debugging)
router.get('/emails', async (req, res) => {
  try {
    const emails = await realEmailService.getAllEmails();
    res.json({ 
      message: 'Email log retrieved',
      emails: emails 
    });
  } catch (error) {
    console.error('Get emails error:', error);
    res.status(500).json({ 
      error: 'Failed to get emails',
      details: error.message 
    });
  }
});

// Send test email directly
router.post('/send-test-email', async (req, res) => {
  try {
    const { email, name, phoneNumber, eventDetails } = req.body;
    
    if (!email || !name) {
      return res.status(400).json({ 
        error: 'Email and name are required' 
      });
    }

    // Create a mock ticket for testing
    const testTicket = {
      _id: 'test_' + Date.now(),
      bookingId: 'TEST' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      name: name,
      email: email,
      phoneNumber: phoneNumber || '1234567890',
      eventDetails: eventDetails || {
        eventName: 'Test Event',
        eventDate: new Date().toISOString(),
        eventLocation: 'Test Venue'
      },
      status: 'pending'
    };

    // Generate QR code
    const qrResult = await qrGenerator.generateQRCode(testTicket.bookingId);
    
    // Send email
    const emailResult = await simpleEmailService.sendTicketEmail(testTicket, qrResult.filePath);
    
    res.json({ 
      message: 'Test email sent successfully',
      ticket: testTicket,
      emailResult: emailResult,
      qrCodePath: qrResult.filePath
    });
  } catch (error) {
    console.error('Send test email error:', error);
    res.status(500).json({ 
      error: 'Failed to send test email',
      details: error.message 
    });
  }
});

// Resend email for a specific ticket
router.post('/:ticketId/resend-email', async (req, res) => {
  try {
    const { ticketId } = req.params;
    
    if (!ticketId || ticketId === 'undefined') {
      return res.status(400).json({ 
        error: 'Valid ticket ID is required' 
      });
    }

    // Find the ticket in the database by bookingId (since frontend sends bookingId)
    const ticket = await Ticket.findOne({ bookingId: ticketId });
    
    if (!ticket) {
      return res.status(404).json({ 
        error: 'Ticket not found' 
      });
    }

    console.log(`📧 Resending email for ticket: ${ticket.bookingId}`);

    // Generate or regenerate QR code
    let qrResult;
    if (ticket.qrCode && ticket.qrCode.imageUrl) {
      // Use existing QR code
      const qrFilePath = path.join(__dirname, '../..', ticket.qrCode.imageUrl);
      qrResult = {
        filePath: qrFilePath,
        imageUrl: ticket.qrCode.imageUrl
      };
    } else {
      // Generate new QR code
      qrResult = await qrGenerator.generateTicketQR(ticket);
      ticket.qrCode = {
        data: qrResult.data,
        imageUrl: qrResult.imageUrl
      };
      await ticket.save();
    }

    // Send email using real email service
    const emailResult = await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
    
    // Update ticket status
    ticket.emailSent = true;
    ticket.emailSentAt = new Date();
    ticket.status = 'sent';
    await ticket.save();

    res.json({ 
      message: 'Email resent successfully',
      ticket: {
        bookingId: ticket.bookingId,
        name: ticket.name,
        email: ticket.email,
        status: ticket.status
      },
      emailResult: emailResult,
      qrCodePath: qrResult.filePath
    });
  } catch (error) {
    console.error('Resend email error:', error);
    res.status(500).json({ 
      error: 'Failed to resend email',
      details: error.message 
    });
  }
});

// Generate QR codes and send emails for a batch
router.post('/batch/:batchId/generate', async (req, res) => {
  try {
    const { batchId } = req.params;
    const tickets = await Ticket.find({ batchId: batchId });

    if (tickets.length === 0) {
      return res.status(404).json({ 
        error: 'No tickets found for this batch' 
      });
    }

    console.log(`📧 Generating QR codes and sending emails for batch: ${batchId}`);
    console.log(`📋 Found ${tickets.length} tickets`);

    const results = {
      successCount: 0,
      failedCount: 0,
      errors: []
    };

    // Process each ticket
    for (const ticket of tickets) {
      try {
        console.log(`📧 Processing ticket: ${ticket.bookingId} for ${ticket.name}`);

        // Generate QR code
        const qrResult = await qrGenerator.generateTicketQR(ticket);
        
        // Update ticket with QR code data
        ticket.qrCode = {
          data: qrResult.data,
          imageUrl: qrResult.imageUrl
        };
        ticket.status = 'generated';
        await ticket.save();

        // Send email
        const emailResult = await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
        
        // Mark as sent
        ticket.status = 'sent';
        ticket.emailSent = true;
        ticket.emailSentAt = new Date();
        await ticket.save();

        results.successCount++;
        console.log(`✅ Email sent successfully to: ${ticket.email}`);
      } catch (error) {
        console.error(`❌ Error processing ticket ${ticket.bookingId}:`, error.message);
        
        ticket.status = 'failed';
        ticket.emailError = error.message;
        await ticket.save();

        results.failedCount++;
        results.errors.push({
          bookingId: ticket.bookingId,
          name: ticket.name,
          error: error.message
        });
      }
    }

    res.json({
      message: 'Batch processing completed',
      batchId,
      results
    });

  } catch (error) {
    console.error('Batch generation error:', error);
    res.status(500).json({ 
      error: 'Failed to process batch',
      details: error.message 
    });
  }
});

// Incremental upload - only process new entries
router.post('/upload-incremental', 
  fileProcessor.getUploadMiddleware().single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { eventName, eventDate, eventLocation } = req.body;
      const batchId = `BATCH_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      let processedData;
      const fileExtension = path.extname(req.file.originalname).toLowerCase();

      // Process file based on type
      if (fileExtension === '.csv') {
        processedData = await fileProcessor.processCSVFile(req.file.path);
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        processedData = await fileProcessor.processExcelFile(req.file.path);
      } else {
        return res.status(400).json({ error: 'Unsupported file type' });
      }

      const eventDetails = {
        eventName: eventName || 'General Event',
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      };

      // Check for existing tickets by email
      const existingEmails = await Ticket.find({
        email: { $in: processedData.data.map(row => row.email.toLowerCase().trim()) }
      }).select('email name');

      const existingEmailSet = new Set(existingEmails.map(ticket => ticket.email));
      
      // Separate new and existing entries
      const newEntries = [];
      const existingEntries = [];
      const duplicateEntries = [];

      for (const rowData of processedData.data) {
        const email = rowData.email.toLowerCase().trim();
        const existingTicket = existingEmails.find(ticket => ticket.email === email);
        
        if (existingTicket) {
          if (existingTicket.name.toLowerCase().trim() === rowData.name.toLowerCase().trim()) {
            existingEntries.push({
              email: email,
              name: rowData.name,
              existingBookingId: existingTicket.bookingId
            });
          } else {
            duplicateEntries.push({
              email: email,
              name: rowData.name,
              existingName: existingTicket.name,
              reason: 'Email exists but name differs'
            });
          }
        } else {
          newEntries.push(rowData);
        }
      }

      // Create tickets only for new entries
      const newTickets = [];
      for (const rowData of newEntries) {
        const bookingId = Ticket.generateBookingId();
        
        const ticket = new Ticket({
          bookingId,
          name: rowData.name.trim(),
          email: rowData.email.toLowerCase().trim(),
          phoneNumber: rowData.phoneNumber.trim(),
          batchId,
          uploadedBy: 'system',
          eventDetails
        });

        newTickets.push(ticket);
      }

      // Save only new tickets to database
      if (newTickets.length > 0) {
        await Ticket.insertMany(newTickets);
      }

      // Clean up uploaded file
      await fileProcessor.cleanupTempFile(req.file.path);

      // Process new tickets (generate QR codes and send emails)
      const emailResults = {
        successCount: 0,
        failedCount: 0,
        errors: []
      };

      for (const ticket of newTickets) {
        try {
          console.log(`📧 Processing new ticket: ${ticket.bookingId} for ${ticket.name}`);

          // Generate QR code
          const qrResult = await qrGenerator.generateTicketQR(ticket);
          
          // Update ticket with QR code data
          ticket.qrCode = {
            data: qrResult.data,
            imageUrl: qrResult.imageUrl
          };
          ticket.status = 'generated';
          await ticket.save();

          // Send email using real email service
          const emailResult = await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
          
          // Mark as sent
          ticket.status = 'sent';
          ticket.emailSent = true;
          ticket.emailSentAt = new Date();
          await ticket.save();

          emailResults.successCount++;
          console.log(`✅ Email sent successfully to: ${ticket.email}`);
        } catch (error) {
          console.error(`❌ Error processing ticket ${ticket.bookingId}:`, error.message);
          
          ticket.status = 'failed';
          ticket.emailError = error.message;
          await ticket.save();

          emailResults.failedCount++;
          emailResults.errors.push({
            bookingId: ticket.bookingId,
            name: ticket.name,
            error: error.message
          });
        }
      }

      res.status(201).json({
        message: 'Incremental upload processed successfully',
        batchId,
        summary: {
          totalRows: processedData.totalRows,
          newTickets: newTickets.length,
          existingTickets: existingEntries.length,
          duplicateEntries: duplicateEntries.length,
          invalidRows: processedData.invalidRows,
          errors: processedData.errors
        },
        details: {
          newTickets: newTickets.map(ticket => ticket.displayInfo),
          existingTickets: existingEntries,
          duplicateEntries: duplicateEntries
        },
        emailResults: emailResults
      });

    } catch (error) {
      console.error('Incremental upload error:', error);
      
      // Clean up file if it exists
      if (req.file) {
        await fileProcessor.cleanupTempFile(req.file.path);
      }

      res.status(500).json({ 
        error: 'Failed to process incremental upload',
        details: error.message 
      });
    }
  }
);

// Selective upload - process only selected entries
router.post('/upload-selective', 
  fileProcessor.getUploadMiddleware().single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { eventName, eventDate, eventLocation, selectedEntries, shouldSendEmails, ticketCategory, quantity } = req.body;
      const shouldSendEmailsBool = shouldSendEmails === 'true' || shouldSendEmails === true;
      const batchId = `BATCH_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      let processedData;
      const fileExtension = path.extname(req.file.originalname).toLowerCase();

      // Process file based on type
      if (fileExtension === '.csv') {
        processedData = await fileProcessor.processCSVFile(req.file.path);
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        processedData = await fileProcessor.processExcelFile(req.file.path);
      } else {
        return res.status(400).json({ error: 'Unsupported file type' });
      }

      const eventDetails = {
        eventName: eventName || 'General Event',
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      };

      // Check for existing tickets by email
      const existingEmails = await Ticket.find({
        email: { $in: processedData.data.map(row => row.email.toLowerCase().trim()) }
      }).select('email name bookingId status');

      // Categorize entries
      const categorizedData = {
        newEntries: [],
        existingEntries: [],
        duplicateEntries: []
      };

      for (const rowData of processedData.data) {
        const email = rowData.email.toLowerCase().trim();
        const existingTicket = existingEmails.find(ticket => ticket.email === email);
        
        if (existingTicket) {
          if (existingTicket.name.toLowerCase().trim() === rowData.name.toLowerCase().trim()) {
            categorizedData.existingEntries.push({
              ...rowData,
              existingBookingId: existingTicket.bookingId,
              existingStatus: existingTicket.status
            });
          } else {
            categorizedData.duplicateEntries.push({
              ...rowData,
              existingName: existingTicket.name,
              existingBookingId: existingTicket.bookingId,
              reason: 'Email exists but name differs'
            });
          }
        } else {
          categorizedData.newEntries.push(rowData);
        }
      }

      // Parse selected entries from frontend
      const selectedIndices = JSON.parse(selectedEntries || '{}');
      
      // Get selected entries based on indices
      const selectedNewEntries = Array.from(selectedIndices.newEntries || []).map(index => 
        categorizedData.newEntries[index]
      ).filter(Boolean);
      
      const selectedExistingEntries = Array.from(selectedIndices.existingEntries || []).map(index => 
        categorizedData.existingEntries[index]
      ).filter(Boolean);
      
      const selectedDuplicateEntries = Array.from(selectedIndices.duplicateEntries || []).map(index => 
        categorizedData.duplicateEntries[index]
      ).filter(Boolean);
      
      const selectedFileDuplicates = Array.from(selectedIndices.fileDuplicates || []).map(index => 
        categorizedData.fileDuplicates[index]
      ).filter(Boolean);

      // Create tickets for selected new entries
      const newTickets = [];
      for (const rowData of selectedNewEntries) {
        const bookingId = Ticket.generateBookingId();
        
        const ticket = new Ticket({
          bookingId,
          name: rowData.name.trim(),
          email: rowData.email.toLowerCase().trim(),
          phoneNumber: rowData.phoneNumber.trim(),
          ticketCategory: rowData.ticketCategory || ticketCategory || 'General',
          quantity: rowData.quantity || parseInt(quantity) || 1,
          batchId,
          uploadedBy: 'system',
          eventDetails
        });

        newTickets.push(ticket);
      }

      // Save selected new tickets to database
      if (newTickets.length > 0) {
        await Ticket.insertMany(newTickets);
      }

      // Clean up uploaded file
      await fileProcessor.cleanupTempFile(req.file.path);

      // Create or update event if event details are provided
      let event = null;
      if (eventDetails && eventDetails.eventName) {
        event = await createOrUpdateEvent(
          eventDetails.eventName,
          eventDetails.eventDate,
          eventDetails.eventLocation
        );
      }

      // Process selected tickets (generate QR codes and send emails)
      const emailResults = {
        successCount: 0,
        failedCount: 0,
        errors: []
      };

      for (const ticket of newTickets) {
        try {
          console.log(`📧 Processing selected ticket: ${ticket.bookingId} for ${ticket.name}`);

          // Generate QR code
          const qrResult = await qrGenerator.generateTicketQR(ticket);
          
          // Update ticket with QR code data
          ticket.qrCode = {
            data: qrResult.data,
            imageUrl: qrResult.imageUrl
          };
          ticket.status = 'generated';
          await ticket.save();

          if (shouldSendEmails) {
            // Send email using real email service
            const emailResult = await realEmailService.sendTicketEmail(ticket, qrResult.filePath);
            
            // Mark as sent
            ticket.status = 'sent';
            ticket.emailSent = true;
            ticket.emailSentAt = new Date();
            await ticket.save();

            emailResults.successCount++;
            console.log(`✅ Email sent successfully to: ${ticket.email}`);
          } else {
            // Keep as generated but not sent
            ticket.status = 'generated';
            ticket.emailSent = false;
            await ticket.save();
            console.log(`📧 QR code generated for ${ticket.email} but email not sent`);
          }
        } catch (error) {
          console.error(`❌ Error processing ticket ${ticket.bookingId}:`, error.message);
          
          ticket.status = 'failed';
          ticket.emailError = error.message;
          await ticket.save();

          emailResults.failedCount++;
          emailResults.errors.push({
            bookingId: ticket.bookingId,
            name: ticket.name,
            error: error.message
          });
        }
      }

      res.status(201).json({
        message: shouldSendEmailsBool ? 'Selective upload processed successfully with emails sent' : 'Selective upload processed successfully - QR codes generated only',
        batchId,
        event: event ? event.displayInfo : null,
        summary: {
          totalRows: processedData.totalRows,
          selectedNewEntries: selectedNewEntries.length,
          selectedExistingEntries: selectedExistingEntries.length,
          selectedDuplicateEntries: selectedDuplicateEntries.length,
          selectedFileDuplicates: selectedFileDuplicates.length,
          totalSelected: selectedNewEntries.length + selectedExistingEntries.length + selectedDuplicateEntries.length + selectedFileDuplicates.length,
          invalidRows: processedData.invalidRows,
          errors: processedData.errors,
          emailsSent: shouldSendEmailsBool
        },
        details: {
          selectedNewEntries: selectedNewEntries,
          selectedExistingEntries: selectedExistingEntries,
          selectedDuplicateEntries: selectedDuplicateEntries,
          selectedFileDuplicates: selectedFileDuplicates,
          newTickets: newTickets.map(ticket => ticket.displayInfo)
        },
        emailResults: emailResults
      });

    } catch (error) {
      console.error('Selective upload error:', error);
      
      // Clean up file if it exists
      if (req.file) {
        await fileProcessor.cleanupTempFile(req.file.path);
      }

      res.status(500).json({ 
        error: 'Failed to process selective upload',
        details: error.message 
      });
    }
  }
);

// Check for existing tickets by email addresses
router.post('/check-existing', async (req, res) => {
  try {
    const { emails } = req.body;
    
    if (!emails || !Array.isArray(emails)) {
      return res.status(400).json({ 
        error: 'Emails array is required' 
      });
    }

    // Normalize emails
    const normalizedEmails = emails.map(email => email.toLowerCase().trim());
    
    // Find existing tickets
    const existingTickets = await Ticket.find({
      email: { $in: normalizedEmails }
    }).select('email name bookingId status createdAt');

    // Create response mapping
    const emailStatus = {};
    normalizedEmails.forEach(email => {
      const existing = existingTickets.find(ticket => ticket.email === email);
      emailStatus[email] = existing ? {
        exists: true,
        bookingId: existing.bookingId,
        name: existing.name,
        status: existing.status,
        createdAt: existing.createdAt
      } : {
        exists: false
      };
    });

    res.json({
      message: 'Email status check completed',
      totalEmails: normalizedEmails.length,
      existingCount: existingTickets.length,
      newCount: normalizedEmails.length - existingTickets.length,
      emailStatus: emailStatus
    });

  } catch (error) {
    console.error('Check existing tickets error:', error);
    res.status(500).json({ 
      error: 'Failed to check existing tickets',
      details: error.message 
    });
  }
});

// Preview file contents before processing
router.post('/preview', 
  fileProcessor.getUploadMiddleware().single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { eventName, eventDate, eventLocation } = req.body;
      let processedData;
      const fileExtension = path.extname(req.file.originalname).toLowerCase();

      // Process file based on type
      if (fileExtension === '.csv') {
        processedData = await fileProcessor.processCSVFile(req.file.path);
      } else if (fileExtension === '.xlsx' || fileExtension === '.xls') {
        processedData = await fileProcessor.processExcelFile(req.file.path);
      } else {
        return res.status(400).json({ error: 'Unsupported file type' });
      }

      const eventDetails = {
        eventName: eventName || 'General Event',
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      };

      // Check for existing tickets by email (for incremental preview)
      const existingEmails = await Ticket.find({
        email: { $in: processedData.data.map(row => row.email.toLowerCase().trim()) }
      }).select('email name bookingId status');

      // First, filter out duplicates within the uploaded file itself
      const uniqueEntries = [];
      const seenEmails = new Set();
      const fileDuplicates = [];

      for (const rowData of processedData.data) {
        const email = rowData.email.toLowerCase().trim();
        
        if (seenEmails.has(email)) {
          // This is a duplicate within the file
          fileDuplicates.push({
            ...rowData,
            reason: 'Duplicate email within uploaded file'
          });
        } else {
          seenEmails.add(email);
          uniqueEntries.push(rowData);
        }
      }

      // Now categorize the unique entries
      const previewData = {
        newEntries: [],
        existingEntries: [],
        duplicateEntries: []
      };

      for (const rowData of uniqueEntries) {
        const email = rowData.email.toLowerCase().trim();
        const existingTicket = existingEmails.find(ticket => ticket.email === email);
        
        if (existingTicket) {
          if (existingTicket.name.toLowerCase().trim() === rowData.name.toLowerCase().trim()) {
            previewData.existingEntries.push({
              ...rowData,
              existingBookingId: existingTicket.bookingId,
              existingStatus: existingTicket.status
            });
          } else {
            previewData.duplicateEntries.push({
              ...rowData,
              existingName: existingTicket.name,
              existingBookingId: existingTicket.bookingId,
              reason: 'Email exists but name differs'
            });
          }
        } else {
          previewData.newEntries.push(rowData);
        }
      }

      // Clean up uploaded file
      await fileProcessor.cleanupTempFile(req.file.path);

      res.json({
        message: 'File preview generated successfully',
        eventDetails,
        summary: {
          totalRows: processedData.totalRows,
          validRows: processedData.validRows,
          invalidRows: processedData.invalidRows,
          uniqueEntries: uniqueEntries.length,
          fileDuplicates: fileDuplicates.length,
          newEntries: previewData.newEntries.length,
          existingEntries: previewData.existingEntries.length,
          duplicateEntries: previewData.duplicateEntries.length
        },
        data: {
          newEntries: previewData.newEntries,
          existingEntries: previewData.existingEntries,
          duplicateEntries: previewData.duplicateEntries,
          fileDuplicates: fileDuplicates,
          invalidRows: processedData.errors
        },
        fileInfo: {
          originalName: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype
        }
      });

    } catch (error) {
      console.error('File preview error:', error);
      
      // Clean up file if it exists
      if (req.file) {
        await fileProcessor.cleanupTempFile(req.file.path);
      }

      res.status(500).json({ 
        error: 'Failed to preview file',
        details: error.message 
      });
    }
  }
);

// Add: Verify ticket by bookingId (for scanner apps)
router.get('/verify/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;
    const ticket = await Ticket.findOne({ bookingId });
    if (!ticket) {
      return res.status(404).json({ valid: false, reason: 'NOT_FOUND' });
    }
    return res.json({
      valid: ticket.status === 'sent' || ticket.status === 'generated',
      bookingId: ticket.bookingId,
      name: ticket.name,
      email: ticket.email,
      ticketCategory: ticket.ticketCategory,
      quantity: ticket.quantity,
      checkedIn: ticket.checkedIn,
      event: ticket.eventDetails,
      status: ticket.status
    });
  } catch (err) {
    return res.status(500).json({ valid: false, reason: 'SERVER_ERROR', message: err.message });
  }
});

// Add: Check-in ticket by bookingId (idempotent)
router.post('/checkin/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { operator = 'scanner' } = req.body || {};

    const ticket = await Ticket.findOne({ bookingId });
    if (!ticket) {
      return res.status(404).json({ success: false, reason: 'NOT_FOUND' });
    }

    if (ticket.checkedIn) {
      return res.json({
        success: true,
        alreadyCheckedIn: true,
        checkedInAt: ticket.checkedInAt,
        bookingId: ticket.bookingId
      });
    }

    ticket.checkedIn = true;
    ticket.checkedInAt = new Date();
    ticket.checkedInBy = operator;
    await ticket.save();

    return res.json({
      success: true,
      bookingId: ticket.bookingId,
      checkedInAt: ticket.checkedInAt,
      operator: ticket.checkedInBy
    });
  } catch (err) {
    return res.status(500).json({ success: false, reason: 'SERVER_ERROR', message: err.message });
  }
});

module.exports = router; 