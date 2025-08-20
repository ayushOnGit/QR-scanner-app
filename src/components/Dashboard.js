import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Paper,
  Alert,
} from '@mui/material';
import {
  Upload,
  QrCode,
  Email,
  Assessment,
} from '@mui/icons-material';
import { ticketsAPI, healthAPI } from '../services/api';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalTickets: 0,
    pendingTickets: 0,
    generatedTickets: 0,
    failedTickets: 0,
  });
  const [serverStatus, setServerStatus] = useState('checking');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Check server status
      await healthAPI.check();
      setServerStatus('online');

      // Load ticket statistics
      const response = await ticketsAPI.getTickets();
      const tickets = response.data.tickets || [];
      
      const stats = {
        totalTickets: tickets.length,
        pendingTickets: tickets.filter(t => t.status === 'pending').length,
        generatedTickets: tickets.filter(t => t.status === 'generated').length,
        failedTickets: tickets.filter(t => t.status === 'failed').length,
      };
      
      setStats(stats);
    } catch (error) {
      setServerStatus('offline');
      console.error('Dashboard load error:', error);
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({ title, value, icon, color }) => (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {value}
            </Typography>
          </Box>
          <Box
            sx={{
              backgroundColor: color,
              borderRadius: '50%',
              width: 56,
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Loading Dashboard...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>

      {serverStatus === 'offline' && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Backend server is offline. Please ensure the server is running.
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Tickets"
            value={stats.totalTickets}
            icon={<Assessment sx={{ color: 'white' }} />}
            color="#1976d2"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Pending Tickets"
            value={stats.pendingTickets}
            icon={<Upload sx={{ color: 'white' }} />}
            color="#ff9800"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Generated Tickets"
            value={stats.generatedTickets}
            icon={<QrCode sx={{ color: 'white' }} />}
            color="#4caf50"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Failed Tickets"
            value={stats.failedTickets}
            icon={<Email sx={{ color: 'white' }} />}
            color="#f44336"
          />
        </Grid>
      </Grid>

      <Box sx={{ mt: 4 }}>
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Quick Actions
          </Typography>
          <Typography variant="body2" color="textSecondary">
            • Upload CSV/Excel files with attendee data
            • Generate QR codes for tickets
            • Send tickets via email
            • View and manage all tickets
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
};

export default Dashboard; 