import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Chip,
  Box,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  QrCode,
  Email,
  Refresh,
  Delete,
  Visibility,
} from '@mui/icons-material';
import { ticketsAPI } from '../services/api';

const TicketList = () => {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      setLoading(true);
      const response = await ticketsAPI.getTickets();
      setTickets(response.data.tickets || []);
    } catch (error) {
      setError('Failed to load tickets');
      console.error('Load tickets error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (batchId) => {
    try {
      setGenerating(true);
      await ticketsAPI.generateTickets(batchId);
      await loadTickets(); // Reload to get updated status
    } catch (error) {
      setError('Failed to generate QR codes');
      console.error('Generate QR error:', error);
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    if (window.confirm('Are you sure you want to delete this ticket?')) {
      try {
        await ticketsAPI.deleteTicket(ticketId);
        await loadTickets();
      } catch (error) {
        setError('Failed to delete ticket');
        console.error('Delete ticket error:', error);
      }
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'generated':
        return 'success';
      case 'sent':
        return 'info';
      case 'failed':
        return 'error';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Tickets ({tickets.length})
        </Typography>
        <Button
          variant="outlined"
          startIcon={<Refresh />}
          onClick={loadTickets}
          disabled={loading}
        >
          Refresh
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {tickets.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="textSecondary">
            No tickets found
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Upload a file to generate tickets
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Booking ID</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Event</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {tickets.map((ticket) => (
                <TableRow key={ticket._id}>
                  <TableCell>
                    <Typography variant="body2" fontFamily="monospace">
                      {ticket.bookingId}
                    </Typography>
                  </TableCell>
                  <TableCell>{ticket.name}</TableCell>
                  <TableCell>{ticket.email}</TableCell>
                  <TableCell>{ticket.phoneNumber}</TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="body2" fontWeight="bold">
                        {ticket.eventDetails?.eventName}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        {ticket.eventDetails?.eventLocation}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={ticket.status}
                      color={getStatusColor(ticket.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Box display="flex" gap={1}>
                      {ticket.status === 'generated' && (
                        <Tooltip title="View QR Code">
                          <IconButton
                            size="small"
                            onClick={() => window.open(ticketsAPI.getQRCode(ticket._id), '_blank')}
                          >
                            <QrCode />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Delete Ticket">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteTicket(ticket._id)}
                        >
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {tickets.some(t => t.status === 'pending') && (
        <Box sx={{ mt: 3 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Generate QR Codes
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Generate QR codes for pending tickets
            </Typography>
            <Button
              variant="contained"
              startIcon={generating ? <CircularProgress size={20} /> : <QrCode />}
              onClick={() => {
                const pendingBatchIds = [...new Set(
                  tickets
                    .filter(t => t.status === 'pending')
                    .map(t => t.batchId)
                )];
                if (pendingBatchIds.length > 0) {
                  handleGenerateQR(pendingBatchIds[0]);
                }
              }}
              disabled={generating}
            >
              {generating ? 'Generating...' : 'Generate QR Codes'}
            </Button>
          </Paper>
        </Box>
      )}
    </Container>
  );
};

export default TicketList; 