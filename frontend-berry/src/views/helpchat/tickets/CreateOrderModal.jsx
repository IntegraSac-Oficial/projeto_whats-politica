import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconX, IconReceipt, IconSend, IconSearch, IconPlus, IconMinus, IconTrash } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| CREATE ORDER MODAL ||============================== //

export default function CreateOrderModal({ open, onClose, ticket }) {
  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [searchParam, setSearchParam] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState('');
  const [voucherDialogOpen, setVoucherDialogOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState(null);

  useEffect(() => {
    if (open) {
      fetchProducts();
      setSearchParam('');
      setSelectedProducts([]);
      setDiscount(0);
      setNotes('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (searchParam === '') {
      fetchProducts();
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      fetchProducts();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, open]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/products/', {
        params: { searchParam, isAvailable: true }
      });
      setProducts(data.records || []);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = (product) => {
    setSelectedProducts((prev) => {
      const existing = prev.find((p) => p.id === product.id);
      if (existing) {
        return prev.map((p) => (p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p));
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleRemoveProduct = (productId) => {
    setSelectedProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    if (newQuantity < 1) {
      handleRemoveProduct(productId);
      return;
    }
    setSelectedProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, quantity: newQuantity } : p)));
  };

  const calculateSubtotal = () => {
    return selectedProducts.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
  };

  const calculateTotal = () => {
    return Math.max(0, calculateSubtotal() - Number(discount));
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const handleSubmit = async () => {
    if (selectedProducts.length === 0 || !ticket?.id || !ticket?.contact?.id) return;

    const subtotal = calculateSubtotal();
    if (Number(discount) > subtotal) {
      alert('O desconto não pode ser maior que o subtotal');
      return;
    }

    try {
      setSubmitting(true);
      const items = selectedProducts.map((product) => ({
        productId: product.id,
        quantity: product.quantity,
        unitPrice: Number(product.price)
      }));

      const { data: order } = await api.post('/orders', {
        contactId: ticket.contact.id,
        ticketId: ticket.id,
        items,
        discount: Number(discount) || 0,
        notes: notes || ''
      });

      setCreatedOrderId(order.id);
      setVoucherDialogOpen(true);
    } catch (err) {
      console.error('Error creating order:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendVoucher = async () => {
    try {
      await api.post(`/orders/${createdOrderId}/generate-voucher`, {
        ticketId: ticket.id
      });
      handleCloseAll();
    } catch (err) {
      console.error('Error sending voucher:', err);
    }
  };

  const handleCloseAll = () => {
    setVoucherDialogOpen(false);
    setCreatedOrderId(null);
    setSelectedProducts([]);
    setDiscount(0);
    setNotes('');
    onClose();
  };

  return (
    <>
      <Modal open={open} onClose={onClose}>
        <MainCard
          sx={{
            position: 'absolute',
            width: { xs: '90%', sm: 700 },
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column'
          }}
          title={
            <Stack direction="row" spacing={1} alignItems="center">
              <IconReceipt size={20} />
              <span>Criar Pedido</span>
            </Stack>
          }
          content={false}
          secondary={
            <IconButton onClick={onClose} size="small">
              <IconX size={18} />
            </IconButton>
          }
        >
          <CardContent sx={{ p: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ p: 2, pb: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Buscar produtos..."
                value={searchParam}
                onChange={(e) => setSearchParam(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <IconSearch size={18} />
                    </InputAdornment>
                  )
                }}
              />
            </Box>

            <Box sx={{ flex: 1, overflowY: 'auto', px: 2 }}>
              {loading ? (
                <Box display="flex" justifyContent="center" py={4}>
                  <CircularProgress size={24} />
                </Box>
              ) : products.length === 0 ? (
                <Typography variant="body2" color="textSecondary" textAlign="center" py={4}>
                  Nenhum produto encontrado
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {products.map((product) => {
                    const isSelected = selectedProducts.some((p) => p.id === product.id);
                    return (
                      <Grid item xs={6} sm={3} key={product.id}>
                        <Card
                          sx={{
                            cursor: 'pointer',
                            border: 2,
                            borderColor: isSelected ? 'primary.main' : 'divider',
                            bgcolor: isSelected ? 'action.selected' : 'background.paper',
                            '&:hover': { borderColor: 'primary.main' }
                          }}
                          onClick={() => handleAddProduct(product)}
                        >
                          {product.image && (
                            <CardMedia component="img" height="80" image={product.image} alt={product.name} sx={{ objectFit: 'cover' }} />
                          )}
                          <Box sx={{ p: 1 }}>
                            <Typography variant="caption" noWrap sx={{ fontSize: '0.75rem' }}>
                              {product.name}
                            </Typography>
                            <Typography variant="body2" color="primary" fontWeight={600} sx={{ fontSize: '0.875rem' }}>
                              {formatPrice(product.price)}
                            </Typography>
                          </Box>
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              )}

              {selectedProducts.length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Produtos Selecionados
                  </Typography>
                  {selectedProducts.map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        p: 1.5,
                        mb: 1,
                        border: 1,
                        borderColor: 'divider',
                        borderRadius: 1
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1">{item.name}</Typography>
                        <Typography variant="body2" color="textSecondary">
                          {formatPrice(item.price)} cada
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <IconButton size="small" onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}>
                          <IconMinus size={16} />
                        </IconButton>
                        <Typography variant="body1" sx={{ minWidth: 30, textAlign: 'center' }}>
                          {item.quantity}
                        </Typography>
                        <IconButton size="small" onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}>
                          <IconPlus size={16} />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleRemoveProduct(item.id)}>
                          <IconTrash size={16} />
                        </IconButton>
                      </Stack>
                      <Typography variant="h6" sx={{ ml: 2, minWidth: 100, textAlign: 'right' }}>
                        {formatPrice(Number(item.price) * item.quantity)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Desconto"
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">R$</InputAdornment>
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Observações"
                    multiline
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body1">Subtotal:</Typography>
                    <Typography variant="body1">{formatPrice(calculateSubtotal())}</Typography>
                  </Stack>
                  {Number(discount) > 0 && (
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body1">Desconto:</Typography>
                      <Typography variant="body1" color="error">
                        -{formatPrice(discount)}
                      </Typography>
                    </Stack>
                  )}
                  <Divider />
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="h6">Total:</Typography>
                    <Typography variant="h6" color="primary">
                      {formatPrice(calculateTotal())}
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            </Box>
          </CardContent>
          <Divider />
          <CardActions>
            <Grid container justifyContent="flex-end" spacing={1}>
              <Grid>
                <Button onClick={onClose} disabled={submitting}>
                  Cancelar
                </Button>
              </Grid>
              <Grid>
                <Button
                  variant="contained"
                  onClick={handleSubmit}
                  disabled={selectedProducts.length === 0 || submitting}
                  startIcon={submitting ? <CircularProgress size={16} /> : <IconSend size={18} />}
                >
                  Criar Pedido
                </Button>
              </Grid>
            </Grid>
          </CardActions>
        </MainCard>
      </Modal>

      {/* Voucher Dialog */}
      <Dialog open={voucherDialogOpen} onClose={handleCloseAll} maxWidth="sm" fullWidth>
        <DialogTitle>Enviar Cupom Digital?</DialogTitle>
        <DialogContent>
          <Typography variant="body1">Deseja enviar o cupom digital do pedido via WhatsApp?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseAll}>Não, apenas criar pedido</Button>
          <Button onClick={handleSendVoucher} variant="contained" color="primary">
            Sim, enviar cupom
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

CreateOrderModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
