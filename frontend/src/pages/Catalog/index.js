import React, { useState, useEffect, useReducer, useContext } from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { makeStyles, Paper, Button, Table, TableBody, TableCell, TableHead, TableRow, IconButton, TextField, InputAdornment, Chip, Grid, Card, CardContent, CardMedia, Typography, Box } from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import AddIcon from "@material-ui/icons/Add";
import CategoryIcon from "@material-ui/icons/Category";
import ShoppingCartIcon from "@material-ui/icons/ShoppingCart";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";

import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import ConfirmationModal from "../../components/ConfirmationModal";
import ProductModal from "../../components/ProductModal";
import ProductCategoryModal from "../../components/ProductCategoryModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { isArray } from "lodash";
import usePlans from "../../hooks/usePlans";

const reducer = (state, action) => {
  if (action.type === "LOAD_PRODUCTS") {
    const products = action.payload;
    const newProducts = [];

    if (isArray(products)) {
      products.forEach((product) => {
        const productIndex = state.findIndex((p) => p.id === product.id);
        if (productIndex !== -1) {
          state[productIndex] = { ...state[productIndex], ...product };
        } else {
          newProducts.push(product);
        }
      });
    }

    return [...state, ...newProducts];
  }

  if (action.type === "UPDATE_PRODUCTS") {
    const product = action.payload;
    const productIndex = state.findIndex((p) => p.id === product.id);

    if (productIndex !== -1) {
      state[productIndex] = { ...state[productIndex], ...product };
      return [...state];
    } else {
      return [product, ...state];
    }
  }

  if (action.type === "DELETE_PRODUCT") {
    const productId = action.payload;
    const productIndex = state.findIndex((p) => p.id === productId);
    if (productIndex !== -1) {
      state.splice(productIndex, 1);
    }
    return [...state];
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
  productCard: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    borderRadius: "10px",
  },
  productImage: {
    height: 200,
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
    marginTop: theme.spacing(2),
  },
}));

