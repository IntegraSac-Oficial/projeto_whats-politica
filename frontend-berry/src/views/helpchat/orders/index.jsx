import { useEffect, useState, useCallback } from 'react';

// material-ui
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';

// assets
import FilterListIcon from '@mui/icons-material/FilterListTwoTone';
import PrintIcon from '@mui/icons-material/PrintTwoTone';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityTwoToneIcon from '@mui/icons-material/VisibilityTwoTone';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

// Status config
const statusConfig = {
  pending: { label: 'Pendente', color: 'warning', icon: <HourglassEmptyIcon /> },
  confirmed: { label: 'Confirmado', color: 'info', icon: <CheckCircleIcon /> },
  preparing: { label: 'Preparando', color: 'primary', icon: <LocalShippingIcon /> },
  shipped: { label: 'Enviado', color: 'secondary', icon: <LocalShippingIcon /> },
  delivered: { label: 'Entregue', color: 'success', icon: <CheckCircleIcon /> },
  cancelled: { label: 'Cancelado', color: 'error', icon: <CancelIcon /> }
};

// Table headers
const headCells = [
  { id: 'id', numeric: true, label: 'Pedido', align: 'center' },
  { id: 'customer', numeric: false, label: 'Cliente', align: 'left' },
  { id: 'items', numeric: true, label: 'Itens', align: 'center' },
  { id: 'total', numeric: true, label: 'Total', align: 'right' },
  { id: 'status', numeric: false, label: 'Status', align: 'center' },
  { id: 'createdAt', numeric: true, label: 'Data', align: 'center' }
];

// Table sort functions
function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}

const getComparator = (order, orderBy) =>
  order === 'desc' ? (a, b) => descendingComparator(a, b, orderBy) : (a, b) => -descendingComparator(a, b, orderBy);

function stableSort(array, comparator) {
  const stabilizedThis = array.map((el, index) => [el, index]);
  stabilizedThis.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });
  return stabilizedThis.map((el) => el[0]);
}

// ==============================|| TABLE HEAD ||============================== //

function EnhancedTableHead({ order, orderBy, onRequestSort }) {
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };

  return (
    <TableHead>
      <TableRow>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.align}
            sortDirection={orderBy === headCell.id ? order : false}
          >
            <TableSortLabel
              active={orderBy === headCell.id}
              direction={orderBy === headCell.id ? order : 'asc'}
              onClick={createSortHandler(headCell.id)}
            >
              {headCell.label}
              {orderBy === headCell.id ? (
                <Box component="span" sx={visuallyHidden}>
                  {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                </Box>
              ) : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>
          <Typography variant="h5">Ações</Typography>
        </TableCell>
      </TableRow>
    </TableHead>
  );
}

// ==============================|| ORDER DETAILS MODAL ||============================== //

