import React, { useState, useEffect } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, 
  Box, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, MenuItem
} from '@mui/material';
import { consumerAPI, zoneAPI } from '../api/apiService';
import API from '../api';

function ConsumerList() {
  const [consumers, setConsumers] = useState([]);
  const [zones, setZones] = useState([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', address: '', currentUsage: 0, balance: 0, userId: '', zoneId: '' });
  const [usageOpen, setUsageOpen] = useState(false);
  const [usageData, setUsageData] = useState({ consumerId: '', amount: '' });

  useEffect(() => {
    loadConsumers();
    loadZones();
  }, []);

  const loadConsumers = () => {
    consumerAPI.getAll().then(res => setConsumers(res.data)).catch(console.error);
  };

  const loadZones = () => {
    zoneAPI.getAll().then(res => setZones(res.data || [])).catch(console.error);
  };

  const handleOpen = (consumer = null) => {
    if (consumer) {
      setFormData({
        id: consumer.id,
        name: consumer.name || '',
        address: consumer.address || '',
        currentUsage: consumer.currentUsage || 0,
        balance: consumer.balance || 0,
        userId: consumer.userId || '',
        zoneId: consumer.zoneId || ''
      });
    } else {
      setFormData({ name: '', address: '', currentUsage: 0, balance: 0, userId: '', zoneId: '' });
    }
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const handleSubmit = async () => {
    try {
      await consumerAPI.save(formData);
      handleClose();
      loadConsumers();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await consumerAPI.delete(id);
      loadConsumers();
    }
  };

  const handleRecordUsage = (consumer) => {
    setUsageData({ consumerId: consumer.id, amount: '' });
    setUsageOpen(true);
  };

  const handleUsageSubmit = async () => {
    try {
      await API.post(`/api/usage/record?consumerId=${usageData.consumerId}&amount=${usageData.amount}`);
      setUsageOpen(false);
      loadConsumers();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Consumer Management</Typography>
        <Button variant="contained" onClick={() => handleOpen()}>Add New Consumer</Button>
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Address</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Usage (L)</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Balance (₹)</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Linked User ID</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Zone</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {consumers.map((consumer) => (
              <TableRow key={consumer.id}>
                <TableCell sx={{ fontWeight: 600 }}>#{consumer.id}</TableCell>
                <TableCell>{consumer.name}</TableCell>
                <TableCell>{consumer.address}</TableCell>
                <TableCell>{consumer.currentUsage}</TableCell>
                <TableCell>₹{consumer.balance}</TableCell>
                <TableCell>{consumer.userId}</TableCell>
                <TableCell>
                  {zones.find(z => z.id === consumer.zoneId)?.name || (consumer.zoneId ? `Zone #${consumer.zoneId}` : 'None')}
                </TableCell>
                <TableCell>
                  <Button size="small" variant="contained" color="success" sx={{ mr: 1 }} onClick={() => handleRecordUsage(consumer)}>+ Usage</Button>
                  <Button size="small" variant="outlined" sx={{ mr: 1 }} onClick={() => handleOpen(consumer)}>Edit</Button>
                  <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(consumer.id)}>Delete</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{formData.id ? 'Edit Consumer' : 'Add New Consumer'}</DialogTitle>
        <DialogContent>
          <TextField 
            fullWidth margin="dense" label="Full Name" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Address" 
            value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Usage" type="number"
            value={formData.currentUsage} onChange={(e) => setFormData({...formData, currentUsage: parseFloat(e.target.value) || 0})} 
          />
          <TextField 
            fullWidth margin="dense" label="Balance" type="number"
            value={formData.balance} onChange={(e) => setFormData({...formData, balance: parseFloat(e.target.value) || 0})} 
          />
          <TextField 
            fullWidth margin="dense" label="User ID (Link to Login Account)" type="number"
            value={formData.userId} onChange={(e) => setFormData({...formData, userId: parseInt(e.target.value) || ''})} 
          />
          <TextField 
            fullWidth margin="dense" label="Zone Association" select
            value={formData.zoneId} onChange={(e) => setFormData({...formData, zoneId: e.target.value ? parseInt(e.target.value) : ''})} 
          >
            <MenuItem value=""><em>None</em></MenuItem>
            {zones.map((zone) => (
              <MenuItem key={zone.id} value={zone.id}>
                {zone.name} ({zone.location})
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>Save Consumer</Button>
        </DialogActions>
      </Dialog>
      
      {/* Record Usage Dialog */}
      <Dialog open={usageOpen} onClose={() => setUsageOpen(false)}>
        <DialogTitle>Record Water Usage</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>Adding usage for Consumer ID #{usageData.consumerId}</Typography>
          <TextField 
            fullWidth autoFocus margin="dense" label="Amount to Add (Liters)" type="number"
            value={usageData.amount} onChange={(e) => setUsageData({...usageData, amount: e.target.value})} 
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUsageOpen(false)}>Cancel</Button>
          <Button variant="contained" color="success" onClick={handleUsageSubmit}>Record Usage</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ConsumerList;
