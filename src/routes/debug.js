const express = require('express');
const multer = require('multer');
const router = express.Router();

// Simple file upload test
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/temp');
  },
  filename: (req, file, cb) => {
    cb(null, 'test-' + Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

router.post('/test-upload', upload.single('file'), (req, res) => {
  try {
    console.log('File received:', req.file);
    console.log('Body:', req.body);
    
    res.json({
      message: 'File uploaded successfully',
      file: req.file,
      body: req.body
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 