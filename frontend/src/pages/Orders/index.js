import React, { useState, useEffect, useReducer, useContext } from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import {
  makeStyles,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  Divider,
} from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import ReceiptIcon from "@material-ui/icons/Receipt";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import SendIcon from "@material-ui/icons/Send";
import ViewColumnIcon from "@material-ui/icons/ViewColumn";
import { TrendingUp } from "lucide-react";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";

import api from "../../services/api";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import ConfirmationModal from "../../components/ConfirmationModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { isArray } from "lodash";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import usePlans from "../../hooks/usePlans";

const reducer = (state, action) => {
  if (action.type === "LOAD_ORDERS") {
    const orders = action.payload;
    const newOrders = [];

    if (isArray(orders)) {
      orders.forEach((order) => {
        const orderIndex = state.findIndex((o) => o.id === order.id);
        if (orderIndex !== -1) {
          state[orderIndex] = { ...state[orderIndex], ...order };
        } else {
          newOrders.push(order);
        }
      });
    }

    return [...state, ...newOrders];
  }

  if (action.type === "UPDATE_ORDER") {
    const order = action.payload;
    const orderIndex = state.findIndex((o) => o.id === order.id);

    if (orderIndex !== -1) {
      state[orderIndex] = { ...state[orderIndex], ...order };
      return [...state];
    } else {
      return [order, ...state];
    }
  }

  if (action.type === "RESET") {
    return [];
  }

  return state;
};

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    overflowY: "auto",
    overflowX: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
    padding: theme.spacing(2),
  },
  searchField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  button: {
    borderRadius: "10px",
  },
  actionsCell: {
    whiteSpace: "nowrap",
  },
  actionsContainer: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    flexWrap: "nowrap",
  },
  filtersContainer: {
    display: "flex",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    flexWrap: "wrap",
  },
  filterField: {
    minWidth: 200,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  detailDialog: {
    "& .MuiDialog-paper": {
      borderRadius: "10px",
    },
  },
  orderItem: {
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
  },
}));

