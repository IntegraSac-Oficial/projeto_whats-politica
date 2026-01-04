import React, { useState, useEffect, useReducer, useContext, useRef } from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";
import { makeStyles, Paper, Button, Table, TableBody, TableCell, TableHead, TableRow, IconButton, TextField, InputAdornment, Chip, Grid, Card, CardContent, CardMedia, Typography, Box, Tabs, Tab, FormControl, InputLabel, Select, MenuItem, CircularProgress, useTheme } from "@material-ui/core";
import SearchIcon from "@material-ui/icons/Search";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import AddIcon from "@material-ui/icons/Add";
import CategoryIcon from "@material-ui/icons/Category";
import ShoppingCartIcon from "@material-ui/icons/ShoppingCart";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import ArrowUpwardIcon from "@material-ui/icons/ArrowUpward";
import ArrowDownwardIcon from "@material-ui/icons/ArrowDownward";
import BarChartIcon from "@material-ui/icons/BarChart";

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
import StandardModal from "../../components/ui/StandardModal";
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
    height: 120,
    width: "100%",
    objectFit: "cover",
    objectPosition: "center",
    display: "block",
    backgroundColor: theme.palette.background.contrast || theme.palette.background.default,
  },
  productContent: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    minHeight: 180, // Altura mínima para padronizar posição dos botões
  },
  priceContainer: {
    marginTop: "auto",
    paddingTop: theme.spacing(1),
  },
  gridContainer: {
    marginTop: theme.spacing(2),
  },
  tabs: {
    borderBottom: `1px solid ${theme.palette.divider}`,
    marginBottom: theme.spacing(2),
  },
  categoryCard: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    borderRadius: "10px",
    cursor: "pointer",
    transition: "transform 0.2s, box-shadow 0.2s",
    "&:hover": {
      transform: "translateY(-4px)",
      boxShadow: theme.shadows[4],
    },
  },
  categoryImage: {
    height: 100,
    width: "100%",
    objectFit: "cover",
    objectPosition: "center",
    backgroundColor: theme.palette.background.contrast || theme.palette.background.default,
  },
  categoryContent: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    minHeight: 180, // Altura mínima para padronizar posição dos botões
  },
  filterContainer: {
    marginBottom: theme.spacing(2),
  },
}));

