const express = require('express');
const router = express.Router();
const qrGenerator = require('../utils/qrGenerator');
const Ticket = require('../models/Ticket');
const Event = require('../models/Event');
const path = require('path');
const fs = require('fs').promises;

// Generate QR code for a specific ticket
router.post('/generate', async (req, res) => {
  try {
    const { bookingId, ticketData } = req.body;

    if (!bookingId && !ticketData) {
      return res.status(400).json({ 
        error: 'Missing required data', 
        message: 'Either bookingId or ticketData must be provided' 
      });
    }

    let ticket;
    if (bookingId) {
      // Find existing ticket by booking ID
      ticket = await Ticket.findOne({ bookingId });
      if (!ticket) {
        return res.status(404).json({ 
          error: 'Ticket not found', 
          message: `No ticket found with booking ID: ${bookingId}` 
        });
      }
    } else {
      // Use provided ticket data
      ticket = ticketData;
    }

    // Generate QR code
    const qrResult = await qrGenerator.generateTicketQR(ticket);

    // Return QR code information and image URL
    res.json({
      success: true,
      message: 'QR code generated successfully',
      data: {
        bookingId: ticket.bookingId,
        qrCodeUrl: qrResult.imageUrl,
        qrCodeData: qrResult.data,
        ticketInfo: {
          name: ticket.name,
          email: ticket.email,
          phoneNumber: ticket.phoneNumber,
          ticketCategory: ticket.ticketCategory,
          quantity: ticket.quantity,
          eventName: ticket.eventDetails?.eventName,
          eventDate: ticket.eventDetails?.eventDate,
          eventLocation: ticket.eventDetails?.eventLocation,
          batchId: ticket.batchId,
          uploadedBy: ticket.uploadedBy,
          createdAt: ticket.createdAt
        }
      }
    });

  } catch (error) {
    console.error('QR generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate QR code', 
      message: error.message 
    });
  }
});

// Get QR code information for a specific ticket
router.get('/ticket/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;

    const ticket = await Ticket.findOne({ bookingId });
    if (!ticket) {
      return res.status(404).json({ 
        error: 'Ticket not found', 
        message: `No ticket found with booking ID: ${bookingId}` 
      });
    }

    // Check if QR code file exists
    const qrFileName = `ticket_${bookingId}_`;
    const qrDir = path.join(__dirname, '../../uploads/qr-codes');
    const files = await fs.readdir(qrDir);
    const qrFile = files.find(file => file.startsWith(qrFileName));

    let qrCodeUrl = null;
    if (qrFile) {
      qrCodeUrl = `/uploads/qr-codes/${qrFile}`;
    }

    res.json({
      success: true,
      data: {
        bookingId: ticket.bookingId,
        qrCodeUrl: qrCodeUrl,
        ticketInfo: {
          name: ticket.name,
          email: ticket.email,
          phoneNumber: ticket.phoneNumber,
          ticketCategory: ticket.ticketCategory,
          quantity: ticket.quantity,
          eventName: ticket.eventDetails?.eventName,
          eventDate: ticket.eventDetails?.eventDate,
          eventLocation: ticket.eventDetails?.eventLocation,
          batchId: ticket.batchId,
          uploadedBy: ticket.uploadedBy,
          createdAt: ticket.createdAt
        }
      }
    });

  } catch (error) {
    console.error('Ticket info retrieval error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve ticket information', 
      message: error.message 
    });
  }
});

// Get all QR codes for a specific event
router.get('/event/:eventName', async (req, res) => {
  try {
    const { eventName } = req.params;

    const tickets = await Ticket.find({ 
      'eventDetails.eventName': eventName 
    }).sort({ createdAt: -1 });

    if (tickets.length === 0) {
      return res.status(404).json({ 
        error: 'No tickets found', 
        message: `No tickets found for event: ${eventName}` 
      });
    }

    // Get QR code URLs for each ticket
    const qrDir = path.join(__dirname, '../../uploads/qr-codes');
    const files = await fs.readdir(qrDir);

    const ticketsWithQR = tickets.map(ticket => {
      const qrFileName = `ticket_${ticket.bookingId}_`;
      const qrFile = files.find(file => file.startsWith(qrFileName));
      
      return {
        bookingId: ticket.bookingId,
        qrCodeUrl: qrFile ? `/uploads/qr-codes/${qrFile}` : null,
        ticketInfo: {
          name: ticket.name,
          email: ticket.email,
          phoneNumber: ticket.phoneNumber,
          ticketCategory: ticket.ticketCategory,
          quantity: ticket.quantity,
          eventName: ticket.eventDetails?.eventName,
          eventDate: ticket.eventDetails?.eventDate,
          eventLocation: ticket.eventDetails?.eventLocation,
          batchId: ticket.batchId,
          uploadedBy: ticket.uploadedBy,
          createdAt: ticket.createdAt
        }
      };
    });

    res.json({
      success: true,
      count: ticketsWithQR.length,
      eventName: eventName,
      data: ticketsWithQR
    });

  } catch (error) {
    console.error('Event tickets retrieval error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve event tickets', 
      message: error.message 
    });
  }
});

