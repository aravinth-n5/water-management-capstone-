import React, { useState, useEffect } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, 
  Chip, Box, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, MenuItem 
} from '@mui/material';
import { zoneAPI } from '../api/apiService';
import authService from '../services/authService';
import Layout from '../components/Layout.jsx';

function ZonesPage() {
  const [zones, setZones] = useState([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', location: '', waterLevel: 0, status: 'ACTIVE' });
  const isAdmin = authService.getUser()?.role === 'ROLE_ADMIN';

  useEffect(() => {
    loadZones();
  }, []);

  const loadZones = () => {
    zoneAPI.getAll().then(res => setZones(res.data)).catch(console.error);
  };

  const handleOpen = (zone = null) => {
    if (zone) setFormData(zone);
    else setFormData({ name: '', location: '', waterLevel: 0, status: 'ACTIVE' });
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const handleSubmit = async () => {
    try {
      await zoneAPI.save(formData);
      alert("Zone saved successfully!");
      handleClose();
      loadZones();
    } catch (err) {
      alert("Error saving zone: " + (err.response?.data?.message || err.message));
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await zoneAPI.delete(id);
      loadZones();
    }
  };

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Water Management Zones</Typography>
        {isAdmin && <Button variant="contained" onClick={() => handleOpen()}>Add New Zone</Button>}
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Location</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Water Level</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              {isAdmin && <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {zones.map((zone) => (
              <TableRow key={zone.id}>
                <TableCell>{zone.name}</TableCell>
                <TableCell>{zone.location}</TableCell>
                <TableCell>{zone.waterLevel}%</TableCell>
                <TableCell>
                  <Chip 
                    label={zone.status} 
                    color={zone.status === 'ACTIVE' ? 'success' : 'warning'} 
                    size="small" 
                  />
                </TableCell>
                {isAdmin && (
                  <TableCell>
                    <Button size="small" variant="outlined" sx={{ mr: 1 }} onClick={() => handleOpen(zone)}>Edit</Button>
                    <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(zone.id)}>Delete</Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{formData.id ? 'Edit Zone' : 'Add New Zone'}</DialogTitle>
        <DialogContent>
          <TextField 
            fullWidth margin="dense" label="Zone Name" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Location" 
            value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Water Level (%)" type="number"
            value={formData.waterLevel} onChange={(e) => setFormData({...formData, waterLevel: parseFloat(e.target.value) || 0})} 
          />
          <TextField 
            fullWidth margin="dense" label="Status" select
            value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} 
          >
            <MenuItem value="ACTIVE">ACTIVE</MenuItem>
            <MenuItem value="MAINTENANCE">MAINTENANCE</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>Save</Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}

export default ZonesPage;