const Catalog = () => {
  const classes = useStyles();
  const theme = useTheme();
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
  const [tabValue, setTabValue] = useState(0); // 0 = Produtos, 1 = Categorias
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedCategoryForEdit, setSelectedCategoryForEdit] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);
  const [categoryConfirmModalOpen, setCategoryConfirmModalOpen] = useState(false);
  const [categoryStats, setCategoryStats] = useState(null);
  const [statsModalOpen, setStatsModalOpen] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(new Set());
  const categoriesCacheRef = useRef({ data: null, timestamp: null });
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [showBulkProductActions, setShowBulkProductActions] = useState(false);
  const [productStats, setProductStats] = useState(null);
  const [productStatsModalOpen, setProductStatsModalOpen] = useState(false);
  const [productStatsLoading, setProductStatsLoading] = useState(false);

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
    // Sempre carregar categorias para o filtro funcionar
    fetchCategories(false, false); // Não incluir children para o filtro, usar cache
    if (tabValue === 0) {
      fetchProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tabValue === 1) {
      fetchCategories(true, false); // Incluir children, usar cache se disponível
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabValue]);

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam, selectedCategory]);

  useEffect(() => {
    if (tabValue === 0) {
      if (pageNumber === 1) {
        dispatch({ type: "RESET" });
      }
      setLoading(true);
      const delayDebounceFn = setTimeout(() => {
        fetchProducts();
      }, 500);
      return () => clearTimeout(delayDebounceFn);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParam, pageNumber, selectedCategory, tabValue]);

  useEffect(() => {
    const companyId = user.companyId;

    const onCompanyProduct = (data) => {
      if (data.action === "update" || data.action === "create") {
        dispatch({ type: "UPDATE_PRODUCTS", payload: data.record });
      }
      if (data.action === "delete") {
        dispatch({ type: "DELETE_PRODUCT", payload: +data.id });
      }
      if (data.action === "bulkUpdate" && data.products) {
        // Atualizar múltiplos produtos
        data.products.forEach((product) => {
          dispatch({ type: "UPDATE_PRODUCTS", payload: product });
        });
      }
    };

    const onCompanyProductCategory = (data) => {
      if (tabValue === 1 || tabValue === 0) {
        // Atualizar categorias quando houver mudanças (force refresh)
        fetchCategories(tabValue === 1, true);
      }
    };

    socket.on(`company-${companyId}-product`, onCompanyProduct);
    socket.on(`company-${companyId}-productCategory`, onCompanyProductCategory);
    return () => {
      socket.off(`company-${companyId}-product`, onCompanyProduct);
      socket.off(`company-${companyId}-productCategory`, onCompanyProductCategory);
    };
  }, [user, socket, tabValue]);

  const fetchProducts = async (page = pageNumber) => {
    try {
      setLoading(true);
      const params = { searchParam, pageNumber: page };
      if (selectedCategory) {
        params.categoryId = selectedCategory;
      }
      const { data } = await api.get("/products/", { params });
      if (page === 1) {
        dispatch({ type: "RESET" });
      }
      dispatch({ type: "LOAD_PRODUCTS", payload: data.records || [] });
      setHasMore(data.hasMore);
      setLoading(false);
    } catch (err) {
      toastError(err, toast);
      setLoading(false);
    }
  };

  const fetchCategories = async (includeChildren = true, forceRefresh = false) => {
    try {
      // Verificar cache
      const now = Date.now();
      const cache = categoriesCacheRef.current;
      if (!forceRefresh && cache.data && cache.timestamp && (now - cache.timestamp) < CACHE_DURATION) {
        setCategories(cache.data);
        setCategoriesLoading(false);
        return;
      }

      setCategoriesLoading(true);
      const { data } = await api.get("/product-categories/", {
        params: { pageNumber: 1, includeChildren: includeChildren ? "true" : "false" },
      });
      const categoriesData = data.records || [];
      setCategories(categoriesData);
      
      // Atualizar cache
      categoriesCacheRef.current = {
        data: categoriesData,
        timestamp: now
      };
      
      setCategoriesLoading(false);
    } catch (err) {
      toastError(err, toast);
      setCategoriesLoading(false);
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
      // Remover da seleção se estiver selecionado
      setSelectedProducts((prev) => prev.filter((id) => id !== productId));
    } catch (err) {
      toastError(err, toast);
    }
    setConfirmModalOpen(false);
    setDeletingProduct(null);
  };

  const handleToggleProductSelection = (productId) => {
    setSelectedProducts((prev) => {
      if (prev.includes(productId)) {
        const newSelection = prev.filter((id) => id !== productId);
        setShowBulkProductActions(newSelection.length > 0);
        return newSelection;
      } else {
        const newSelection = [...prev, productId];
        setShowBulkProductActions(true);
        return newSelection;
      }
    });
  };

  const handleBulkUpdateProducts = async (updates) => {
    try {
      if (selectedProducts.length === 0) {
        toast.error("Selecione pelo menos um produto");
        return;
      }
      await api.post("/products/bulk-update", {
        productIds: selectedProducts,
        updates,
      });
      toast.success(`${selectedProducts.length} produto(s) atualizado(s) com sucesso`);
      setSelectedProducts([]);
      setShowBulkProductActions(false);
      // Recarregar produtos
      dispatch({ type: "RESET" });
      setPageNumber(1);
      fetchProducts(1);
    } catch (err) {
      toastError(err, toast);
    }
  };

  const handleViewProductStats = async () => {
    try {
      setProductStatsLoading(true);
      setProductStatsModalOpen(true);
      const params = selectedCategory ? { categoryId: selectedCategory } : {};
      const { data } = await api.get("/products/stats", { params });
      setProductStats(data);
    } catch (err) {
      toastError(err, toast);
      setProductStatsModalOpen(false);
    } finally {
      setProductStatsLoading(false);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(price);
  };

  const getStatBoxColor = (lightColor, darkColor) => {
    return theme.palette.type === "dark" ? darkColor : lightColor;
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    if (newValue === 1) {
      fetchCategories(true, false); // Usar cache se disponível
    }
  };

  const handleOpenCategoryModal = (category = null) => {
    setSelectedCategoryForEdit(category);
    setCategoryModalOpen(true);
  };

  const handleCloseCategoryModal = () => {
    setSelectedCategoryForEdit(null);
    setCategoryModalOpen(false);
    if (tabValue === 1) {
      fetchCategories(true, true); // Force refresh após criar/editar
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    try {
      await api.delete(`/product-categories/${categoryId}`);
      toast.success("Categoria excluída com sucesso");
      fetchCategories(true, true); // Force refresh
    } catch (err) {
      const errorMessage = err.response?.data?.message || err.response?.data?.error || "Erro ao excluir categoria";
      if (errorMessage.includes("ERR_CATEGORY_HAS_PRODUCTS") || errorMessage.includes("produto")) {
        toast.error("Não é possível excluir uma categoria que possui produtos associados. Remova ou mova os produtos antes de excluir.");
      } else {
        toastError(err, toast);
      }
    }
    setCategoryConfirmModalOpen(false);
    setDeletingCategory(null);
  };

  const handleCategoryFilterChange = (event) => {
    const categoryId = event.target.value === "" ? null : event.target.value;
    setSelectedCategory(categoryId);
    setPageNumber(1);
  };

  const handleMoveCategory = async (categoryId, direction) => {
    try {
      setReordering(true);
      const currentIndex = categories.findIndex((c) => c.id === categoryId);
      if (currentIndex === -1) return;

      const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
      if (newIndex < 0 || newIndex >= categories.length) {
        setReordering(false);
        return;
      }

      const newCategories = [...categories];
      const [movedCategory] = newCategories.splice(currentIndex, 1);
      newCategories.splice(newIndex, 0, movedCategory);

      // Atualizar ordem
      const reorderData = newCategories.map((cat, index) => ({
        id: cat.id,
        order: index + 1,
      }));

      await api.post("/product-categories/reorder", { categories: reorderData });
      toast.success("Ordem atualizada com sucesso");
      fetchCategories(true, true); // Force refresh
    } catch (err) {
      toastError(err, toast);
    } finally {
      setReordering(false);
    }
  };

  const handleViewStats = async (categoryId) => {
    try {
      setStatsLoading(true);
      setStatsModalOpen(true);
      const { data } = await api.get(`/product-categories/${categoryId}/stats`);
      setCategoryStats(data);
    } catch (err) {
      toastError(err, toast);
      setStatsModalOpen(false);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleToggleCategorySelection = (categoryId) => {
    setSelectedCategories((prev) => {
      if (prev.includes(categoryId)) {
        const newSelection = prev.filter((id) => id !== categoryId);
        setShowBulkActions(newSelection.length > 0);
        return newSelection;
      } else {
        const newSelection = [...prev, categoryId];
        setShowBulkActions(true);
        return newSelection;
      }
    });
  };

  const handleBulkUpdate = async (updates) => {
    try {
      if (selectedCategories.length === 0) {
      toast.error("Selecione pelo menos uma categoria");
      return;
      }
      await api.post("/product-categories/bulk-update", {
        categoryIds: selectedCategories,
        updates,
      });
      toast.success(`${selectedCategories.length} categoria(s) atualizada(s) com sucesso`);
      setSelectedCategories([]);
      setShowBulkActions(false);
      fetchCategories(true, true); // Force refresh após atualização
    } catch (err) {
      toastError(err, toast);
    }
  };

  const handleToggleExpand = (categoryId) => {
    setExpandedCategories((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
  };

  const renderCategoryWithChildren = (category, level = 0) => {
    // Buscar subcategorias da lista completa
    const subcategories = categories.filter((cat) => cat.parentId === category.id);
    const hasChildren = subcategories.length > 0;
    const isExpanded = expandedCategories.has(category.id);
    const isSelected = selectedCategories.includes(category.id);

    return (
      <React.Fragment key={category.id}>
        <Grid item xs={6} sm={4} md={3} lg={2}>
          <Card
            className={classes.categoryCard}
            variant="outlined"
            style={{
              marginLeft: level * 15,
              borderLeft: level > 0 ? "2px solid #1976d2" : "none",
              backgroundColor: isSelected 
                ? (theme.palette.type === "dark" ? "rgba(25, 118, 210, 0.2)" : "#e3f2fd")
                : theme.palette.background.paper,
            }}
          >
            <Box display="flex" alignItems="center" p={0.5}>
              <IconButton
                size="small"
                onClick={() => handleToggleCategorySelection(category.id)}
                style={{ marginRight: 4, padding: 4 }}
              >
                {isSelected ? (
                  <CheckCircleIcon color="primary" />
                ) : (
                  <Box
                      style={{
                        width: 20,
                        height: 20,
                        border: `2px solid ${theme.palette.divider}`,
                        borderRadius: 4,
                      }}
                  />
                )}
              </IconButton>
              {hasChildren && (
                <IconButton
                  size="small"
                  onClick={() => handleToggleExpand(category.id)}
                  style={{ marginRight: 4 }}
                >
                  {isExpanded ? <ArrowDownwardIcon /> : <ArrowUpwardIcon style={{ transform: "rotate(180deg)" }} />}
                </IconButton>
              )}
            </Box>
            <Box style={{ width: "100%", overflow: "hidden", height: 100, backgroundColor: category.image ? "transparent" : theme.palette.background.contrast || theme.palette.background.default }}>
              {category.image ? (
                <img
                  src={category.image}
                  alt={category.name}
                  className={classes.categoryImage}
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              ) : null}
            </Box>
            <CardContent className={classes.categoryContent} style={{ padding: 12 }}>
              <Typography variant="subtitle1" component="h2" gutterBottom style={{ fontSize: "0.95rem", fontWeight: 600 }}>
                {category.name}
                {category.parent && (
                  <Typography variant="caption" color="textSecondary" display="block" style={{ fontSize: "0.7rem" }}>
                    Subcategoria de: {category.parent.name}
                  </Typography>
                )}
              </Typography>
              {category.description && (
                <Typography variant="caption" color="textSecondary" paragraph style={{ fontSize: "0.75rem" }}>
                  {category.description.substring(0, 60)}
                  {category.description.length > 60 ? "..." : ""}
                </Typography>
              )}
              <Box display="flex" alignItems="center" justifyContent="space-between" mt={0.5} flexWrap="wrap" gap={0.5}>
                <Chip
                  label={`${category.productCount || 0} produto(s)`}
                  size="small"
                  color="primary"
                  variant="outlined"
                  style={{ fontSize: "0.65rem", height: 20 }}
                />
                {category.isActive ? (
                  <Chip icon={<CheckCircleIcon style={{ fontSize: 14 }} />} label="Ativa" color="primary" size="small" style={{ fontSize: "0.65rem", height: 20 }} />
                ) : (
                  <Chip icon={<CancelIcon style={{ fontSize: 14 }} />} label="Inativa" color="secondary" size="small" style={{ fontSize: "0.65rem", height: 20 }} />
                )}
              </Box>
              {hasChildren && (
                <Box mt={0.5}>
                  <Chip
                    label={`${subcategories.length} subcategoria(s)`}
                    size="small"
                    variant="outlined"
                    style={{ fontSize: "0.65rem", height: 20 }}
                  />
                </Box>
              )}
              <Box display="flex" flexDirection="column" gap={0.5} mt="auto" style={{ marginTop: "auto" }}>
                <Box display="flex" gap={0.5} flexWrap="wrap">
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<EditIcon style={{ fontSize: 16 }} />}
                    onClick={() => handleOpenCategoryModal(category)}
                    style={{ flex: 1, fontSize: "0.75rem", padding: "4px 8px", minWidth: "auto" }}
                  >
                    Editar
                  </Button>
                  <IconButton
                    size="small"
                    onClick={() => handleViewStats(category.id)}
                    color="primary"
                    title="Ver estatísticas"
                    style={{ padding: 4 }}
                  >
                    <BarChartIcon style={{ fontSize: 18 }} />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleMoveCategory(category.id, "up")}
                    disabled={reordering || categories.findIndex((c) => c.id === category.id) === 0}
                    title="Mover para cima"
                    style={{ padding: 4 }}
                  >
                    <ArrowUpwardIcon style={{ fontSize: 18 }} />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => handleMoveCategory(category.id, "down")}
                    disabled={
                      reordering ||
                      categories.findIndex((c) => c.id === category.id) === categories.length - 1
                    }
                    title="Mover para baixo"
                    style={{ padding: 4 }}
                  >
                    <ArrowDownwardIcon style={{ fontSize: 18 }} />
                  </IconButton>
                  <IconButton
                    color="secondary"
                    onClick={() => {
                      setDeletingCategory(category);
                      setCategoryConfirmModalOpen(true);
                    }}
                    size="small"
                    title="Excluir"
                    style={{ padding: 4 }}
                  >
                    <DeleteOutlineIcon style={{ fontSize: 18 }} />
                  </IconButton>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        {hasChildren && isExpanded && subcategories.map((child) => renderCategoryWithChildren(child, level + 1))}
      </React.Fragment>
    );
  };

  const renderGridView = () => {
    const isSelected = (productId) => selectedProducts.includes(productId);

    return (
      <>
        {showBulkProductActions && selectedProducts.length > 0 && (
          <Box
            p={2}
            mb={2}
            style={{
              backgroundColor: theme.palette.type === "dark" 
                ? "rgba(25, 118, 210, 0.2)" 
                : "#e3f2fd",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography variant="body1">
              {selectedProducts.length} produto(s) selecionado(s)
            </Typography>
            <Box display="flex" gap={1}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isAvailable: true })}
              >
                Ativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isAvailable: false })}
              >
                Desativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isHighlighted: true })}
              >
                Destacar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isHighlighted: false })}
              >
                Remover Destaque
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isPromotion: true })}
              >
                Promoção
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isPromotion: false })}
              >
                Remover Promoção
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setSelectedProducts([]);
                  setShowBulkProductActions(false);
                }}
              >
                Cancelar
              </Button>
            </Box>
          </Box>
        )}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="body2" color="textSecondary">
            {products.length} produto(s) encontrado(s)
          </Typography>
          <Box display="flex" gap={1}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<BarChartIcon />}
              onClick={handleViewProductStats}
            >
              Estatísticas
            </Button>
          </Box>
        </Box>
        <Grid container spacing={2} className={classes.gridContainer}>
          {products.map((product) => {
            const selected = isSelected(product.id);
            return (
              <Grid item xs={6} sm={4} md={3} lg={2} key={product.id}>
                <Card
                  className={classes.productCard}
                  variant="outlined"
            style={{
              backgroundColor: selected 
                ? (theme.palette.type === "dark" ? "rgba(25, 118, 210, 0.2)" : "#e3f2fd")
                : theme.palette.background.paper,
            }}
                >
                  <Box display="flex" alignItems="center" p={0.5}>
                    <IconButton
                      size="small"
                      onClick={() => handleToggleProductSelection(product.id)}
                      style={{ marginRight: 4, padding: 4 }}
                    >
                      {selected ? (
                        <CheckCircleIcon color="primary" />
                      ) : (
                        <Box
                      style={{
                        width: 20,
                        height: 20,
                        border: `2px solid ${theme.palette.divider}`,
                        borderRadius: 4,
                      }}
                        />
                      )}
                    </IconButton>
                  </Box>
                  <Box style={{ width: "100%", overflow: "hidden", height: 120, backgroundColor: product.image ? "transparent" : theme.palette.background.contrast || theme.palette.background.default }}>
                    {product.image ? (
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
                    ) : null}
                  </Box>
                  <CardContent className={classes.productContent} style={{ padding: 12 }}>
                    <Typography variant="subtitle1" component="h2" gutterBottom style={{ fontSize: "0.95rem", fontWeight: 600 }}>
                      {product.name}
                    </Typography>
                    {product.description && (
                      <Typography variant="caption" color="textSecondary" paragraph style={{ fontSize: "0.75rem" }}>
                        {product.description.substring(0, 60)}
                        {product.description.length > 60 ? "..." : ""}
                      </Typography>
                    )}
                    <Box className={classes.priceContainer}>
                      <Typography variant="subtitle2" color="primary" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                        {formatPrice(product.price)}
                      </Typography>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <Typography variant="body2" color="textSecondary" style={{ textDecoration: "line-through" }}>
                          {formatPrice(product.originalPrice)}
                        </Typography>
                      )}
                      <Box display="flex" alignItems="center" gap={0.5} mt={0.5} flexWrap="wrap">
                        {product.isAvailable ? (
                          <Chip icon={<CheckCircleIcon style={{ fontSize: 14 }} />} label="Disponível" color="primary" size="small" style={{ fontSize: "0.65rem", height: 20 }} />
                        ) : (
                          <Chip icon={<CancelIcon style={{ fontSize: 14 }} />} label="Indisponível" color="secondary" size="small" style={{ fontSize: "0.65rem", height: 20 }} />
                        )}
                        {product.isHighlighted && (
                          <Chip label="Destaque" size="small" style={{ backgroundColor: "#ff9800", color: "white", fontSize: "0.65rem", height: 20 }} />
                        )}
                        {product.isPromotion && (
                          <Chip label="Promoção" size="small" style={{ backgroundColor: "#9c27b0", color: "white", fontSize: "0.65rem", height: 20 }} />
                        )}
                      </Box>
                    </Box>
                    <Box display="flex" gap={0.5} mt="auto" style={{ marginTop: "auto" }}>
                      <Button
                        variant="outlined"
                        size="small"
                        startIcon={<EditIcon style={{ fontSize: 16 }} />}
                        onClick={() => handleEditProduct(product)}
                        fullWidth
                        style={{ fontSize: "0.75rem", padding: "4px 8px" }}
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
                        style={{ padding: 4 }}
                      >
                        <DeleteOutlineIcon style={{ fontSize: 18 }} />
                      </IconButton>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      </>
    );
  };

  const renderListView = () => {
    const isSelected = (productId) => selectedProducts.includes(productId);

    return (
      <>
        {showBulkProductActions && selectedProducts.length > 0 && (
          <Box
            p={2}
            mb={2}
            style={{
              backgroundColor: theme.palette.type === "dark" 
                ? "rgba(25, 118, 210, 0.2)" 
                : "#e3f2fd",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography variant="body1">
              {selectedProducts.length} produto(s) selecionado(s)
            </Typography>
            <Box display="flex" gap={1}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isAvailable: true })}
              >
                Ativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isAvailable: false })}
              >
                Desativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isHighlighted: true })}
              >
                Destacar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdateProducts({ isPromotion: true })}
              >
                Promoção
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setSelectedProducts([]);
                  setShowBulkProductActions(false);
                }}
              >
                Cancelar
              </Button>
            </Box>
          </Box>
        )}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="body2" color="textSecondary">
            {products.length} produto(s) encontrado(s)
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<BarChartIcon />}
            onClick={handleViewProductStats}
          >
            Estatísticas
          </Button>
        </Box>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox"></TableCell>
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
              <TableRowSkeleton columns={8} />
            ) : (
              products.map((product) => {
                const selected = isSelected(product.id);
                return (
                  <TableRow
                    key={product.id}
                    style={{
                      backgroundColor: selected 
                        ? (theme.palette.type === "dark" ? "rgba(25, 118, 210, 0.2)" : "#e3f2fd")
                        : "transparent",
                    }}
                  >
                    <TableCell padding="checkbox">
                      <IconButton
                        size="small"
                        onClick={() => handleToggleProductSelection(product.id)}
                      >
                        {selected ? (
                          <CheckCircleIcon color="primary" />
                        ) : (
                          <Box
                      style={{
                        width: 20,
                        height: 20,
                        border: `2px solid ${theme.palette.divider}`,
                        borderRadius: 4,
                      }}
                          />
                        )}
                      </IconButton>
                    </TableCell>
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
                      <Box display="flex" gap={0.5} flexDirection="column">
                        {product.isAvailable ? (
                          <Chip icon={<CheckCircleIcon />} label="Disponível" color="primary" size="small" />
                        ) : (
                          <Chip icon={<CancelIcon />} label="Indisponível" color="secondary" size="small" />
                        )}
                        {product.isHighlighted && (
                          <Chip label="Destaque" size="small" style={{ backgroundColor: "#ff9800", color: "white", fontSize: "0.65rem" }} />
                        )}
                        {product.isPromotion && (
                          <Chip label="Promoção" size="small" style={{ backgroundColor: "#9c27b0", color: "white", fontSize: "0.65rem" }} />
                        )}
                      </Box>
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
                );
              })
            )}
          </TableBody>
        </Table>
      </>
    );
  };

  const renderCategoriesGrid = () => {
    if (categoriesLoading) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
          <CircularProgress />
        </Box>
      );
    }

    if (categories.length === 0) {
      return (
        <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" minHeight={200}>
          <CategoryIcon style={{ fontSize: 64, color: theme.palette.text.disabled, marginBottom: 16 }} />
          <Typography variant="h6" color="textSecondary">
            Nenhuma categoria cadastrada
          </Typography>
          <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
            Clique em "Nova Categoria" para começar
          </Typography>
        </Box>
      );
    }

    // Organizar categorias em hierarquia - apenas categorias raiz
    const rootCategories = categories.filter((cat) => !cat.parentId);

    return (
      <>
        {showBulkActions && selectedCategories.length > 0 && (
          <Box
            p={2}
            mb={2}
            style={{
              backgroundColor: theme.palette.type === "dark" 
                ? "rgba(25, 118, 210, 0.2)" 
                : "#e3f2fd",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Typography variant="body1">
              {selectedCategories.length} categoria(s) selecionada(s)
            </Typography>
            <Box display="flex" gap={1}>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdate({ isActive: true })}
              >
                Ativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => handleBulkUpdate({ isActive: false })}
              >
                Desativar
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => {
                  setSelectedCategories([]);
                  setShowBulkActions(false);
                }}
              >
                Cancelar
              </Button>
            </Box>
          </Box>
        )}
        <Grid container spacing={2} className={classes.gridContainer}>
          {rootCategories.map((category) => renderCategoryWithChildren(category, 0))}
        </Grid>
      </>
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
            if (tabValue === 1) {
              fetchCategories(true, true); // Force refresh após criar/editar
            }
          }}
          open={categoryModalOpen}
          onClose={handleCloseCategoryModal}
          categoryId={selectedCategoryForEdit?.id}
        />
      )}

      <ConfirmationModal
        title={deletingCategory ? `Excluir categoria "${deletingCategory.name}"?` : ""}
        open={categoryConfirmModalOpen}
        onClose={() => {
          setCategoryConfirmModalOpen(false);
          setDeletingCategory(null);
        }}
        onConfirm={() => handleDeleteCategory(deletingCategory?.id)}
      >
        {deletingCategory?.productCount > 0 ? (
          <>
            Esta categoria possui {deletingCategory.productCount} produto(s) associado(s).
            <br />
            <strong>Não é possível excluir uma categoria que possui produtos.</strong>
            <br />
            Remova ou mova os produtos antes de excluir a categoria.
          </>
        ) : (
          "Esta ação não pode ser desfeita. Deseja continuar?"
        )}
      </ConfirmationModal>

      <StandardModal
        title="Estatísticas de Produtos"
        open={productStatsModalOpen}
        onClose={() => {
          setProductStatsModalOpen(false);
          setProductStats(null);
        }}
        onConfirm={() => {
          setProductStatsModalOpen(false);
          setProductStats(null);
        }}
        primaryButton={{
          text: "Fechar",
          color: "primary",
        }}
        secondaryButton={{
          text: "",
          visible: false,
        }}
      >
        {productStatsLoading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : productStats ? (
          <Box>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#f5f5f5", theme.palette.background.contrast), borderRadius: 8 }}>
                  <Typography variant="h6" color="primary">
                    {productStats.totalProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Total de Produtos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#e8f5e9", "rgba(76, 175, 80, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#4caf50" }}>
                    {productStats.activeProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Produtos Ativos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#ffebee", "rgba(244, 67, 54, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#f44336" }}>
                    {productStats.inactiveProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Produtos Inativos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#fff3e0", "rgba(255, 152, 0, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#ff9800" }}>
                    {productStats.highlightedProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Em Destaque
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#f3e5f5", "rgba(156, 39, 176, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#9c27b0" }}>
                    {productStats.promotionProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Em Promoção
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#e3f2fd", "rgba(25, 118, 210, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" color="primary">
                    {formatPrice(productStats.totalValue)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Valor Total
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#e0f2f1", "rgba(0, 121, 107, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#00796b" }}>
                    {productStats.physicalProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Produtos Físicos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#fff9c4", "rgba(245, 127, 23, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#f57f17" }}>
                    {productStats.serviceProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Serviços
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#fce4ec", "rgba(194, 24, 91, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#c2185b" }}>
                    {formatPrice(productStats.averagePrice)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Preço Médio
                  </Typography>
                </Box>
              </Grid>
            </Grid>
            {productStats.productsByCategory && productStats.productsByCategory.length > 0 && (
              <Box mt={3}>
                <Typography variant="h6" gutterBottom>
                  Produtos por Categoria
                </Typography>
                <Grid container spacing={1}>
                  {productStats.productsByCategory.map((item) => (
                    <Grid item xs={6} sm={4} key={item.categoryId || "null"}>
                      <Box p={1.5} style={{ backgroundColor: getStatBoxColor("#f5f5f5", theme.palette.background.contrast), borderRadius: 4 }}>
                        <Typography variant="body2" fontWeight="bold">
                          {item.categoryName || "Sem Categoria"}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {item.count} produto(s)
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            )}
          </Box>
        ) : null}
      </StandardModal>

      <StandardModal
        title="Estatísticas da Categoria"
        open={statsModalOpen}
        onClose={() => {
          setStatsModalOpen(false);
          setCategoryStats(null);
        }}
        onConfirm={() => {
          setStatsModalOpen(false);
          setCategoryStats(null);
        }}
        primaryButton={{
          text: "Fechar",
          color: "primary",
        }}
        secondaryButton={{
          text: "",
          visible: false,
        }}
      >
        {statsLoading ? (
          <Box display="flex" justifyContent="center" p={3}>
            <CircularProgress />
          </Box>
        ) : categoryStats ? (
          <Box>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#f5f5f5", theme.palette.background.contrast), borderRadius: 8 }}>
                  <Typography variant="h6" color="primary">
                    {categoryStats.totalProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Total de Produtos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#e8f5e9", "rgba(76, 175, 80, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#4caf50" }}>
                    {categoryStats.activeProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Produtos Ativos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#ffebee", "rgba(244, 67, 54, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#f44336" }}>
                    {categoryStats.inactiveProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Produtos Inativos
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#fff3e0", "rgba(255, 152, 0, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#ff9800" }}>
                    {categoryStats.highlightedProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Em Destaque
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#f3e5f5", "rgba(156, 39, 176, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" style={{ color: "#9c27b0" }}>
                    {categoryStats.promotionProducts}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Em Promoção
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <Box p={2} style={{ backgroundColor: getStatBoxColor("#e3f2fd", "rgba(25, 118, 210, 0.2)"), borderRadius: 8 }}>
                  <Typography variant="h6" color="primary">
                    {formatPrice(categoryStats.totalValue)}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Valor Total
                  </Typography>
                </Box>
              </Grid>
              {categoryStats.subcategoriesCount !== undefined && (
                <Grid item xs={6}>
                  <Box p={2} style={{ backgroundColor: getStatBoxColor("#f1f8e9", "rgba(104, 159, 56, 0.2)"), borderRadius: 8 }}>
                    <Typography variant="h6" style={{ color: "#689f38" }}>
                      {categoryStats.subcategoriesCount}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Subcategorias
                    </Typography>
                  </Box>
                </Grid>
              )}
              {categoryStats.physicalProducts !== undefined && (
                <Grid item xs={6}>
                  <Box p={2} style={{ backgroundColor: getStatBoxColor("#e0f2f1", "rgba(0, 121, 107, 0.2)"), borderRadius: 8 }}>
                    <Typography variant="h6" style={{ color: "#00796b" }}>
                      {categoryStats.physicalProducts}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Produtos Físicos
                    </Typography>
                  </Box>
                </Grid>
              )}
              {categoryStats.serviceProducts !== undefined && (
                <Grid item xs={6}>
                  <Box p={2} style={{ backgroundColor: getStatBoxColor("#fff9c4", "rgba(245, 127, 23, 0.2)"), borderRadius: 8 }}>
                    <Typography variant="h6" style={{ color: "#f57f17" }}>
                      {categoryStats.serviceProducts}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Serviços
                    </Typography>
                  </Box>
                </Grid>
              )}
              {categoryStats.averagePrice !== undefined && (
                <Grid item xs={6}>
                  <Box p={2} style={{ backgroundColor: getStatBoxColor("#fce4ec", "rgba(194, 24, 91, 0.2)"), borderRadius: 8 }}>
                    <Typography variant="h6" style={{ color: "#c2185b" }}>
                      {formatPrice(categoryStats.averagePrice)}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Preço Médio
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </Box>
        ) : null}
      </StandardModal>

      <MainHeader>
        <Title>
          <Box display="flex" alignItems="center" gap={1}>
            <ShoppingCartIcon />
            Catálogo de Produtos
          </Box>
        </Title>
        <MainHeaderButtonsWrapper>
          {tabValue === 0 && (
            <>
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
              <FormControl
                variant="outlined"
                size="small"
                style={{ minWidth: 200 }}
                className={classes.searchField}
              >
                <InputLabel>Filtrar por Categoria</InputLabel>
                <Select
                  value={selectedCategory || ""}
                  onChange={handleCategoryFilterChange}
                  label="Filtrar por Categoria"
                >
                  <MenuItem value="">
                    <em>Todas as categorias</em>
                  </MenuItem>
                  {categories
                    .filter((cat) => cat.isActive)
                    .map((category) => (
                      <MenuItem key={category.id} value={category.id}>
                        {category.name} ({category.productCount || 0})
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </>
          )}
          {tabValue === 1 && (
            <Button
              variant="contained"
              onClick={() => handleOpenCategoryModal(null)}
              color="primary"
              className={classes.button}
              startIcon={<AddIcon />}
            >
              Nova Categoria
            </Button>
          )}
          {tabValue === 0 && (
            <Button
              variant="contained"
              onClick={handleOpenProductModal}
              color="primary"
              className={classes.button}
              startIcon={<AddIcon />}
            >
              Novo Produto
            </Button>
          )}
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.mainPaper} variant="outlined">
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          className={classes.tabs}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label="Produtos" icon={<ShoppingCartIcon />} />
          <Tab label="Categorias" icon={<CategoryIcon />} />
        </Tabs>

        {tabValue === 0 && (
          <>
            {viewMode === "grid" ? renderGridView() : renderListView()}
            {loading && products.length > 0 && (
              <Box display="flex" justifyContent="center" mt={2}>
                <Typography>Carregando mais produtos...</Typography>
              </Box>
            )}
          </>
        )}

        {tabValue === 1 && renderCategoriesGrid()}
      </Paper>
    </MainContainer>
  );
};

export default Catalog;

