import React, { useState, useEffect } from 'react';
import { 
  Paper, Typography, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Button, 
  Box, Dialog, DialogTitle, DialogContent, 
  DialogActions, TextField, MenuItem 
} from '@mui/material';
import { maintenanceAPI } from '../api/apiService';
import Layout from '../components/Layout.jsx';

function MaintenancePage() {
  const [tasks, setTasks] = useState([]);
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ type: '', description: '', scheduledDate: '', status: 'SCHEDULED', zoneId: '' });

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = () => {
    maintenanceAPI.getAll().then(res => setTasks(res.data)).catch(console.error);
  };

  const handleOpen = (task = null) => {
    if (task) setFormData(task);
    else setFormData({ type: '', description: '', scheduledDate: '', status: 'SCHEDULED', zoneId: '' });
    setOpen(true);
  };

  const handleClose = () => setOpen(false);

  const handleSubmit = async () => {
    try {
      await maintenanceAPI.save(formData);
      handleClose();
      loadTasks();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure?")) {
      await maintenanceAPI.delete(id);
      loadTasks();
    }
  };

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700 }}>Maintenance Schedule</Typography>
        <Button variant="contained" onClick={() => handleOpen()}>Schedule Maintenance</Button>
      </Box>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tasks.map((task) => (
              <TableRow key={task.id}>
                <TableCell>{task.type}</TableCell>
                <TableCell>{task.description}</TableCell>
                <TableCell>{task.scheduledDate}</TableCell>
                <TableCell>{task.status}</TableCell>
                <TableCell>
                  <Button size="small" variant="outlined" sx={{ mr: 1 }} onClick={() => handleOpen(task)}>Edit</Button>
                  <Button size="small" variant="outlined" color="error" onClick={() => handleDelete(task.id)}>Delete</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm">
        <DialogTitle>{formData.id ? 'Edit Maintenance' : 'Schedule Maintenance'}</DialogTitle>
        <DialogContent>
          <TextField 
            fullWidth margin="dense" label="Type" 
            value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Description" multiline rows={2}
            value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Scheduled Date" type="date" InputLabelProps={{ shrink: true }}
            value={formData.scheduledDate} onChange={(e) => setFormData({...formData, scheduledDate: e.target.value})} 
          />
          <TextField 
            fullWidth margin="dense" label="Zone ID" type="number"
            value={formData.zoneId} onChange={(e) => setFormData({...formData, zoneId: parseInt(e.target.value) || ''})} 
          />
          <TextField 
            fullWidth margin="dense" label="Status" select
            value={formData.status} onChange={(e) => setFormData({...formData, status: e.target.value})} 
          >
            <MenuItem value="SCHEDULED">SCHEDULED</MenuItem>
            <MenuItem value="IN_PROGRESS">IN_PROGRESS</MenuItem>
            <MenuItem value="COMPLETED">COMPLETED</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit}>Save Task</Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
}

export default MaintenancePage;