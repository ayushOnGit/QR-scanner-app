const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const router = express.Router();
// Authentication removed for simplified access
const Ticket = require('../models/Ticket');

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/temp');
  },
  filename: (req, file, cb) => {
    cb(null, 'upload-' + Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Upload and process file to generate tickets
router.post('/upload', 

  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { eventName, eventDate, eventLocation } = req.body;
      const batchId = `BATCH_${Date.now()}_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

      console.log('Processing file:', req.file.path);
      console.log('Event details:', { eventName, eventDate, eventLocation });

      // Process CSV file
      const results = [];
      const headers = [];

      await new Promise((resolve, reject) => {
        fs.createReadStream(req.file.path)
          .pipe(csv())
          .on('headers', (headerList) => {
            console.log('Headers:', headerList);
            headers.push(...headerList);
          })
          .on('data', (data) => {
            console.log('Row:', data);
            results.push(data);
          })
          .on('end', () => {
            console.log('CSV processing complete');
            resolve();
          })
          .on('error', (error) => {
            console.error('CSV processing error:', error);
            reject(error);
          });
      });

      // Create tickets for valid data
      const tickets = [];
      const eventDetails = {
        eventName: eventName || 'General Event',
        eventDate: eventDate ? new Date(eventDate) : null,
        eventLocation: eventLocation || 'TBD'
      };

      for (const rowData of results) {
        const bookingId = Ticket.generateBookingId();
        
        const ticket = new Ticket({
          bookingId,
          name: rowData.Name?.trim() || rowData.name?.trim() || '',
          email: rowData.Email?.trim() || rowData.email?.trim() || '',
          phoneNumber: rowData.PhoneNumber?.trim() || rowData.Phone?.trim() || rowData.phoneNumber?.trim() || '',
          batchId,
          uploadedBy: 'system',
          eventDetails
        });

        tickets.push(ticket);
      }

      // Save all tickets to database
      await Ticket.insertMany(tickets);

      // Clean up uploaded file
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting file:', err);
      });

      res.status(201).json({
        message: 'File processed successfully',
        batchId,
        summary: {
          totalRows: results.length,
          validTickets: tickets.length,
          invalidRows: 0,
          errors: []
        },
        tickets: tickets.map(ticket => ticket.displayInfo)
      });

    } catch (error) {
      console.error('File upload error:', error);
      
      // Clean up file if it exists
      if (req.file) {
        fs.unlink(req.file.path, (err) => {
          if (err) console.error('Error deleting file:', err);
        });
      }

      res.status(500).json({ 
        error: 'Failed to process file',
        details: error.message 
      });
    }
  }
);

module.exports = router; 