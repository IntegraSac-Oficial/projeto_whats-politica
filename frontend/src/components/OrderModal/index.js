import React, { useState, useEffect, useContext, useRef } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import {
  TextField,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Grid,
  Typography,
  Box,
  Card,
  CardContent,
  CardMedia,
  Button,
  InputAdornment,
  Divider,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@material-ui/core";
import {
  Plus,
  Minus,
  Trash2,
  Search,
} from "lucide-react";
import SearchIcon from "@material-ui/icons/Search";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    overflow: "auto",
    ...theme.scrollbarStyles,
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
    overflow: "hidden",
  },
  formControl: {
    marginBottom: theme.spacing(1.5),
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
  searchField: {
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
    },
  },
  productCard: {
    cursor: "pointer",
    border: `2px solid ${theme.palette.divider}`,
    borderRadius: 12,
    "&:hover": {
      borderColor: theme.palette.primary.main,
    },
  },
  productCardSelected: {
    borderColor: theme.palette.primary.main,
    backgroundColor: theme.palette.action.selected,
  },
  productImage: {
    height: 70,
    width: "100%",
    objectFit: "cover",
    objectPosition: "center",
    display: "block",
    backgroundColor: "#f5f5f5",
  },
  selectedProductsContainer: {
    marginTop: theme.spacing(2),
    maxHeight: 300,
    overflowY: "auto",
    ...theme.scrollbarStyles,
  },
  selectedProductItem: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
  },
  quantityControl: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  totalContainer: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.action.hover,
    borderRadius: 12,
  },
}));

const OrderSchema = Yup.object().shape({
  discount: Yup.number().min(0, "Desconto deve ser maior ou igual a zero"),
  notes: Yup.string().max(1000, "Muito longo!"),
});

