const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const router = express.Router();

// Simple file upload with basic processing
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/temp');
  },
  filename: (req, file, cb) => {
    cb(null, 'upload-' + Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

router.post('/upload-simple', upload.single('file'), async (req, res) => {
  try {
    console.log('File received:', req.file);
    console.log('Body:', req.body);

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Simple CSV processing
    const results = [];
    const headers = [];

    return new Promise((resolve, reject) => {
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
          console.log('Processing complete');
          
          // Clean up file
          fs.unlink(req.file.path, (err) => {
            if (err) console.error('Error deleting file:', err);
          });

          res.json({
            message: 'File processed successfully',
            headers: headers,
            results: results,
            totalRows: results.length
          });
        })
        .on('error', (error) => {
          console.error('CSV processing error:', error);
          res.status(500).json({ error: 'CSV processing failed', details: error.message });
        });
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 