const Catalog = () => {
  const classes = useStyles();
  const toast = useToast();
  const history = useHistory();
  const { user, socket } = useContext(AuthContext);
  const { getPlanCompany } = usePlans();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [products, dispatch] = useReducer(reducer, []);
  const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'list'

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
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    if (pageNumber === 1) {
      dispatch({ type: "RESET" });
    }
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      fetchProducts();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, pageNumber]);

  useEffect(() => {
    const companyId = user.companyId;

    const onCompanyProduct = (data) => {
      if (data.action === "update" || data.action === "create") {
        dispatch({ type: "UPDATE_PRODUCTS", payload: data.record });
      }
      if (data.action === "delete") {
        dispatch({ type: "DELETE_PRODUCT", payload: +data.id });
      }
    };

    socket.on(`company-${companyId}-product`, onCompanyProduct);
    return () => {
      socket.off(`company-${companyId}-product`, onCompanyProduct);
    };
  }, [user, socket]);

  const fetchProducts = async (page = pageNumber) => {
    try {
      const { data } = await api.get("/products/", {
        params: { searchParam, pageNumber: page },
      });
      if (page === 1) {
        dispatch({ type: "RESET" });
      }
      dispatch({ type: "LOAD_PRODUCTS", payload: data.records || [] });
      setHasMore(data.hasMore);
      setLoading(false);
    } catch (err) {
      toastError(err);
      setLoading(false);
    }
  };

  const handleOpenProductModal = () => {
    setSelectedProduct(null);
    setProductModalOpen(true);
  };

  const handleCloseProductModal = () => {
    setSelectedProduct(null);
    setProductModalOpen(false);
  };

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleEditProduct = (product) => {
    setSelectedProduct(product);
    setProductModalOpen(true);
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await api.delete(`/products/${productId}`);
      toast.success("Produto excluído com sucesso");
      dispatch({ type: "DELETE_PRODUCT", payload: productId });
    } catch (err) {
      toastError(err);
    }
    setConfirmModalOpen(false);
    setDeletingProduct(null);
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  const renderGridView = () => {
    return (
      <Grid container spacing={3} className={classes.gridContainer}>
        {products.map((product) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={product.id}>
            <Card className={classes.productCard} variant="outlined">
              {product.image && (
                <Box style={{ width: "100%", overflow: "hidden", height: 200 }}>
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
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                </Box>
              )}
              <CardContent className={classes.productContent}>
                <Typography variant="h6" component="h2" gutterBottom>
                  {product.name}
                </Typography>
                {product.description && (
                  <Typography variant="body2" color="textSecondary" paragraph>
                    {product.description.substring(0, 100)}
                    {product.description.length > 100 ? "..." : ""}
                  </Typography>
                )}
                <Box className={classes.priceContainer}>
                  <Typography variant="h6" color="primary">
                    {formatPrice(product.price)}
                  </Typography>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <Typography variant="body2" color="textSecondary" style={{ textDecoration: "line-through" }}>
                      {formatPrice(product.originalPrice)}
                    </Typography>
                  )}
                  <Box display="flex" alignItems="center" mt={1}>
                    {product.isAvailable ? (
                      <Chip icon={<CheckCircleIcon />} label="Disponível" color="primary" size="small" />
                    ) : (
                      <Chip icon={<CancelIcon />} label="Indisponível" color="secondary" size="small" />
                    )}
                  </Box>
                </Box>
                <Box display="flex" gap={1} mt={2}>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => handleEditProduct(product)}
                    fullWidth
                  >
                    Editar
                  </Button>
                    <IconButton
                      color="secondary"
                      onClick={() => {
                        setDeletingProduct(product);
                        setConfirmModalOpen(true);
                      }}
                      size="small"
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  };

  const renderListView = () => {
    return (
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Imagem</TableCell>
            <TableCell>Nome</TableCell>
            <TableCell>Descrição</TableCell>
            <TableCell>Categoria</TableCell>
            <TableCell>Preço</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Ações</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {loading && products.length === 0 ? (
            <TableRowSkeleton columns={7} />
          ) : (
            products.map((product) => (
              <TableRow key={product.id}>
                <TableCell>
                  {product.image && (
                    <img
                      src={product.image}
                      alt={product.name}
                      style={{ width: 50, height: 50, objectFit: "cover", borderRadius: 4 }}
                    />
                  )}
                </TableCell>
                <TableCell>{product.name}</TableCell>
                <TableCell>
                  {product.description
                    ? product.description.substring(0, 50) + (product.description.length > 50 ? "..." : "")
                    : "-"}
                </TableCell>
                <TableCell>{product.category?.name || "-"}</TableCell>
                <TableCell>{formatPrice(product.price)}</TableCell>
                <TableCell>
                  {product.isAvailable ? (
                    <Chip icon={<CheckCircleIcon />} label="Disponível" color="primary" size="small" />
                  ) : (
                    <Chip icon={<CancelIcon />} label="Indisponível" color="secondary" size="small" />
                  )}
                </TableCell>
                <TableCell align="center" className={classes.actionsCell}>
                  <div className={classes.actionsContainer}>
                    <IconButton
                      size="small"
                      onClick={() => handleEditProduct(product)}
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => {
                        setDeletingProduct(product);
                        setConfirmModalOpen(true);
                      }}
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    );
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={deletingProduct ? `Excluir produto "${deletingProduct.name}"?` : ""}
        open={confirmModalOpen}
        onClose={() => {
          setConfirmModalOpen(false);
          setDeletingProduct(null);
        }}
        onConfirm={() => handleDeleteProduct(deletingProduct?.id)}
      >
        Esta ação não pode ser desfeita. Deseja continuar?
      </ConfirmationModal>

      {productModalOpen && (
        <ProductModal
          resetPagination={() => {
            dispatch({ type: "RESET" });
            setPageNumber(1);
            fetchProducts(1);
          }}
          open={productModalOpen}
          onClose={handleCloseProductModal}
          productId={selectedProduct && selectedProduct.id}
        />
      )}

      {categoryModalOpen && (
        <ProductCategoryModal
          resetPagination={() => {
            // Categoria não precisa atualizar produtos
          }}
          open={categoryModalOpen}
          onClose={() => setCategoryModalOpen(false)}
        />
      )}

      <MainHeader>
        <Title>
          <Box display="flex" alignItems="center" gap={1}>
            <ShoppingCartIcon />
            Catálogo de Produtos
          </Box>
        </Title>
        <MainHeaderButtonsWrapper>
          <TextField
            placeholder="Buscar produtos..."
            type="search"
            variant="outlined"
            size="small"
            value={searchParam}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: "gray" }} />
                </InputAdornment>
              ),
            }}
            className={classes.searchField}
          />
              <Button
                variant="outlined"
                onClick={() => setCategoryModalOpen(true)}
                className={classes.button}
                startIcon={<CategoryIcon />}
              >
                Categorias
              </Button>
              <Button
                variant="contained"
                onClick={handleOpenProductModal}
                color="primary"
                className={classes.button}
                startIcon={<AddIcon />}
              >
                Novo Produto
              </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.mainPaper} variant="outlined">
        {viewMode === "grid" ? renderGridView() : renderListView()}
        {loading && products.length > 0 && (
          <Box display="flex" justifyContent="center" mt={2}>
            <Typography>Carregando mais produtos...</Typography>
          </Box>
        )}
      </Paper>
    </MainContainer>
  );
};

export default Catalog;

