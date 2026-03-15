import { useState, useEffect, useRef, useCallback } from 'react';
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
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';

// assets
import { IconX, IconShoppingCart, IconSend, IconSearch, IconCheck } from '@tabler/icons-react';

// services
import api from 'services/api';
import { getBackendUrl } from 'config';

const resolveProductImage = (image) => {
  if (!image) return null;
  if (image.startsWith('http')) return image;
  return `${getBackendUrl()}/public/${image}`;
};

// ==============================|| PRODUCT SELECTOR MODAL ||============================== //

export default function ProductSelectorModal({ open, onClose, ticket }) {
  const gridRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [searchParam, setSearchParam] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (open) {
      setProducts([]);
      setPageNumber(1);
      setSelectedProducts([]);
      setSearchParam('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (searchParam === '') {
      setProducts([]);
      setPageNumber(1);
      fetchProducts(1);
      return;
    }

    setProducts([]);
    setPageNumber(1);
    const delayDebounceFn = setTimeout(() => {
      fetchProducts(1);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, open]);

  useEffect(() => {
    if (open && pageNumber > 1) {
      fetchProducts(pageNumber);
    }
  }, [pageNumber, open]);

  const fetchProducts = async (page = 1) => {
    try {
      setLoading(true);
      const { data } = await api.get('/products/', {
        params: { searchParam, isAvailable: true, pageNumber: page }
      });

      if (page === 1) {
        setProducts(data.records || []);
      } else {
        setProducts((prev) => [...prev, ...(data.records || [])]);
      }
      setHasMore(data.hasMore);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleScroll = useCallback(
    (e) => {
      if (!hasMore || loading) return;
      const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
      if (scrollHeight - (scrollTop + 100) < clientHeight) {
        setPageNumber((prev) => prev + 1);
      }
    },
    [hasMore, loading]
  );

  const handleToggleProduct = (product) => {
    setSelectedProducts((prev) => {
      const index = prev.findIndex((p) => p.id === product.id);
      if (index >= 0) {
        return prev.filter((p) => p.id !== product.id);
      } else {
        return [...prev, product];
      }
    });
  };

  const handleSendProducts = async () => {
    if (selectedProducts.length === 0 || !ticket?.id) return;

    try {
      setSubmitting(true);
      const productIds = selectedProducts.map((p) => p.id);

      if (productIds.length === 1) {
        await api.post(`/products/${productIds[0]}/send`, { ticketId: ticket.id });
      } else {
        await api.post('/products/send-multiple', { ticketId: ticket.id, productIds });
      }

      setSelectedProducts([]);
      onClose();
    } catch (err) {
      console.error('Error sending products:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const handleClose = () => {
    setSelectedProducts([]);
    setSearchParam('');
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <MainCard
        sx={{
          position: 'absolute',
          width: { xs: '90%', sm: 600 },
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column'
        }}
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IconShoppingCart size={20} />
            <span>Selecionar Produtos</span>
            {selectedProducts.length > 0 && (
              <Chip label={selectedProducts.length} size="small" color="primary" />
            )}
          </Stack>
        }
        content={false}
        secondary={
          <IconButton onClick={handleClose} size="small">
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

          <Box
            ref={gridRef}
            onScroll={handleScroll}
            sx={{
              flex: 1,
              overflowY: 'auto',
              px: 2,
              pb: 2
            }}
          >
            {loading && products.length === 0 ? (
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
                    <Grid item xs={6} sm={4} key={product.id}>
                      <Card
                        sx={{
                          cursor: 'pointer',
                          border: 2,
                          borderColor: isSelected ? 'primary.main' : 'divider',
                          bgcolor: isSelected ? 'action.selected' : 'background.paper',
                          '&:hover': {
                            borderColor: 'primary.main'
                          }
                        }}
                        onClick={() => handleToggleProduct(product)}
                      >
                        {product.image && (
                          <CardMedia
                            component="img"
                            height="100"
                            image={resolveProductImage(product.image)}
                            alt={product.name}
                            sx={{ objectFit: 'cover' }}
                          />
                        )}
                        <Box sx={{ p: 1 }}>
                          <Stack direction="row" spacing={0.5} alignItems="flex-start" justifyContent="space-between">
                            <Typography variant="caption" noWrap sx={{ flex: 1, fontSize: '0.75rem' }}>
                              {product.name}
                            </Typography>
                            <Checkbox
                              checked={isSelected}
                              size="small"
                              icon={<Box sx={{ width: 18, height: 18, border: 1, borderColor: 'divider', borderRadius: '50%' }} />}
                              checkedIcon={<IconCheck size={18} />}
                              sx={{ p: 0 }}
                            />
                          </Stack>
                          <Typography variant="body2" color="primary" fontWeight={600} sx={{ fontSize: '0.875rem', mt: 0.5 }}>
                            {formatPrice(product.price)}
                          </Typography>
                        </Box>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            )}

            {loading && products.length > 0 && (
              <Box display="flex" justifyContent="center" py={2}>
                <CircularProgress size={24} />
              </Box>
            )}
          </Box>

          {selectedProducts.length > 0 && (
            <Box sx={{ px: 2, py: 1.5, bgcolor: 'action.selected' }}>
              <Typography variant="body2" fontWeight={500}>
                {selectedProducts.length} produto{selectedProducts.length > 1 ? 's' : ''} selecionado{selectedProducts.length > 1 ? 's' : ''}
              </Typography>
            </Box>
          )}
        </CardContent>
        <Divider />
        <CardActions>
          <Grid container justifyContent="flex-end" spacing={1}>
            <Grid>
              <Button onClick={handleClose} disabled={submitting}>
                Cancelar
              </Button>
            </Grid>
            <Grid>
              <Button
                variant="contained"
                onClick={handleSendProducts}
                disabled={selectedProducts.length === 0 || submitting}
                startIcon={submitting ? <CircularProgress size={16} /> : <IconSend size={18} />}
              >
                Enviar {selectedProducts.length > 0 && `(${selectedProducts.length})`}
              </Button>
            </Grid>
          </Grid>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

ProductSelectorModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