const OrderDetailsModal = ({ open, onClose, order, onUpdateStatus }) => {
  const [newStatus, setNewStatus] = useState('');

  useEffect(() => {
    if (order) setNewStatus(order.status);
  }, [order]);

  if (!order) return null;

  const handleStatusChange = () => {
    onUpdateStatus(order.id, newStatus);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h4">Pedido #{order.id}</Typography>
          <Chip
            label={statusConfig[order.status]?.label || order.status}
            color={statusConfig[order.status]?.color || 'default'}
            size="small"
          />
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={3}>
          {/* Customer Info */}
          <Grid size={12} md={6}>
            <Typography variant="h5" gutterBottom>Cliente</Typography>
            <Stack spacing={1}>
              <Typography>{order.contact?.name || order.customerName || 'N/A'}</Typography>
              <Typography variant="body2" color="textSecondary">{order.contact?.number || order.customerPhone}</Typography>
              {order.deliveryAddress && (
                <Typography variant="body2" color="textSecondary">{order.deliveryAddress}</Typography>
              )}
            </Stack>
          </Grid>

          {/* Order Info */}
          <Grid size={12} md={6}>
            <Typography variant="h5" gutterBottom>Informações</Typography>
            <Stack spacing={1}>
              <Typography variant="body2">Data: {new Date(order.createdAt).toLocaleString('pt-BR')}</Typography>
              <Typography variant="body2">Pagamento: {order.paymentMethod || 'N/A'}</Typography>
              {order.notes && <Typography variant="body2">Obs: {order.notes}</Typography>}
            </Stack>
          </Grid>

          {/* Items */}
          <Grid size={12}>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h5" gutterBottom>Itens do Pedido</Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Produto</TableCell>
                    <TableCell align="center">Qtd</TableCell>
                    <TableCell align="right">Preço Unit.</TableCell>
                    <TableCell align="right">Subtotal</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(order.items || []).map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{item.product?.name || item.productName}</TableCell>
                      <TableCell align="center">{item.quantity}</TableCell>
                      <TableCell align="right">R$ {Number(item.unitPrice || item.price || 0).toFixed(2)}</TableCell>
                      <TableCell align="right">R$ {Number((item.quantity || 1) * (item.unitPrice || item.price || 0)).toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell colSpan={3} align="right"><strong>Total</strong></TableCell>
                    <TableCell align="right"><strong>R$ {Number(order.total || 0).toFixed(2)}</strong></TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </TableContainer>
          </Grid>

          {/* Status Update */}
          <Grid size={12}>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h5" gutterBottom>Atualizar Status</Typography>
            <Stack direction="row" spacing={2} alignItems="center">
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Novo Status</InputLabel>
                <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} label="Novo Status">
                  {Object.entries(statusConfig).map(([key, config]) => (
                    <MenuItem key={key} value={key}>{config.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="contained" onClick={handleStatusChange} disabled={newStatus === order.status}>
                Atualizar
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
        <Button variant="outlined" startIcon={<PrintIcon />}>Imprimir</Button>
      </DialogActions>
    </Dialog>
  );
};

// ==============================|| ORDERS PAGE ||============================== //

export default function OrdersPage() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('createdAt');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders');
      // API retorna { records, count, hasMore }
      const ordersList = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setOrders(ordersList);
    } catch (err) {
      console.error('Error fetching orders:', err);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Filter orders
  const filteredOrders = Array.isArray(orders) ? orders.filter((o) => {
    const matchSearch = !search || 
      (o.contact?.name || o.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
      String(o.id).includes(search);
    const matchStatus = !statusFilter || o.status === statusFilter;
    return matchSearch && matchStatus;
  }) : [];

  // Handlers
  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleViewOrder = (orderItem) => {
    setSelectedOrder(orderItem);
    setDetailsOpen(true);
  };

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: newStatus });
      fetchOrders();
    } catch (err) {
      console.error('Error updating order status:', err);
    }
  };

  const handleSendVoucher = async (orderItem) => {
    // Se o pedido tem ticketId, usa ele. Senão, tenta buscar um ticket do contato
    let ticketId = orderItem.ticketId;
    
    if (!ticketId && orderItem.contactId) {
      // Tenta buscar um ticket aberto do contato
      try {
        const { data } = await api.get('/tickets', { 
          params: { contactId: orderItem.contactId, status: 'open' } 
        });
        const tickets = Array.isArray(data?.tickets) ? data.tickets : (Array.isArray(data) ? data : []);
        if (tickets.length > 0) {
          ticketId = tickets[0].id;
        }
      } catch (err) {
        console.error('Error fetching tickets:', err);
      }
    }
    
    if (!ticketId) {
      alert('Não foi possível encontrar uma conversa ativa com este cliente para enviar o cupom.');
      return;
    }
    
    try {
      await api.post(`/orders/${orderItem.id}/generate-voucher`, { ticketId });
      alert('Cupom enviado com sucesso via WhatsApp!');
    } catch (err) {
      console.error('Error sending voucher:', err);
      alert('Erro ao enviar cupom. Verifique se há uma conversa ativa com o cliente.');
    }
  };

  const emptyRows = page > 0 ? Math.max(0, (1 + page) * rowsPerPage - filteredOrders.length) : 0;

  return (
    <MainCard content={false}>
      <CardContent>
        <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Stack direction="row" spacing={2}>
              <TextField
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar pedido..."
                value={search}
                size="small"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    )
                  }
                }}
              />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  label="Status"
                >
                  <MenuItem value="">Todos</MenuItem>
                  {Object.entries(statusConfig).map(([key, config]) => (
                    <MenuItem key={key} value={key}>{config.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          </Grid>
          <Grid sx={{ textAlign: 'right' }} size={{ xs: 12, sm: 6 }}>
            <Tooltip title="Filtros">
              <IconButton size="large">
                <FilterListIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Imprimir">
              <IconButton size="large">
                <PrintIcon />
              </IconButton>
            </Tooltip>
          </Grid>
        </Grid>
      </CardContent>

      {/* Table */}
      <TableContainer>
        <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
          <EnhancedTableHead
            order={order}
            orderBy={orderBy}
            onRequestSort={handleRequestSort}
          />
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography>Carregando...</Typography>
                </TableCell>
              </TableRow>
            ) : filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="textSecondary">Nenhum pedido encontrado</Typography>
                </TableCell>
              </TableRow>
            ) : (
              stableSort(filteredOrders, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((row) => (
                  <TableRow hover key={row.id}>
                    <TableCell align="center">
                      <Typography variant="h5">#{row.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="h5">{row.contact?.name || row.customerName || 'N/A'}</Typography>
                      <Typography variant="body2" color="textSecondary">
                        {row.contact?.number || row.customerPhone}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      {(row.items || []).length}
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="h5">R$ {Number(row.total || 0).toFixed(2)}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={statusConfig[row.status]?.label || row.status}
                        color={statusConfig[row.status]?.color || 'default'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell align="center">
                      {new Date(row.createdAt).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell align="center" sx={{ pr: 3 }}>
                      <Stack direction="row" spacing={0.5} justifyContent="center">
                        <Tooltip title="Ver detalhes">
                          <IconButton 
                            size="small" 
                            onClick={() => handleViewOrder(row)}
                            sx={{ 
                              color: 'primary.main',
                              '&:hover': { bgcolor: 'primary.light', color: 'primary.dark' }
                            }}
                          >
                            <VisibilityTwoToneIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Enviar cupom via WhatsApp">
                          <IconButton 
                            size="small"
                            onClick={() => handleSendVoucher(row)}
                            sx={{ 
                              color: 'success.main',
                              '&:hover': { bgcolor: 'success.light', color: 'success.dark' }
                            }}
                          >
                            <WhatsAppIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {row.status === 'pending' && (
                          <Tooltip title="Confirmar pedido">
                            <IconButton 
                              size="small"
                              onClick={() => handleUpdateStatus(row.id, 'confirmed')}
                              sx={{ 
                                color: 'info.main',
                                '&:hover': { bgcolor: 'info.light', color: 'info.dark' }
                              }}
                            >
                              <CheckCircleIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {(row.status === 'confirmed' || row.status === 'preparing') && (
                          <Tooltip title="Marcar como enviado">
                            <IconButton 
                              size="small"
                              onClick={() => handleUpdateStatus(row.id, 'shipped')}
                              sx={{ 
                                color: 'success.main',
                                '&:hover': { bgcolor: 'success.light', color: 'success.dark' }
                              }}
                            >
                              <LocalShippingIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {row.status !== 'cancelled' && row.status !== 'delivered' && (
                          <Tooltip title="Cancelar pedido">
                            <IconButton 
                              size="small"
                              onClick={() => handleUpdateStatus(row.id, 'cancelled')}
                              sx={{ 
                                color: 'error.main',
                                '&:hover': { bgcolor: 'error.light', color: 'error.dark' }
                              }}
                            >
                              <CancelIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
            )}
            {emptyRows > 0 && (
              <TableRow sx={{ height: 53 * emptyRows }}>
                <TableCell colSpan={7} />
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={filteredOrders.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
        labelRowsPerPage="Linhas por página"
      />

      {/* Order Details Modal */}
      <OrderDetailsModal
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        order={selectedOrder}
        onUpdateStatus={handleUpdateStatus}
      />
    </MainCard>
  );
}