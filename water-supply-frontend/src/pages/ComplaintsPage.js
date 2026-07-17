import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, CircularProgress, Alert, IconButton
} from '@mui/material';
import { 
  Add as AddIcon, 
  Feedback as ComplaintIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { complaintAPI } from '../api/apiService';
import authService from '../services/authService';
import Layout from '../components/Layout.jsx';

const ComplaintsPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [newStatus, setNewStatus] = useState("");
  
  const [newComplaint, setNewComplaint] = useState({
    title: "",
    description: ""
  });

  const user = authService.getUser();
  const isAdmin = user?.role === 'ROLE_ADMIN';

  const fetchComplaints = React.useCallback(async () => {
    try {
      setLoading(true);
      const res = isAdmin 
        ? await complaintAPI.getAll()
        : await complaintAPI.getMe();
      setComplaints(res.data);
    } catch (err) {
      setError("Failed to fetch complaints");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleCreate = async () => {
    if (!newComplaint.title || !newComplaint.description) {
      setError("Please fill all fields");
      return;
    }
    try {
      await complaintAPI.create(newComplaint);
      setOpen(false);
      setNewComplaint({ title: "", description: "" });
      fetchComplaints();
    } catch (err) {
      setError("Failed to raise complaint");
    }
  };

  const handleUpdateStatus = async () => {
    try {
      await complaintAPI.updateStatus(selectedComplaint.id, newStatus);
      setStatusOpen(false);
      fetchComplaints();
    } catch (err) {
      setError("Failed to update status");
    }
  };

  const openStatusDialog = (complaint) => {
    setSelectedComplaint(complaint);
    setNewStatus(complaint.status);
    setStatusOpen(true);
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'RESOLVED': return 'success';
      case 'IN_PROGRESS': return 'warning';
      default: return 'info';
    }
  };

  if (loading) return <Layout><CircularProgress /></Layout>;

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <ComplaintIcon color="primary" /> {isAdmin ? "Customer Support & Complaints" : "Support Tickets"}
        </Typography>
        {!isAdmin && (
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={() => setOpen(true)}
            sx={{ borderRadius: 2 }}
          >
            Raise Support Request
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Topic</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Details</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Reported At</TableCell>
              {isAdmin && <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {complaints.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 6 : 5} align="center" sx={{ py: 3 }}>
                  No support tickets found.
                </TableCell>
              </TableRow>
            ) : (
              complaints.map((complaint) => (
                <TableRow key={complaint.id}>
                  <TableCell>#{complaint.id}</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>{complaint.title}</TableCell>
                  <TableCell>{complaint.description}</TableCell>
                  <TableCell>
                    <Chip 
                      label={complaint.status} 
                      color={getStatusColor(complaint.status)} 
                      size="small" 
                    />
                  </TableCell>
                  <TableCell>{new Date(complaint.reportedAt).toLocaleDateString()}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      <IconButton color="primary" onClick={() => openStatusDialog(complaint)}>
                        <EditIcon />
                      </IconButton>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* CREATE TICKET DIALOG */}
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Raise Support Ticket</DialogTitle>
        <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Issue Topic"
            fullWidth
            required
            sx={{ mt: 1 }}
            value={newComplaint.title}
            onChange={(e) => setNewComplaint({...newComplaint, title: e.target.value})}
          />
          <TextField
            label="Detailed Description"
            fullWidth
            required
            multiline
            rows={4}
            value={newComplaint.description}
            onChange={(e) => setNewComplaint({...newComplaint, description: e.target.value})}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate}>Submit Ticket</Button>
        </DialogActions>
      </Dialog>

      {/* UPDATE STATUS DIALOG */}
      <Dialog open={statusOpen} onClose={() => setStatusOpen(false)}>
        <DialogTitle>Update Ticket Status</DialogTitle>
        <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 280 }}>
          <TextField
            select
            label="Ticket Status"
            fullWidth
            sx={{ mt: 1 }}
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
          >
            <MenuItem value="SUBMITTED">SUBMITTED</MenuItem>
            <MenuItem value="IN_PROGRESS">IN_PROGRESS</MenuItem>
            <MenuItem value="RESOLVED">RESOLVED</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setStatusOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleUpdateStatus}>Save Status</Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
};

export default ComplaintsPage;
