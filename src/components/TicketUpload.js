import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import { CloudUpload, CheckCircle, Error } from '@mui/icons-material';
import { ticketsAPI } from '../services/api';

const TicketUpload = () => {
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    eventLocation: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (file.type === 'text/csv' || file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        setSelectedFile(file);
        setError('');
      } else {
        setError('Please select a CSV or Excel file');
        setSelectedFile(null);
      }
    }
  };

  const handleInputChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError('Please select a file');
      return;
    }

    setUploading(true);
    setError('');
    setResult(null);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('file', selectedFile);
      formDataToSend.append('eventName', formData.eventName);
      formDataToSend.append('eventDate', formData.eventDate);
      formDataToSend.append('eventLocation', formData.eventLocation);

      const response = await ticketsAPI.uploadFile(formDataToSend);
      setResult(response.data);
    } catch (error) {
      setError(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Upload Tickets
      </Typography>

      <Paper sx={{ p: 4 }}>
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Event Details
              </Typography>
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Event Name"
                name="eventName"
                value={formData.eventName}
                onChange={handleInputChange}
                required
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Event Date"
                name="eventDate"
                type="date"
                value={formData.eventDate}
                onChange={handleInputChange}
                required
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Event Location"
                name="eventLocation"
                value={formData.eventLocation}
                onChange={handleInputChange}
                required
              />
            </Grid>

            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Upload File
              </Typography>
              <Box
                sx={{
                  border: '2px dashed',
                  borderColor: selectedFile ? 'success.main' : 'grey.500',
                  borderRadius: 2,
                  p: 3,
                  textAlign: 'center',
                  backgroundColor: selectedFile ? 'success.light' : 'transparent',
                }}
              >
                <input
                  accept=".csv,.xlsx,.xls"
                  style={{ display: 'none' }}
                  id="file-upload"
                  type="file"
                  onChange={handleFileChange}
                />
                <label htmlFor="file-upload">
                  <Button
                    component="span"
                    variant="contained"
                    startIcon={<CloudUpload />}
                    disabled={uploading}
                  >
                    Choose File
                  </Button>
                </label>
                {selectedFile && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="body2" color="success.main">
                      ✓ {selectedFile.name}
                    </Typography>
                  </Box>
                )}
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                  Supported formats: CSV, Excel (.xlsx, .xls)
                </Typography>
              </Box>
            </Grid>

            {error && (
              <Grid item xs={12}>
                <Alert severity="error">{error}</Alert>
              </Grid>
            )}

            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={uploading || !selectedFile}
                startIcon={uploading ? <CircularProgress size={20} /> : <CloudUpload />}
                fullWidth
              >
                {uploading ? 'Uploading...' : 'Upload and Process'}
              </Button>
            </Grid>
          </Grid>
        </form>

        {result && (
          <Box sx={{ mt: 4 }}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom color="success.main">
                  Upload Successful!
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Batch ID:</strong> {result.batchId}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Total Rows:</strong> {result.summary.totalRows}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Valid Tickets:</strong> {result.summary.validTickets}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Invalid Rows:</strong> {result.summary.invalidRows}
                </Typography>
              </CardContent>
            </Card>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default TicketUpload; 