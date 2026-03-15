import { useEffect, useState, useCallback } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Fab from '@mui/material/Fab';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Avatar from '@mui/material/Avatar';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SkeletonProductPlaceholder from 'ui-component/cards/Skeleton/ProductPlaceholder';
import { gridSpacing } from 'store/constant';
import api from 'services/api';
import { getBackendUrl } from 'config';

// assets - Tabler icons
import {
  IconSearch, IconPlus, IconEdit, IconTrash, IconEye, IconEyeOff,
  IconStar, IconStarOff, IconSortAscending, IconCategory,
  IconShoppingCart, IconPhoto, IconCheck, IconX, IconFolder,
  IconChevronDown, IconGripVertical, IconUpload
} from '@tabler/icons-react';

// Helper to resolve product image URL
const resolveProductImage = (image) => {
  if (!image) return '/placeholder-product.png';
  if (image.startsWith('http')) return image;
  return `${getBackendUrl()}/public/${image}`;
};

// Sort options
const sortOptions = [
  { value: 'name_asc', label: 'Nome (A-Z)' },
  { value: 'name_desc', label: 'Nome (Z-A)' },
  { value: 'price_asc', label: 'Menor Preço' },
  { value: 'price_desc', label: 'Maior Preço' },
  { value: 'newest', label: 'Mais Recentes' }
];

// ==============================|| PRODUCT CARD ||============================== //

