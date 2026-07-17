import React, { useState, useEffect } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, 
  Chip, Box, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, MenuItem 
} from '@mui/material';
import { leakageAPI, zoneAPI } from '../api/apiService';
import authService from '../services/authService';
import Layout from '../components/Layout.jsx';

function LeakagesPage() {
  const [leakages, setLeakages] = useState([]);
  const [zones, setZones] = useState([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ description: '', severity: 'LOW', status: 'REPORTED', zoneId: '' });
  const isAdmin = authService.getUser()?.role === 'ROLE_ADMIN';

  useEffect(() => {
    loadLeakages();
    loadZones();
  }, []);

  const loadLeakages = () => {
    leakageAPI.getAll().then(res => setLeakages(res.data)).catch(console.error);
  };

  const loadZones = () => {
    zoneAPI.getAll().then(res => setZones(res.data || [])).catch(console.error);
  };

  const handleOpen = (leak = null) => {
    if (leak) {
      setFormData(leak);
    } else {
      setFormData({ description: '', severity: 'LOW', status: 'REPORTED', zoneId: '' });
    }
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const handleSubmit = async () => {
    if (!formData.description || !formData.zoneId) {
      alert("Please provide description and select a zone.");
      return;
    }
    try {
      await leakageAPI.save(formData);
      handleClose();
      loadLeakages();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await leakageAPI.delete(id);
      loadLeakages();
    }
  };

  const getSeverityColor = (sev) => {
    switch(sev) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      default: return 'info';
    }
  };

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Leakage Reports</Typography>
        <Button variant="contained" color="error" onClick={() => handleOpen()}>
          {isAdmin ? "Report New Leakage" : "File Leakage Alert"}
        </Button>
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Zone</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Severity</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Reported At</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {leakages.map((leak) => (
              <TableRow key={leak.id}>
                <TableCell>{leak.description}</TableCell>
                <TableCell>
                  {zones.find(z => z.id === leak.zoneId)?.name || (leak.zoneId ? `Zone #${leak.zoneId}` : 'N/A')}
                </TableCell>
                <TableCell>
                  <Chip label={leak.severity} color={getSeverityColor(leak.severity)} size="small" />
                </TableCell>
                <TableCell>
                  <Chip 
                    label={leak.status} 
                    color={leak.status === 'RESOLVED' ? 'success' : leak.status === 'FIXING' ? 'warning' : 'info'} 
                    size="small"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{leak.reportedAt ? new Date(leak.reportedAt).toLocaleDateString() : 'N/A'}</TableCell>
                <TableCell>
                  {isAdmin ? (
                    <>
                      <Button size="small" variant="outlined" sx={{ mr: 1 }} onClick={() => handleOpen(leak)}>Edit</Button>
                      <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(leak.id)}>Delete</Button>
                    </>
                  ) : (
                    <Button size="small" variant="outlined" onClick={() => handleOpen(leak)}>View</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{formData.id ? (isAdmin ? 'Edit Leakage Report' : 'Leakage Details') : 'Report New Leakage'}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pt: 1 }}>
          <TextField 
            fullWidth margin="dense" label="Description" multiline rows={2}
            value={formData.description} 
            onChange={(e) => setFormData({...formData, description: e.target.value})} 
            disabled={formData.id && !isAdmin}
          />
          <TextField 
            fullWidth margin="dense" label="Zone Location" select
            value={formData.zoneId} 
            onChange={(e) => setFormData({...formData, zoneId: parseInt(e.target.value) || ''})} 
            disabled={formData.id && !isAdmin}
          >
            <MenuItem value=""><em>Select Zone</em></MenuItem>
            {zones.map((zone) => (
              <MenuItem key={zone.id} value={zone.id}>
                {zone.name} ({zone.location})
              </MenuItem>
            ))}
          </TextField>

          {isAdmin ? (
            <TextField 
              fullWidth margin="dense" label="Severity" select
              value={formData.severity} onChange={(e) => setFormData({...formData, severity: e.target.value})} 
            >
              <MenuItem value="LOW">LOW</MenuItem>
              <MenuItem value="MEDIUM">MEDIUM</MenuItem>
              <MenuItem value="HIGH">HIGH</MenuItem>
            </TextField>
          ) : formData.id && (
            <TextField
              fullWidth margin="dense" label="Severity" value={formData.severity} disabled
            />
          )}

          {isAdmin ? (
            <TextField 
              fullWidth margin="dense" label="Status" select
              value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} 
            >
              <MenuItem value="REPORTED">REPORTED</MenuItem>
              <MenuItem value="FIXING">FIXING</MenuItem>
              <MenuItem value="RESOLVED">RESOLVED</MenuItem>
            </TextField>
          ) : formData.id && (
            <TextField
              fullWidth margin="dense" label="Status" value={formData.status} disabled
            />
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={handleClose}>Cancel</Button>
          {(!formData.id || isAdmin) && (
            <Button variant="contained" color="error" onClick={handleSubmit}>
              {formData.id ? 'Save Report' : 'Submit Report'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Layout>
  );
}

export default LeakagesPage;