const Orders = () => {
  const classes = useStyles();
  const toast = useToast();
  const history = useHistory();
  const { user, socket } = useContext(AuthContext);
  const { getPlanCompany } = usePlans();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [orders, dispatch] = useReducer(reducer, []);
  const [confirmVoucherModalOpen, setConfirmVoucherModalOpen] = useState(false);
  const [confirmStatusModalOpen, setConfirmStatusModalOpen] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);

  useEffect(() => {
    async function checkPlan() {
      const companyId = user.companyId;
      if (!companyId) return;
      
      try {
        const planConfigs = await getPlanCompany(undefined, companyId);
        if (!planConfigs.plan.useSales) {
          toast.error(
            "Esta empresa não possui permissão para acessar o sistema de vendas! Estamos lhe redirecionando."
          );
          setTimeout(() => {
            history.push("/tickets");
          }, 2000);
          return;
        }
      } catch (err) {
        toastError(err);
      }
    }
    checkPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, history, getPlanCompany]);

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam, statusFilter]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      fetchOrders();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, pageNumber, statusFilter]);

  useEffect(() => {
    if (user && socket) {
      const onOrderEvent = (data) => {
        if (data.action === "update" || data.action === "create") {
          dispatch({ type: "UPDATE_ORDER", payload: data.record });
        }
      };

      socket.on(`company-${user.companyId}-order`, onOrderEvent);

      return () => {
        socket.off(`company-${user.companyId}-order`, onOrderEvent);
      };
    }
  }, [socket, user]);

  const fetchOrders = async (page = pageNumber) => {
    try {
      setLoading(true);
      const params = {
        searchParam,
        pageNumber: page,
      };

      if (statusFilter !== "all") {
        params.status = statusFilter;
      }

      const { data } = await api.get("/orders/", { params });
      if (page === 1) {
        dispatch({ type: "RESET" });
      }
      dispatch({ type: "LOAD_ORDERS", payload: data.records });
      setHasMore(data.hasMore);
      setLoading(false);
    } catch (err) {
      toastError(err);
      setLoading(false);
    }
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      setPageNumber((prev) => prev + 1);
    }
  };

  const handleViewDetails = async (order) => {
    try {
      const { data } = await api.get(`/orders/${order.id}`);
      setSelectedOrder(data);
      setDetailModalOpen(true);
    } catch (err) {
      toastError(err);
    }
  };

  const handleGenerateVoucher = (order) => {
    // Usar ticketId do pedido ou do ticket associado
    const ticketIdToUse = order.ticketId || order.ticket?.id;
    
    if (!ticketIdToUse) {
      toast.error("Este pedido não possui ticket associado");
      return;
    }

    setSelectedOrder(order);
    setConfirmVoucherModalOpen(true);
  };

  const confirmGenerateVoucher = async () => {
    if (!selectedOrder) return;
    
    const ticketIdToUse = selectedOrder.ticketId || selectedOrder.ticket?.id;
    
    try {
      await api.post(`/orders/${selectedOrder.id}/generate-voucher`, {
        ticketId: ticketIdToUse,
      });
      toast.success("Cupom enviado com sucesso via WhatsApp!");
    } catch (err) {
      toastError(err);
    } finally {
      setConfirmVoucherModalOpen(false);
      setSelectedOrder(null);
    }
  };

  const handleUpdateStatus = (orderId, newStatus) => {
    setPendingStatusChange({ orderId, newStatus });
    setConfirmStatusModalOpen(true);
  };

  const confirmUpdateStatus = async () => {
    if (!pendingStatusChange) return;
    
    const { orderId, newStatus } = pendingStatusChange;
    const statusLabel = getStatusLabel(newStatus);

    try {
      await api.put(`/orders/${orderId}/status`, { status: newStatus });
      toast.success(`Status alterado para "${statusLabel}" com sucesso!`);
      dispatch({ type: "RESET" });
      setPageNumber(1);
      fetchOrders(1);
    } catch (err) {
      toastError(err);
    } finally {
      setConfirmStatusModalOpen(false);
      setPendingStatusChange(null);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "default";
      case "confirmed":
        return "primary";
      case "cancelled":
        return "secondary";
      default:
        return "default";
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "pending":
        return "Pendente";
      case "confirmed":
        return "Confirmado";
      case "cancelled":
        return "Cancelado";
      default:
        return status;
    }
  };

  const handleViewInPipeline = (order) => {
    if (order.pipelineId && order.stageId) {
      // Redirecionar para o pipeline com o pedido selecionado
      history.push(`/pipeline?pipelineId=${order.pipelineId}&stageId=${order.stageId}&orderId=${order.id}`);
    } else {
      toast.warning("Este pedido não está vinculado a um pipeline");
    }
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={selectedOrder ? `Enviar cupom do pedido #${selectedOrder.orderNumber}?` : ""}
        open={confirmVoucherModalOpen}
        onClose={() => {
          setConfirmVoucherModalOpen(false);
          setSelectedOrder(null);
        }}
        onConfirm={confirmGenerateVoucher}
      >
        Deseja enviar o cupom digital deste pedido via WhatsApp?
      </ConfirmationModal>

      <ConfirmationModal
        title={pendingStatusChange ? `Alterar status para "${getStatusLabel(pendingStatusChange.newStatus)}"?` : ""}
        open={confirmStatusModalOpen}
        onClose={() => {
          setConfirmStatusModalOpen(false);
          setPendingStatusChange(null);
        }}
        onConfirm={confirmUpdateStatus}
      >
        Tem certeza que deseja alterar o status deste pedido?
      </ConfirmationModal>

      <MainHeader>
        <Title>Pedidos</Title>
        <MainHeaderButtonsWrapper>
          <TextField
            placeholder="Buscar pedidos..."
            variant="outlined"
            size="small"
            className={classes.searchField}
            value={searchParam}
            onChange={(e) => setSearchParam(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            style={{ marginRight: 8 }}
          />
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.mainPaper} onScroll={handleScroll}>
        <div className={classes.filtersContainer}>
          <FormControl variant="outlined" size="small" className={classes.filterField}>
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              label="Status"
            >
              <MenuItem value="all">Todos</MenuItem>
              <MenuItem value="pending">Pendente</MenuItem>
              <MenuItem value="confirmed">Confirmado</MenuItem>
              <MenuItem value="cancelled">Cancelado</MenuItem>
            </Select>
          </FormControl>
        </div>

        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Número</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell>Total</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Estágio</TableCell>
              <TableCell>Data</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && orders.length === 0 ? (
              <TableRowSkeleton columns={7} />
            ) : orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" style={{ padding: 40 }}>
                  <Typography variant="body1" color="textSecondary">
                    Nenhum pedido encontrado
                  </Typography>
                  <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
                    {searchParam || statusFilter !== "all"
                      ? "Tente ajustar os filtros de busca"
                      : "Crie um pedido a partir de um chat"}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>{order.orderNumber}</TableCell>
                  <TableCell>
                    {order.contact?.name || "Sem nome"}
                  </TableCell>
                  <TableCell>{formatPrice(order.total)}</TableCell>
                  <TableCell>
                    <Chip
                      label={getStatusLabel(order.status)}
                      color={getStatusColor(order.status)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    {order.stage ? (
                      <Chip
                        label={order.stage.name}
                        size="small"
                        style={{
                          backgroundColor: order.stage.color || "#64B5F6",
                          color: "white",
                          fontWeight: 500,
                        }}
                      />
                    ) : (
                      <Typography variant="body2" color="textSecondary">
                        Sem estágio
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    {format(new Date(order.createdAt), "dd/MM/yyyy HH:mm", {
                      locale: ptBR,
                    })}
                  </TableCell>
                  <TableCell align="center" className={classes.actionsCell}>
                    <div className={classes.actionsContainer}>
                      <IconButton
                        size="small"
                        onClick={() => handleViewDetails(order)}
                        title="Ver detalhes"
                      >
                        <ReceiptIcon fontSize="small" />
                      </IconButton>
                      {order.pipelineId && order.stageId && (
                        <IconButton
                          size="small"
                          onClick={() => handleViewInPipeline(order)}
                          title="Ver no Pipeline"
                          color="primary"
                        >
                          <TrendingUp size={16} />
                        </IconButton>
                      )}
                      <IconButton
                        size="small"
                        onClick={() => handleGenerateVoucher(order)}
                        title="Gerar cupom"
                        color="primary"
                      >
                        <SendIcon fontSize="small" />
                      </IconButton>
                      {order.status === "pending" && (
                        <>
                          <IconButton
                            size="small"
                            onClick={() => handleUpdateStatus(order.id, "confirmed")}
                            title="Confirmar"
                            color="primary"
                          >
                            <CheckCircleIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={() => handleUpdateStatus(order.id, "cancelled")}
                            title="Cancelar"
                            color="secondary"
                          >
                            <CancelIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
            {loading && orders.length > 0 && <TableRowSkeleton columns={7} />}
          </TableBody>
        </Table>
      </Paper>

      {/* Modal de Detalhes */}
      <Dialog
        open={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        maxWidth="sm"
        fullWidth
        className={classes.detailDialog}
      >
        <DialogTitle>Detalhes do Pedido</DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <>
              <Typography variant="h6" gutterBottom>
                Pedido #{selectedOrder.orderNumber}
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Cliente: {selectedOrder.contact?.name || "Sem nome"}
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Data:{" "}
                {format(new Date(selectedOrder.createdAt), "dd/MM/yyyy 'às' HH:mm", {
                  locale: ptBR,
                })}
              </Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Status: {getStatusLabel(selectedOrder.status)}
              </Typography>

              <Divider style={{ margin: "16px 0" }} />

              <Typography variant="subtitle1" gutterBottom>
                Itens:
              </Typography>
              {selectedOrder.items?.map((item, index) => (
                <div key={index} className={classes.orderItem}>
                  <Typography variant="body1">{item.productName}</Typography>
                  <Typography variant="body2" color="textSecondary">
                    {item.quantity} x {formatPrice(item.unitPrice)} = {formatPrice(item.totalPrice)}
                  </Typography>
                </div>
              ))}

              <Divider style={{ margin: "16px 0" }} />

              {selectedOrder.discount > 0 && (
                <>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1">Subtotal:</Typography>
                    <Typography variant="body1">
                      {formatPrice(Number(selectedOrder.total) + Number(selectedOrder.discount))}
                    </Typography>
                  </Box>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1">Desconto:</Typography>
                    <Typography variant="body1" color="error">
                      -{formatPrice(selectedOrder.discount)}
                    </Typography>
                  </Box>
                </>
              )}

              <Box display="flex" justifyContent="space-between">
                <Typography variant="h6">Total:</Typography>
                <Typography variant="h6" color="primary">
                  {formatPrice(selectedOrder.total)}
                </Typography>
              </Box>

              {selectedOrder.notes && (
                <>
                  <Divider style={{ margin: "16px 0" }} />
                  <Typography variant="subtitle2">Observações:</Typography>
                  <Typography variant="body2">{selectedOrder.notes}</Typography>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailModalOpen(false)}>Fechar</Button>
        </DialogActions>
      </Dialog>

    </MainContainer>
  );
};

export default Orders;

