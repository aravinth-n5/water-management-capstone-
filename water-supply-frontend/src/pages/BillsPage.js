import React, { useState, useEffect } from 'react';
import { 
  Box, Typography, Paper, Table, TableBody, TableCell, 
  TableContainer, TableHead, TableRow, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, CircularProgress, Alert, IconButton
} from '@mui/material';
import { 
  Add as AddIcon, 
  Delete as DeleteIcon,
  Receipt as BillIcon,
  CreditCard as PayIcon,
  Download as DownloadIcon
} from '@mui/icons-material';
import API from '../api';
import authService from '../services/authService';
import Layout from '../components/Layout';

const BillsPage = () => {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [newBill, setNewBill] = useState({
    consumerId: "",
    amount: "",
    billingDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: "UNPAID"
  });

  const user = authService.getUser();
  const isAdmin = user?.role === 'ROLE_ADMIN';

  const fetchBills = React.useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      let res;
      if (isAdmin) {
        res = await API.get('/api/bills');
      } else {
        const profRes = await API.get('/api/consumers/me');
        if (profRes.data) {
          res = await API.get(`/api/bills/consumer/${profRes.data.id}`);
        } else {
          res = { data: [] };
        }
      }
      setBills(res.data);
    } catch (err) {
      setError("Failed to fetch bills");
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this bill?")) {
      try {
        await API.delete(`/api/bills/${id}`);
        fetchBills();
      } catch (err) {
        setError("Failed to delete bill");
      }
    }
  };

  const handlePay = async (id) => {
    try {
      setLoading(true);
      setError("");
      await API.post(`/api/bills/${id}/pay`);
      alert("Payment processed successfully! Bill status updated to PAID.");
      fetchBills();
    } catch (err) {
      setError(err.response?.data || "Transaction failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await API.post('/api/bills', newBill);
      setOpen(false);
      fetchBills();
    } catch (err) {
      setError("Failed to create bill");
    }
  };

  const handleDownloadReceipt = async (id) => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get(`/api/bills/${id}/download`, {
        responseType: 'blob'
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `bill-receipt-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to download receipt PDF.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Layout><CircularProgress /></Layout>;

  return (
    <Layout>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1 }}>
          <BillIcon color="primary" /> {isAdmin ? "Billing Management" : "My Bills"}
        </Typography>
        {isAdmin && (
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={() => setOpen(true)}
            sx={{ borderRadius: 2 }}
          >
            Create New Bill
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      <TableContainer component={Paper} sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'primary.light' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>ID</TableCell>
              {isAdmin && <TableCell sx={{ fontWeight: 700 }}>Consumer ID</TableCell>}
              <TableCell sx={{ fontWeight: 700 }}>Amount</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Billing Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {bills.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isAdmin ? 7 : 6} align="center" sx={{ py: 3 }}>
                  No bills found.
                </TableCell>
              </TableRow>
            ) : (
              bills.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell>#{bill.id}</TableCell>
                  {isAdmin && <TableCell>{bill.consumerId}</TableCell>}
                  <TableCell sx={{ fontWeight: 600 }}>₹{bill.amount}</TableCell>
                  <TableCell>{bill.billingDate}</TableCell>
                  <TableCell>{bill.dueDate}</TableCell>
                  <TableCell>
                    <Chip 
                      label={bill.status} 
                      color={bill.status === 'PAID' ? 'success' : 'error'} 
                      size="small" 
                    />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      {isAdmin && (
                        <IconButton color="error" onClick={() => handleDelete(bill.id)}>
                          <DeleteIcon />
                        </IconButton>
                      )}

                      {bill.status === 'UNPAID' && !isAdmin && (
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          startIcon={<PayIcon />}
                          onClick={() => handlePay(bill.id)}
                          sx={{ borderRadius: 2 }}
                        >
                          Pay
                        </Button>
                      )}

                      {bill.status === 'PAID' && (
                        <Button
                          variant="outlined"
                          color="primary"
                          size="small"
                          startIcon={<DownloadIcon />}
                          onClick={() => handleDownloadReceipt(bill.id)}
                          sx={{ borderRadius: 2 }}
                        >
                          Download Receipt
                        </Button>
                      )}

                      {bill.status === 'UNPAID' && isAdmin && (
                        <Typography variant="body2" color="textSecondary" sx={{ fontStyle: 'italic' }}>
                          Unpaid
                        </Typography>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* CREATE DIALOG */}
      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogTitle>Generate New Bill</DialogTitle>
        <DialogContent sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Consumer ID"
            fullWidth
            value={newBill.consumerId}
            onChange={(e) => setNewBill({...newBill, consumerId: e.target.value})}
          />
          <TextField
            label="Amount (₹)"
            fullWidth
            type="number"
            value={newBill.amount}
            onChange={(e) => setNewBill({...newBill, amount: e.target.value})}
          />
          <TextField
            label="Billing Date"
            fullWidth
            type="date"
            InputLabelProps={{ shrink: true }}
            value={newBill.billingDate}
            onChange={(e) => setNewBill({...newBill, billingDate: e.target.value})}
          />
          <TextField
            label="Due Date"
            fullWidth
            type="date"
            InputLabelProps={{ shrink: true }}
            value={newBill.dueDate}
            onChange={(e) => setNewBill({...newBill, dueDate: e.target.value})}
          />
          <TextField
            select
            label="Status"
            fullWidth
            value={newBill.status}
            onChange={(e) => setNewBill({...newBill, status: e.target.value})}
          >
            <MenuItem value="PAID">PAID</MenuItem>
            <MenuItem value="UNPAID">UNPAID</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleCreate}>Create Bill</Button>
        </DialogActions>
      </Dialog>
    </Layout>
  );
};

export default BillsPage;