const OrderModal = ({ 
  open, 
  onClose, 
  ticketId, 
  contactId, 
  resetPagination,
  initialProducts = [], // Produtos iniciais (para conversão de oportunidade)
  onCustomSubmit = null, // Callback customizado (para conversão de oportunidade)
  title = "Criar Pedido" // Título customizado
}) => {
  const classes = useStyles();
  const toast = useToast();
  const { user } = useContext(AuthContext);

  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [searchParam, setSearchParam] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sendVoucherConfirmOpen, setSendVoucherConfirmOpen] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState(null);

  // Ref para rastrear os produtos iniciais já aplicados (para evitar reaplicar)
  const lastInitialProductsRef = useRef(null);
  // Flag para indicar se os produtos iniciais já foram aplicados
  const initialProductsAppliedRef = useRef(false);
  // Flag para indicar se o usuário já interagiu manualmente
  const userInteractedRef = useRef(false);

  // useEffect para quando o modal abre/fecha
  useEffect(() => {
    if (open) {
      fetchProducts();
      setSearchParam("");
      // Resetar flags quando abre
      lastInitialProductsRef.current = null;
      initialProductsAppliedRef.current = false;
      userInteractedRef.current = false;
    } else {
      // Resetar quando fechar
      setSelectedProducts([]);
      setSearchParam("");
      setSendVoucherConfirmOpen(false);
      setCreatedOrderId(null);
      lastInitialProductsRef.current = null;
      initialProductsAppliedRef.current = false;
      userInteractedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // useEffect para aplicar produtos iniciais quando chegarem (pode ser assíncrono)
  useEffect(() => {
    if (!open) return;
    
    // Se o usuário já interagiu manualmente, não fazer nada
    if (userInteractedRef.current) {
      return;
    }
    
    // Verificar se os produtos iniciais mudaram
    const currentProductsKey = initialProducts && initialProducts.length > 0 
      ? JSON.stringify(initialProducts.map(p => ({ id: p.id, quantity: p.quantity }))) 
      : 'empty';
    const lastProductsKey = lastInitialProductsRef.current && lastInitialProductsRef.current.length > 0
      ? JSON.stringify(lastInitialProductsRef.current.map(p => ({ id: p.id, quantity: p.quantity }))) 
      : 'empty';
    
    // Se os produtos mudaram, aplicar (especialmente importante quando muda de vazio para preenchido)
    if (currentProductsKey !== lastProductsKey) {
      if (initialProducts && initialProducts.length > 0) {
        // Se temos produtos e eles são diferentes dos últimos aplicados, aplicar
        const mappedProducts = initialProducts.map(p => ({
          ...p,
          quantity: p.quantity || 1
        }));
        setSelectedProducts(mappedProducts);
        lastInitialProductsRef.current = initialProducts;
        initialProductsAppliedRef.current = true;
        console.log("[OrderModal] Produtos iniciais aplicados:", mappedProducts);
      } else if (lastInitialProductsRef.current && lastInitialProductsRef.current.length > 0) {
        // Se produtos mudaram de preenchido para vazio (e ainda não aplicamos vazio), limpar
        // Mas só se o usuário não interagiu
        if (!initialProductsAppliedRef.current || selectedProducts.length === 0) {
          setSelectedProducts([]);
          lastInitialProductsRef.current = null;
          initialProductsAppliedRef.current = true;
        }
      } else {
        // Se não há produtos e nunca aplicamos nada, marcar como aplicado para evitar loops
        if (!initialProductsAppliedRef.current && selectedProducts.length === 0) {
          initialProductsAppliedRef.current = true;
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialProducts]);

  // useEffect para busca de produtos com debounce (quando searchParam muda)
  useEffect(() => {
    if (!open) return;
    
    // Se searchParam está vazio, buscar todos os produtos imediatamente
    if (searchParam === "") {
      fetchProducts();
      return;
    }
    
    // Se há texto na busca, usar debounce
    const delayDebounceFn = setTimeout(() => {
      fetchProducts();
    }, 500);
    
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, open]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/products/", {
        params: { searchParam, isAvailable: true },
      });
      setProducts(data.records || []);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = (product) => {
    // Marcar que o usuário interagiu manualmente
    userInteractedRef.current = true;
    setSelectedProducts((prev) => {
      const existing = prev.find((p) => p.id === product.id);
      if (existing) {
        return prev.map((p) =>
          p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
        );
      }
      return [
        ...prev,
        {
          ...product,
          quantity: 1,
        },
      ];
    });
  };

  const handleRemoveProduct = (productId) => {
    userInteractedRef.current = true; // Marcar interação do usuário
    setSelectedProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleUpdateQuantity = (productId, newQuantity) => {
    userInteractedRef.current = true; // Marcar interação do usuário
    if (newQuantity < 1) {
      handleRemoveProduct(productId);
      return;
    }
    setSelectedProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, quantity: newQuantity } : p))
    );
  };

  const calculateSubtotal = () => {
    return selectedProducts.reduce((sum, item) => {
      const price = Number(item.price) || 0;
      return sum + price * item.quantity;
    }, 0);
  };

  const calculateTotal = (discount = 0) => {
    const subtotal = calculateSubtotal();
    return Math.max(0, subtotal - discount);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  const handleSubmit = async (values) => {
    if (selectedProducts.length === 0) {
      toast.error("Selecione pelo menos um produto para criar o pedido");
      return;
    }

    // Validar ticket/contato apenas se não for conversão de oportunidade (onCustomSubmit)
    if (!onCustomSubmit && (!ticketId || !contactId)) {
      toast.error("Ticket ou contato não encontrado. Não é possível criar o pedido.");
      return;
    }

    // Validar se há desconto maior que o subtotal
    const subtotal = calculateSubtotal();
    const discount = Number(values.discount) || 0;
    if (discount > subtotal) {
      toast.error("O desconto não pode ser maior que o subtotal");
      return;
    }

    const items = selectedProducts.map((product) => ({
      productId: product.id,
      quantity: product.quantity,
      unitPrice: Number(product.price),
    }));

    const orderData = {
      items,
      discount: values.discount || 0,
      notes: values.notes || "",
    };

    // Se houver callback customizado (conversão de oportunidade), usar ele
    if (onCustomSubmit) {
      try {
        setSubmitting(true);
        await onCustomSubmit(orderData);
        // onCustomSubmit já fecha o modal e mostra mensagens
      } catch (err) {
        toastError(err);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Comportamento padrão: criar pedido normalmente
    try {
      setSubmitting(true);

      const fullOrderData = {
        contactId,
        ticketId,
        ...orderData
      };

      const { data: order } = await api.post("/orders", fullOrderData);

      toast.success("Pedido criado com sucesso!");

      // Perguntar se deseja enviar o cupom
      setCreatedOrderId(order.id);
      setSendVoucherConfirmOpen(true);
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const initialValues = {
    discount: 0,
    notes: "",
  };

  // Criar referência para a função de submit do Formik
  const submitFormRef = useRef(null);

  return (
    <StandardModal
      open={open}
      onClose={onClose}
      title={title}
      maxWidth="sm"
      showFooter={true}
      primaryButton={{
        text: submitting ? "Criando..." : "Criar Pedido",
        color: "primary",
        onClick: () => {
          if (submitFormRef.current) {
            submitFormRef.current();
          }
        },
        visible: true,
        disabled: submitting || selectedProducts.length === 0,
        loading: submitting,
      }}
      secondaryButton={{
        text: "Cancelar",
        color: "default",
        onClick: onClose,
        visible: true,
        disabled: submitting,
      }}
      closeOnConfirm={false}
    >
      <Formik
        initialValues={initialValues}
        validationSchema={OrderSchema}
        onSubmit={handleSubmit}
      >
        {({ values, errors, touched, setFieldValue, submitForm }) => {
          // Guardar função de submit na ref
          submitFormRef.current = submitForm;
          const subtotal = calculateSubtotal();
          const discount = Number(values.discount) || 0;
          const total = calculateTotal(discount);

          return (
            <Form className={classes.root}>
              <div className={classes.formContainer}>
                {/* Busca de produtos */}
                <TextField
                  className={classes.searchField}
                  placeholder="Buscar produtos..."
                  variant="outlined"
                  fullWidth
                  value={searchParam}
                  onChange={(e) => setSearchParam(e.target.value)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />

                {/* Lista de produtos disponíveis */}
                {loading ? (
                  <Box display="flex" justifyContent="center" p={2}>
                    <CircularProgress size={24} />
                  </Box>
                ) : (
                  <Grid container spacing={2}>
                    {products.length === 0 ? (
                      <Grid item xs={12}>
                        <Typography variant="body2" color="textSecondary" align="center" p={2}>
                          Nenhum produto encontrado
                        </Typography>
                      </Grid>
                    ) : (
                      products.map((product) => {
                        const isSelected = selectedProducts.some((p) => p.id === product.id);
                        return (
                          <Grid item xs={4} sm={3} key={product.id}>
                            <Card
                              className={`${classes.productCard} ${isSelected ? classes.productCardSelected : ""}`}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleAddProduct(product);
                              }}
                            >
                            {product.image && (
                              <Box style={{ width: "100%", overflow: "hidden", height: 70 }}>
                                <CardMedia
                                  component="img"
                                  className={classes.productImage}
                                  image={product.image}
                                  alt={product.name}
                                  style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    objectPosition: "center",
                                  }}
                                />
                              </Box>
                            )}
                            <CardContent style={{ padding: 8 }}>
                              <Typography variant="caption" noWrap style={{ fontSize: "0.75rem" }}>
                                {product.name}
                              </Typography>
                              <Typography variant="body2" color="primary" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                                {formatPrice(product.price)}
                              </Typography>
                            </CardContent>
                          </Card>
                        </Grid>
                      );
                    })
                    )}
                  </Grid>
                )}

                {/* Produtos selecionados */}
                {selectedProducts.length > 0 && (
                  <div className={classes.selectedProductsContainer}>
                    <Typography variant="h6" gutterBottom>
                      Produtos Selecionados
                    </Typography>
                    {selectedProducts.map((item) => (
                      <div key={item.id} className={classes.selectedProductItem}>
                        <Box flex={1}>
                          <Typography variant="body1">{item.name}</Typography>
                          <Typography variant="body2" color="textSecondary">
                            {formatPrice(item.price)} cada
                          </Typography>
                        </Box>
                        <div className={classes.quantityControl}>
                          <IconButton
                            size="small"
                            onClick={() =>
                              handleUpdateQuantity(item.id, item.quantity - 1)
                            }
                          >
                            <Minus size={16} />
                          </IconButton>
                          <Typography variant="body1" style={{ minWidth: 30, textAlign: "center" }}>
                            {item.quantity}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() =>
                              handleUpdateQuantity(item.id, item.quantity + 1)
                            }
                          >
                            <Plus size={16} />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => handleRemoveProduct(item.id)}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </div>
                        <Typography variant="h6" style={{ marginLeft: 16, minWidth: 100, textAlign: "right" }}>
                          {formatPrice(Number(item.price) * item.quantity)}
                        </Typography>
                      </div>
                    ))}
                  </div>
                )}

                <Divider style={{ margin: "16px 0" }} />

                {/* Campos do pedido */}
                <Field
                  as={TextField}
                  label="Desconto (R$)"
                  name="discount"
                  type="number"
                  variant="outlined"
                  fullWidth
                  className={`${classes.textField} ${classes.formControl}`}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">R$</InputAdornment>,
                  }}
                  error={touched.discount && !!errors.discount}
                  helperText={touched.discount && errors.discount}
                />

                <Field
                  as={TextField}
                  label="Observações"
                  name="notes"
                  multiline
                  rows={3}
                  variant="outlined"
                  fullWidth
                  className={`${classes.textField} ${classes.formControl}`}
                  error={touched.notes && !!errors.notes}
                  helperText={touched.notes && errors.notes}
                />

                {/* Total */}
                <div className={classes.totalContainer}>
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1">Subtotal:</Typography>
                    <Typography variant="body1">{formatPrice(subtotal)}</Typography>
                  </Box>
                  {discount > 0 && (
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body1">Desconto:</Typography>
                      <Typography variant="body1" color="error">
                        -{formatPrice(discount)}
                      </Typography>
                    </Box>
                  )}
                  <Divider style={{ margin: "8px 0" }} />
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="h6">Total:</Typography>
                    <Typography variant="h6" color="primary">
                      {formatPrice(total)}
                    </Typography>
                  </Box>
                </div>

                {/* Botões removidos - agora estão no StandardModal DialogActions */}
              </div>
            </Form>
          );
        }}
      </Formik>

      {/* Modal de confirmação para enviar cupom */}
      <Dialog
        open={sendVoucherConfirmOpen}
        onClose={() => {
          setSendVoucherConfirmOpen(false);
          setCreatedOrderId(null);
          onClose();
          setSelectedProducts([]);
          if (resetPagination) {
            resetPagination();
          }
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Enviar Cupom Digital?</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Deseja enviar o cupom digital do pedido via WhatsApp?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setSendVoucherConfirmOpen(false);
              setCreatedOrderId(null);
              onClose();
              setSelectedProducts([]);
              if (resetPagination) {
                resetPagination();
              }
            }}
          >
            Não, apenas criar pedido
          </Button>
          <Button
            onClick={async () => {
              try {
                await api.post(`/orders/${createdOrderId}/generate-voucher`, {
                  ticketId,
                });
                toast.success("Cupom enviado com sucesso!");
              } catch (err) {
                toastError(err);
              } finally {
                setSendVoucherConfirmOpen(false);
                setCreatedOrderId(null);
                onClose();
                setSelectedProducts([]);
                if (resetPagination) {
                  resetPagination();
                }
              }
            }}
            variant="contained"
            color="primary"
          >
            Sim, enviar cupom
          </Button>
        </DialogActions>
      </Dialog>
    </StandardModal>
  );
};

export default OrderModal;