const ProductCard = ({ product, onEdit, onDelete, onToggleAvailability, onToggleHighlight }) => {
  const theme = useTheme();

  return (
    <MainCard
      content={false}
      boxShadow
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          transform: 'scale3d(1.02, 1.02, 1)',
          transition: 'all .4s ease-in-out'
        },
        position: 'relative'
      }}
    >
      {product.isHighlighted && (
        <Chip
          icon={<IconStar size={14} />}
          label="Destaque"
          color="warning"
          size="small"
          sx={{ position: 'absolute', top: 10, left: 10, zIndex: 1 }}
        />
      )}
      {!product.isAvailable && (
        <Chip
          label="Indisponível"
          color="error"
          size="small"
          sx={{ position: 'absolute', top: 10, right: 10, zIndex: 1 }}
        />
      )}
      <CardMedia
        sx={{ 
          height: 180, 
          bgcolor: 'grey.200',
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        image={resolveProductImage(product.image)}
        title={product.name}
      />
      <CardContent sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography 
          variant="subtitle1" 
          sx={{ 
            overflow: 'hidden', 
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            mb: 0.5
          }}
        >
          {product.name}
        </Typography>
        
        <Typography 
          variant="body2" 
          color="textSecondary" 
          sx={{ 
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            height: 40,
            mb: 1.5
          }}
        >
          {product.description || ' '}
        </Typography>

        <Box sx={{ mt: 'auto' }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
            <Stack direction="row" spacing={1} alignItems="baseline">
              <Typography variant="h4" color="primary">
                R$ {Number(product.price || 0).toFixed(2)}
              </Typography>
              {product.originalPrice && product.originalPrice > product.price && (
                <Typography variant="caption" sx={{ color: 'grey.500', textDecoration: 'line-through' }}>
                  R$ {Number(product.originalPrice).toFixed(2)}
                </Typography>
              )}
            </Stack>
            <Chip label={product.category?.name || 'Sem categoria'} size="small" variant="outlined" />
          </Stack>
          
          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
            <IconButton size="small" onClick={() => onToggleHighlight(product)} title={product.isHighlighted ? 'Remover destaque' : 'Destacar'}>
              {product.isHighlighted ? <IconStar size={18} color={theme.palette.warning.main} /> : <IconStarOff size={18} />}
            </IconButton>
            <IconButton size="small" onClick={() => onToggleAvailability(product)} title={product.isAvailable ? 'Desativar' : 'Ativar'}>
              {product.isAvailable ? <IconEye size={18} color={theme.palette.success.main} /> : <IconEyeOff size={18} color={theme.palette.error.main} />}
            </IconButton>
            <IconButton size="small" onClick={() => onEdit(product)} color="primary">
              <IconEdit size={18} />
            </IconButton>
            <IconButton size="small" onClick={() => onDelete(product)} color="error">
              <IconTrash size={18} />
            </IconButton>
          </Stack>
        </Box>
      </CardContent>
    </MainCard>
  );
};


// ==============================|| PRODUCT MODAL ||============================== //

const ProductModal = ({ open, onClose, product, categories, onSave }) => {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    categoryId: '',
    image: '',
    isAvailable: true,
    isHighlighted: false
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        description: product.description || '',
        price: product.price || '',
        originalPrice: product.originalPrice || '',
        categoryId: product.categoryId || '',
        image: product.image || '',
        isAvailable: product.isAvailable !== false,
        isHighlighted: product.isHighlighted || false
      });
      // Set preview for existing image
      if (product.image) {
        setImagePreview(
          product.image.startsWith('http')
            ? product.image
            : `${getBackendUrl()}/public/${product.image}`
        );
      } else {
        setImagePreview(null);
      }
    } else {
      setFormData({
        name: '',
        description: '',
        price: '',
        originalPrice: '',
        categoryId: '',
        image: '',
        isAvailable: true,
        isHighlighted: false
      });
      setImagePreview(null);
    }
    setImageFile(null);
  }, [product, open]);

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setFormData(prev => ({ ...prev, image: '' }));
  };

  const handleSubmit = async () => {
    setUploading(true);
    try {
      // Save product first
      let savedProduct;
      if (product) {
        const { data } = await api.put(`/products/${product.id}`, formData);
        savedProduct = data;
      } else {
        const { data } = await api.post('/products', formData);
        savedProduct = data;
      }

      // Upload image if a new file was selected
      if (imageFile && savedProduct?.id) {
        const fd = new FormData();
        fd.append('image', imageFile);
        await api.post(`/products/${savedProduct.id}/image`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else if (!formData.image && product?.image) {
        // Image was removed — clear it
        await api.put(`/products/${savedProduct.id}`, { image: '' });
      }

      onSave();
    } catch (err) {
      console.error('Error saving product:', err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{product ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Nome do Produto"
            value={formData.name}
            onChange={handleChange('name')}
            fullWidth
          />
          <TextField
            label="Descrição"
            value={formData.description}
            onChange={handleChange('description')}
            fullWidth
            multiline
            rows={3}
          />
          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField
                label="Preço"
                value={formData.price}
                onChange={handleChange('price')}
                fullWidth
                type="number"
                InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              />
            </Grid>
            <Grid size={6}>
              <TextField
                label="Preço Original"
                value={formData.originalPrice}
                onChange={handleChange('originalPrice')}
                fullWidth
                type="number"
                InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              />
            </Grid>
          </Grid>
          <FormControl fullWidth>
            <InputLabel>Categoria</InputLabel>
            <Select
              value={formData.categoryId}
              onChange={handleChange('categoryId')}
              label="Categoria"
            >
              <MenuItem value="">Sem categoria</MenuItem>
              {categories.map(cat => (
                <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Image upload */}
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Imagem do Produto</Typography>
            {imagePreview ? (
              <Box sx={{ position: 'relative', textAlign: 'center', p: 1.5, bgcolor: 'background.default', borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Box
                  component="img"
                  src={imagePreview}
                  alt="Preview"
                  sx={{ maxWidth: '100%', maxHeight: 180, borderRadius: 2, objectFit: 'contain' }}
                />
                <IconButton
                  size="small"
                  onClick={handleRemoveImage}
                  sx={{ position: 'absolute', top: 4, right: 4, bgcolor: 'error.main', color: 'white', '&:hover': { bgcolor: 'error.dark' }, width: 28, height: 28 }}
                >
                  <IconX size={16} />
                </IconButton>
              </Box>
            ) : (
              <Button
                component="label"
                variant="outlined"
                fullWidth
                startIcon={<IconUpload size={18} />}
                sx={{ py: 2, borderStyle: 'dashed' }}
              >
                Selecionar Imagem
                <input type="file" hidden accept="image/*" onChange={handleFileSelect} />
              </Button>
            )}
          </Box>

          <Stack direction="row" spacing={2}>
            <FormControlLabel
              control={<Switch checked={formData.isAvailable} onChange={handleChange('isAvailable')} />}
              label="Disponível"
            />
            <FormControlLabel
              control={<Switch checked={formData.isHighlighted} onChange={handleChange('isHighlighted')} />}
              label="Destaque"
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={uploading}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!formData.name || uploading}>
          {uploading ? <CircularProgress size={20} /> : product ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ==============================|| CATEGORY MODAL ||============================== //

const CategoryModal = ({ open, onClose, category, parentCategories, onSave }) => {
  const [formData, setFormData] = useState({ name: '', description: '', image: '', order: 0, isActive: true, parentId: '' });
  const [imageValid, setImageValid] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (category) {
      setFormData({
        name: category.name || '', description: category.description || '',
        image: category.image || '', order: category.order || 0,
        isActive: category.isActive !== false, parentId: category.parentId || ''
      });
    } else {
      setFormData({ name: '', description: '', image: '', order: 0, isActive: true, parentId: '' });
    }
    setImageValid(null);
  }, [category, open]);

  useEffect(() => {
    const url = formData.image?.trim();
    if (!url) { setImageValid(null); return; }
    const timer = setTimeout(() => {
      const img = new Image();
      img.onload = () => setImageValid(true);
      img.onerror = () => setImageValid(false);
      img.src = url;
    }, 500);
    return () => clearTimeout(timer);
  }, [formData.image]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await onSave({ ...formData, parentId: formData.parentId || null });
    } finally { setSaving(false); }
  };

  // Filter out current category from parent options
  const availableParents = (parentCategories || []).filter(c => !c.parentId && c.id !== category?.id);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconCategory size={22} />
          <Typography variant="h4">{category ? 'Editar Categoria' : 'Nova Categoria'}</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Nome da Categoria" value={formData.name} onChange={handleChange('name')} fullWidth size="small" />
          <TextField label="Descrição" value={formData.description} onChange={handleChange('description')} fullWidth multiline rows={3} size="small" />
          <TextField
            label="URL da Imagem" value={formData.image} onChange={handleChange('image')} fullWidth size="small"
            helperText={imageValid === false ? 'URL inválida' : imageValid === true ? 'URL válida' : 'Cole a URL da imagem da categoria'}
            error={imageValid === false}
            slotProps={{
              input: {
                endAdornment: imageValid !== null && (
                  <InputAdornment position="end">
                    {imageValid ? <IconCheck size={18} color="green" /> : <IconX size={18} color="red" />}
                  </InputAdornment>
                )
              }
            }}
          />
          {formData.image && imageValid !== false && (
            <Box sx={{ textAlign: 'center', p: 1.5, bgcolor: 'background.default', borderRadius: 2, border: 1, borderColor: imageValid ? 'success.main' : 'divider' }}>
              <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block' }}>Preview</Typography>
              <Box component="img" src={formData.image} alt="Preview" sx={{ maxWidth: '100%', maxHeight: 180, borderRadius: 2, objectFit: 'contain' }}
                onError={() => setImageValid(false)} onLoad={() => setImageValid(true)} />
            </Box>
          )}
          <Grid container spacing={2}>
            <Grid size={6}>
              <TextField label="Ordem" value={formData.order} onChange={handleChange('order')} fullWidth type="number" size="small"
                helperText="Menor número aparece primeiro" slotProps={{ htmlInput: { min: 0 } }} />
            </Grid>
            <Grid size={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Categoria Pai</InputLabel>
                <Select value={formData.parentId} onChange={handleChange('parentId')} label="Categoria Pai">
                  <MenuItem value=""><em>Nenhuma (Raiz)</em></MenuItem>
                  {availableParents.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
          <FormControlLabel
            control={<Switch checked={formData.isActive} onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))} color="primary" />}
            label={<Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2">Categoria Ativa</Typography>
              <Chip label={formData.isActive ? 'Ativa' : 'Inativa'} size="small" color={formData.isActive ? 'success' : 'default'} />
            </Stack>}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!formData.name || saving}
          startIcon={saving ? <CircularProgress size={16} /> : null}>
          {category ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ==============================|| CATALOG PAGE ||============================== //

export default function CatalogPage() {
  const theme = useTheme();
  const matchDownMD = useMediaQuery(theme.breakpoints.down('md'));

  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);

  // Category state
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products');
      // API retorna { records, count, hasMore }
      const productsList = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setProducts(productsList);
    } catch (err) {
      console.error('Error fetching products:', err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/product-categories');
      const categoriesList = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setCategories(categoriesList);
    } catch (err) {
      console.error('Error fetching categories:', err);
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  // Filter and sort products
  const filteredProducts = Array.isArray(products) ? products
    .filter(p => {
      const matchSearch = !search || p.name?.toLowerCase().includes(search.toLowerCase());
      const matchCategory = !categoryFilter || p.categoryId === categoryFilter;
      return matchSearch && matchCategory;
    })
    .sort((a, b) => {
      switch (sort) {
        case 'name_asc': return (a.name || '').localeCompare(b.name || '');
        case 'name_desc': return (b.name || '').localeCompare(a.name || '');
        case 'price_asc': return (a.price || 0) - (b.price || 0);
        case 'price_desc': return (b.price || 0) - (a.price || 0);
        case 'newest': return new Date(b.createdAt) - new Date(a.createdAt);
        default: return 0;
      }
    }) : [];

  // Handlers
  const handleOpenModal = (product = null) => {
    setSelectedProduct(product);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedProduct(null);
  };

  const handleSaveProduct = async () => {
    fetchProducts();
    handleCloseModal();
  };

  const handleDeleteProduct = async (product) => {
    if (window.confirm(`Deseja excluir o produto "${product.name}"?`)) {
      try {
        await api.delete(`/products/${product.id}`);
        fetchProducts();
      } catch (err) {
        console.error('Error deleting product:', err);
      }
    }
  };

  const handleToggleAvailability = async (product) => {
    try {
      await api.post(`/products/${product.id}/toggle-availability`);
      fetchProducts();
    } catch (err) {
      console.error('Error toggling availability:', err);
    }
  };

  const handleToggleHighlight = async (product) => {
    try {
      await api.post(`/products/${product.id}/toggle-highlight`);
      fetchProducts();
    } catch (err) {
      console.error('Error toggling highlight:', err);
    }
  };

  // Category handlers
  const handleOpenCategoryModal = (cat = null) => { setSelectedCategory(cat); setCategoryModalOpen(true); };
  const handleCloseCategoryModal = () => { setCategoryModalOpen(false); setSelectedCategory(null); };
  const handleSaveCategory = async (formData) => {
    try {
      if (selectedCategory) {
        await api.put(`/product-categories/${selectedCategory.id}`, formData);
      } else {
        await api.post('/product-categories', formData);
      }
      fetchCategories();
      handleCloseCategoryModal();
    } catch (err) { console.error('Error saving category:', err); }
  };
  const handleDeleteCategory = async (cat) => {
    if (window.confirm(`Deseja excluir a categoria "${cat.name}"?`)) {
      try {
        await api.delete(`/product-categories/${cat.id}`);
        fetchCategories();
      } catch (err) { console.error('Error deleting category:', err); }
    }
  };

  const sortLabel = sortOptions.find(opt => opt.value === sort)?.label || 'Ordenar';

  return (
    <Grid container spacing={gridSpacing}>
      {/* Header */}
      <Grid size={12}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h3">Catálogo</Typography>
          <Fab color="primary" size="small" onClick={() => tabValue === 0 ? handleOpenModal() : handleOpenCategoryModal()}>
            <IconPlus size={20} />
          </Fab>
        </Stack>
      </Grid>

      {/* Tabs */}
      <Grid size={12}>
        <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)}
          sx={{ borderBottom: 1, borderColor: 'divider', '& .MuiTab-root': { textTransform: 'none', fontWeight: 500 } }}>
          <Tab icon={<IconShoppingCart size={18} />} iconPosition="start" label="Produtos" />
          <Tab icon={<IconCategory size={18} />} iconPosition="start" label="Categorias" />
        </Tabs>
      </Grid>

      {/* Tab: Produtos */}
      {tabValue === 0 && (
        <>
          <Grid size={12}>
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <TextField
                value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto..." size="small" sx={{ width: { xs: 150, md: 250 } }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={18} /></InputAdornment> } }}
              />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Categoria</InputLabel>
                <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} label="Categoria">
                  <MenuItem value="">Todas</MenuItem>
                  {categories.map(cat => <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>)}
                </Select>
              </FormControl>
              <Button onClick={(e) => setAnchorEl(e.currentTarget)} endIcon={<IconChevronDown size={16} />} sx={{ color: 'grey.600' }}>
                {sortLabel}
              </Button>
              <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                {sortOptions.map(opt => (
                  <MenuItem key={opt.value} selected={sort === opt.value} onClick={() => { setSort(opt.value); setAnchorEl(null); }}>
                    {opt.label}
                  </MenuItem>
                ))}
              </Menu>
            </Stack>
          </Grid>

          <Grid size={12}>
            <Grid container spacing={gridSpacing}>
              {loading ? (
                [1, 2, 3, 4, 5, 6, 7, 8].map(item => (
                  <Grid key={item} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                    <SkeletonProductPlaceholder />
                  </Grid>
                ))
              ) : filteredProducts.length > 0 ? (
                filteredProducts.map(product => (
                  <Grid key={product.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                    <ProductCard
                      product={product} onEdit={handleOpenModal} onDelete={handleDeleteProduct}
                      onToggleAvailability={handleToggleAvailability} onToggleHighlight={handleToggleHighlight}
                    />
                  </Grid>
                ))
              ) : (
                <Grid size={12}>
                  <MainCard>
                    <Typography align="center" color="textSecondary" sx={{ py: 4 }}>Nenhum produto encontrado</Typography>
                  </MainCard>
                </Grid>
              )}
            </Grid>
          </Grid>
        </>
      )}

      {/* Tab: Categorias */}
      {tabValue === 1 && (
        <Grid size={12}>
          <MainCard content={false}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Imagem</TableCell>
                    <TableCell>Nome</TableCell>
                    <TableCell>Descrição</TableCell>
                    <TableCell>Categoria Pai</TableCell>
                    <TableCell align="center">Ordem</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography color="textSecondary">Nenhuma categoria cadastrada</Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map(cat => {
                      const parentName = categories.find(c => c.id === cat.parentId)?.name;
                      return (
                        <TableRow key={cat.id} hover>
                          <TableCell sx={{ width: 60 }}>
                            <Avatar variant="rounded" src={cat.image || undefined} sx={{ width: 40, height: 40, bgcolor: 'primary.lighter' }}>
                              <IconFolder size={20} />
                            </Avatar>
                          </TableCell>
                          <TableCell>
                            <Typography variant="subtitle2">{cat.name}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" color="textSecondary" noWrap sx={{ maxWidth: 200 }}>
                              {cat.description || '—'}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            {parentName ? <Chip label={parentName} size="small" variant="outlined" /> : <Typography variant="caption" color="textSecondary">Raiz</Typography>}
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body2">{cat.order || 0}</Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={cat.isActive !== false ? 'Ativa' : 'Inativa'} size="small"
                              color={cat.isActive !== false ? 'success' : 'default'} />
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                              <Tooltip title="Editar">
                                <IconButton size="small" color="primary" onClick={() => handleOpenCategoryModal(cat)}>
                                  <IconEdit size={18} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Excluir">
                                <IconButton size="small" color="error" onClick={() => handleDeleteCategory(cat)}>
                                  <IconTrash size={18} />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </MainCard>
        </Grid>
      )}

      {/* Product Modal */}
      <ProductModal open={modalOpen} onClose={handleCloseModal} product={selectedProduct} categories={categories} onSave={handleSaveProduct} />

      {/* Category Modal */}
      <CategoryModal open={categoryModalOpen} onClose={handleCloseCategoryModal} category={selectedCategory} parentCategories={categories} onSave={handleSaveCategory} />
    </Grid>
  );
}
