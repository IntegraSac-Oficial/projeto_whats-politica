import React, { useState, useEffect, useContext, useRef, useCallback } from "react";
import { useToast } from "../../hooks/useToast";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  InputAdornment,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  Box,
  Chip,
  Checkbox,
  CircularProgress,
  makeStyles,
} from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import ShoppingCartIcon from "@material-ui/icons/ShoppingCart";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  dialogPaper: {
    borderRadius: "10px",
    maxHeight: "80vh",
  },
  searchField: {
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  productCard: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    borderRadius: "10px",
    cursor: "pointer",
    border: `2px solid transparent`,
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
  productContent: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
  },
  priceContainer: {
    marginTop: "auto",
    paddingTop: theme.spacing(1),
  },
  gridContainer: {
    marginTop: theme.spacing(1),
    maxHeight: "50vh",
    overflowY: "auto",
    ...theme.scrollbarStyles,
  },
  emptyState: {
    textAlign: "center",
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  loadingMore: {
    display: "flex",
    justifyContent: "center",
    padding: theme.spacing(2),
  },
}));

const ProductSelectorModal = ({ open, onClose, ticketId }) => {
  const classes = useStyles();
  const toast = useToast();
  const { user } = useContext(AuthContext);
  const gridRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [searchParam, setSearchParam] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    if (open) {
      setProducts([]);
      setPageNumber(1);
      setSelectedProducts([]);
      setSearchParam("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    
    // Se searchParam está vazio, buscar todos os produtos imediatamente
    if (searchParam === "") {
      setProducts([]);
      setPageNumber(1);
      fetchProducts(1);
      return;
    }
    
    // Se há texto na busca, usar debounce
    setProducts([]);
    setPageNumber(1);
    const delayDebounceFn = setTimeout(() => {
      fetchProducts(1);
    }, 500);
    
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, open]);

  useEffect(() => {
    if (open && pageNumber > 1) {
      fetchProducts(pageNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber]);

  const fetchProducts = async (page = 1) => {
    try {
      setLoading(true);
      const { data } = await api.get("/products/", {
        params: { searchParam, isAvailable: true, pageNumber: page },
      });
      
      if (page === 1) {
        setProducts(data.records || []);
      } else {
        setProducts((prev) => [...prev, ...(data.records || [])]);
      }
      setHasMore(data.hasMore);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleScroll = useCallback((e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      setPageNumber((prev) => prev + 1);
    }
  }, [hasMore, loading]);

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
    if (selectedProducts.length === 0) {
      toast.error("Selecione pelo menos um produto");
      return;
    }

    if (!ticketId) {
      toast.error("Ticket não encontrado");
      return;
    }

    try {
      setLoading(true);
      const productIds = selectedProducts.map((p) => p.id);

      if (productIds.length === 1) {
        await api.post(`/products/${productIds[0]}/send`, { ticketId });
      } else {
        await api.post("/products/send-multiple", { ticketId, productIds });
      }

      toast.success("Produto(s) enviado(s) com sucesso!");
      onClose();
      setSelectedProducts([]);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        className: classes.dialogPaper,
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <ShoppingCartIcon />
          Selecionar Produtos
        </Box>
      </DialogTitle>
      <DialogContent>
        <TextField
          placeholder="Buscar produtos..."
          type="search"
          variant="outlined"
          size="small"
          fullWidth
          value={searchParam}
          onChange={(e) => setSearchParam(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon style={{ color: "gray" }} />
              </InputAdornment>
            ),
          }}
          className={classes.searchField}
        />

        {loading && products.length === 0 ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : products.length === 0 ? (
          <Box className={classes.emptyState}>
            <Typography variant="body1">
              Nenhum produto disponível encontrado
            </Typography>
          </Box>
        ) : (
          <div 
            ref={gridRef}
            className={classes.gridContainer}
            onScroll={handleScroll}
          >
            <Grid container spacing={2}>
              {products.map((product) => {
                const isSelected = selectedProducts.some((p) => p.id === product.id);
                return (
                  <Grid item xs={4} sm={3} key={product.id}>
                    <Card
                      className={`${classes.productCard} ${
                        isSelected ? classes.productCardSelected : ""
                      }`}
                      onClick={() => handleToggleProduct(product)}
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
                      <CardContent className={classes.productContent} style={{ padding: 8 }}>
                        <Box display="flex" alignItems="flex-start" justifyContent="space-between">
                          <Typography variant="caption" component="h2" noWrap style={{ fontSize: "0.75rem", flex: 1 }}>
                            {product.name}
                          </Typography>
                          <Checkbox
                            checked={isSelected}
                            icon={<CheckCircleIcon style={{ fontSize: 18 }} />}
                            checkedIcon={<CheckCircleIcon color="primary" style={{ fontSize: 18 }} />}
                            onChange={() => handleToggleProduct(product)}
                            onClick={(e) => e.stopPropagation()}
                            size="small"
                          />
                        </Box>
                        {product.description && (
                          <Typography variant="caption" color="textSecondary" style={{ fontSize: "0.7rem", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                            {product.description}
                          </Typography>
                        )}
                        <Box className={classes.priceContainer}>
                          <Typography variant="body2" color="primary" style={{ fontSize: "0.875rem", fontWeight: 600 }}>
                            {formatPrice(product.price)}
                          </Typography>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <Typography
                              variant="caption"
                              color="textSecondary"
                              style={{ textDecoration: "line-through", fontSize: "0.7rem" }}
                            >
                              {formatPrice(product.originalPrice)}
                            </Typography>
                          )}
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                );
              })}
            </Grid>
            {loading && products.length > 0 && (
              <Box className={classes.loadingMore}>
                <CircularProgress size={24} />
              </Box>
            )}
          </div>
        )}

        {selectedProducts.length > 0 && (
          <Box mt={2} p={2} bgcolor="action.selected" borderRadius={1}>
            <Typography variant="body2">
              {selectedProducts.length} produto(s) selecionado(s)
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="secondary">
          Cancelar
        </Button>
        <Button
          onClick={handleSendProducts}
          color="primary"
          variant="contained"
          disabled={selectedProducts.length === 0 || loading}
        >
          Enviar {selectedProducts.length > 0 ? `(${selectedProducts.length})` : ""}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ProductSelectorModal;