// Get QR code statistics
router.get('/stats', async (req, res) => {
  try {
    const totalTickets = await Ticket.countDocuments();
    const totalEvents = await Event.countDocuments();
    
    // Count QR code files
    const qrDir = path.join(__dirname, '../../uploads/qr-codes');
    const qrFiles = await fs.readdir(qrDir);
    const qrCount = qrFiles.filter(file => file.endsWith('.png')).length;

    // Get recent tickets
    const recentTickets = await Ticket.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .select('bookingId name email eventDetails createdAt');

    res.json({
      success: true,
      stats: {
        totalTickets,
        totalEvents,
        totalQRCodes: qrCount,
        recentTickets: recentTickets.map(ticket => ({
          bookingId: ticket.bookingId,
          name: ticket.name,
          email: ticket.email,
          eventName: ticket.eventDetails?.eventName,
          createdAt: ticket.createdAt
        }))
      }
    });

  } catch (error) {
    console.error('Stats retrieval error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve statistics', 
      message: error.message 
    });
  }
});

// Generate QR code for a new booking (without saving to database)
router.post('/generate-new', async (req, res) => {
  try {
    const { name, email, phoneNumber, ticketCategory, quantity, eventName, eventDate, eventLocation } = req.body;

    if (!name || !email || !eventName) {
      return res.status(400).json({ 
        error: 'Missing required fields', 
        message: 'Name, email, and event name are required' 
      });
    }

    // Create temporary ticket data
    const tempTicket = {
      bookingId: `TEMP_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      name,
      email,
      phoneNumber: phoneNumber || '',
      ticketCategory: ticketCategory || 'General',
      quantity: quantity || 1,
      eventDetails: {
        eventName,
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      }
    };

    // Generate QR code
    const qrResult = await qrGenerator.generateTicketQR(tempTicket);

    res.json({
      success: true,
      message: 'QR code generated successfully for new booking',
      data: {
        bookingId: tempTicket.bookingId,
        qrCodeUrl: qrResult.imageUrl,
        qrCodeData: qrResult.data,
        ticketInfo: {
          name: tempTicket.name,
          email: tempTicket.email,
          phoneNumber: tempTicket.phoneNumber,
          ticketCategory: tempTicket.ticketCategory,
          quantity: tempTicket.quantity,
          eventName: tempTicket.eventDetails.eventName,
          eventDate: tempTicket.eventDetails.eventDate,
          eventLocation: tempTicket.eventDetails.eventLocation
        }
      }
    });

  } catch (error) {
    console.error('New QR generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate QR code', 
      message: error.message 
    });
  }
});

// Payment confirmation webhook - generates QR code when payment is confirmed
router.post('/payment-confirmation', async (req, res) => {
  try {
    const { 
      paymentId, 
      bookingId, 
      paymentStatus, 
      amount, 
      currency = 'USD',
      paymentMethod,
      transactionId,
      customerDetails,
      eventDetails 
    } = req.body;

    // Validate required fields
    if (!paymentId || !paymentStatus) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'paymentId and paymentStatus are required'
      });
    }

    // Check if payment is confirmed
    if (paymentStatus !== 'confirmed' && paymentStatus !== 'completed' && paymentStatus !== 'successful') {
      return res.status(200).json({
        success: true,
        message: 'Payment not confirmed yet',
        paymentId,
        paymentStatus,
        action: 'no_action_required'
      });
    }

    let ticket;
    let isNewTicket = false;

    // If bookingId is provided, find existing ticket
    if (bookingId) {
      ticket = await Ticket.findOne({ bookingId });
      if (!ticket) {
        return res.status(404).json({
          error: 'Ticket not found',
          message: `No ticket found with booking ID: ${bookingId}`
        });
      }
    } else if (customerDetails && eventDetails) {
      // Create new ticket from payment confirmation data
      const newBookingId = Ticket.generateBookingId();
      ticket = new Ticket({
        bookingId: newBookingId,
        name: customerDetails.name,
        email: customerDetails.email,
        phoneNumber: customerDetails.phoneNumber || '',
        ticketCategory: customerDetails.ticketCategory || 'General',
        quantity: customerDetails.quantity || 1,
        batchId: `PAYMENT_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        uploadedBy: 'payment_webhook',
        eventDetails: {
          eventName: eventDetails.eventName,
          eventDate: eventDetails.eventDate ? new Date(eventDetails.eventDate) : null,
          eventLocation: eventDetails.eventLocation || 'TBD'
        },
        status: 'pending',
        paymentDetails: {
          paymentId,
          amount,
          currency,
          paymentMethod,
          transactionId,
          paymentStatus,
          confirmedAt: new Date()
        }
      });
      
      await ticket.save();
      isNewTicket = true;
      console.log(`🎫 New ticket created from payment: ${newBookingId}`);
    } else {
      return res.status(400).json({
        error: 'Insufficient data',
        message: 'Either bookingId or customerDetails + eventDetails must be provided'
      });
    }

    // Generate QR code for the ticket
    const qrResult = await qrGenerator.generateTicketQR(ticket);

    // Update ticket with QR code data and payment confirmation
    ticket.qrCode = {
      data: qrResult.data,
      imageUrl: qrResult.imageUrl
    };
    ticket.status = 'generated';
    
    // Add or update payment details
    if (!ticket.paymentDetails) {
      ticket.paymentDetails = {};
    }
    ticket.paymentDetails.paymentId = paymentId;
    ticket.paymentDetails.amount = amount;
    ticket.paymentDetails.currency = currency;
    ticket.paymentDetails.paymentMethod = paymentMethod;
    ticket.paymentDetails.transactionId = transactionId;
    ticket.paymentDetails.paymentStatus = paymentStatus;
    ticket.paymentDetails.confirmedAt = new Date();
    ticket.paymentDetails.webhookReceivedAt = new Date();

    await ticket.save();

    console.log(`✅ QR code generated for payment confirmation: ${ticket.bookingId}`);
    console.log(`💰 Payment ID: ${paymentId}, Amount: ${amount} ${currency}`);

    // Return success response with ticket and QR code information
    res.json({
      success: true,
      message: 'Payment confirmed and QR code generated successfully',
      data: {
        paymentId,
        paymentStatus,
        ticket: {
          bookingId: ticket.bookingId,
          qrCodeUrl: qrResult.imageUrl,
          qrCodeData: qrResult.data,
          ticketInfo: {
            name: ticket.name,
            email: ticket.email,
            phoneNumber: ticket.phoneNumber,
            ticketCategory: ticket.ticketCategory,
            quantity: ticket.quantity,
            eventName: ticket.eventDetails?.eventName,
            eventDate: ticket.eventDetails?.eventDate,
            eventLocation: ticket.eventDetails?.eventLocation,
            batchId: ticket.batchId,
            uploadedBy: ticket.uploadedBy,
            createdAt: ticket.createdAt,
            status: ticket.status
          }
        },
        isNewTicket,
        paymentDetails: {
          amount,
          currency,
          paymentMethod,
          transactionId,
          confirmedAt: ticket.paymentDetails.confirmedAt
        }
      }
    });

  } catch (error) {
    console.error('Payment confirmation webhook error:', error);
    res.status(500).json({
      error: 'Failed to process payment confirmation',
      message: error.message
    });
  }
});

// Delete a specific QR code
router.delete('/delete/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Find the ticket
    const ticket = await Ticket.findOne({ bookingId });
    if (!ticket) {
      return res.status(404).json({ 
        error: 'Ticket not found', 
        message: `No ticket found with booking ID: ${bookingId}` 
      });
    }

    // Find and delete QR code file
    const qrDir = path.join(__dirname, '../../uploads/qr-codes');
    const files = await fs.readdir(qrDir);
    const qrFileName = `ticket_${bookingId}_`;
    const qrFile = files.find(file => file.startsWith(qrFileName));

    if (qrFile) {
      const qrFilePath = path.join(qrDir, qrFile);
      await fs.unlink(qrFilePath);
      
      res.json({
        success: true,
        message: 'QR code deleted successfully',
        data: {
          bookingId,
          deletedFile: qrFile
        }
      });
    } else {
      res.json({
        success: true,
        message: 'No QR code file found to delete',
        data: { bookingId }
      });
    }

  } catch (error) {
    console.error('QR deletion error:', error);
    res.status(500).json({ 
      error: 'Failed to delete QR code', 
      message: error.message 
    });
  }
});

module.exports = router;
