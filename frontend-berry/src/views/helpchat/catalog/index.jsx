import { useEffect, useState, useCallback } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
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
import Rating from '@mui/material/Rating';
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

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SkeletonProductPlaceholder from 'ui-component/cards/Skeleton/ProductPlaceholder';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import SearchIcon from '@mui/icons-material/Search';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import AddIcon from '@mui/icons-material/AddTwoTone';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';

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
          icon={<StarIcon />}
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
        image={product.image || '/placeholder-product.png'}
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
              {product.isHighlighted ? <StarIcon color="warning" fontSize="small" /> : <StarBorderIcon fontSize="small" />}
            </IconButton>
            <IconButton size="small" onClick={() => onToggleAvailability(product)} title={product.isAvailable ? 'Desativar' : 'Ativar'}>
              {product.isAvailable ? <VisibilityIcon color="success" fontSize="small" /> : <VisibilityOffIcon color="error" fontSize="small" />}
            </IconButton>
            <IconButton size="small" onClick={() => onEdit(product)} color="primary">
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={() => onDelete(product)} color="error">
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
      </CardContent>
    </MainCard>
  );
};


// ==============================|| PRODUCT MODAL ||============================== //

const ProductModal = ({ open, onClose, product, categories, onSave }) => {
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
    }
  }, [product, open]);

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = () => {
    onSave(formData);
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
            required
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
          <TextField
            label="URL da Imagem"
            value={formData.image}
            onChange={handleChange('image')}
            fullWidth
          />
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
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!formData.name}>
          {product ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// ==============================|| CATALOG PAGE ||============================== //

export default function CatalogPage() {
  const theme = useTheme();
  const matchDownMD = useMediaQuery(theme.breakpoints.down('md'));

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);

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
      const categoriesList = Array.isArray(data) ? data : (Array.isArray(data?.categories) ? data.categories : []);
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

  const handleSaveProduct = async (formData) => {
    try {
      if (selectedProduct) {
        await api.put(`/products/${selectedProduct.id}`, formData);
      } else {
        await api.post('/products', formData);
      }
      fetchProducts();
      handleCloseModal();
    } catch (err) {
      console.error('Error saving product:', err);
    }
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

  const sortLabel = sortOptions.find(opt => opt.value === sort)?.label || 'Ordenar';

  return (
    <Grid container spacing={gridSpacing}>
      {/* Header */}
      <Grid size={12}>
        <Grid container spacing={2} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Grid>
            <Typography variant="h3">Catálogo de Produtos</Typography>
          </Grid>
          <Grid>
            <Stack direction="row" spacing={2} alignItems="center">
              <TextField
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto..."
                size="small"
                sx={{ width: { xs: 150, md: 250 } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon fontSize="small" />
                    </InputAdornment>
                  )
                }}
              />
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <InputLabel>Categoria</InputLabel>
                <Select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  label="Categoria"
                >
                  <MenuItem value="">Todas</MenuItem>
                  {categories.map(cat => (
                    <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                onClick={(e) => setAnchorEl(e.currentTarget)}
                endIcon={<KeyboardArrowDownIcon />}
                sx={{ color: 'grey.600' }}
              >
                {sortLabel}
              </Button>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={() => setAnchorEl(null)}
              >
                {sortOptions.map(opt => (
                  <MenuItem
                    key={opt.value}
                    selected={sort === opt.value}
                    onClick={() => { setSort(opt.value); setAnchorEl(null); }}
                  >
                    {opt.label}
                  </MenuItem>
                ))}
              </Menu>
              <Fab color="primary" size="small" onClick={() => handleOpenModal()}>
                <AddIcon />
              </Fab>
            </Stack>
          </Grid>
        </Grid>
      </Grid>

      <Grid size={12}>
        <Divider />
      </Grid>

      {/* Products Grid */}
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
                  product={product}
                  onEdit={handleOpenModal}
                  onDelete={handleDeleteProduct}
                  onToggleAvailability={handleToggleAvailability}
                  onToggleHighlight={handleToggleHighlight}
                />
              </Grid>
            ))
          ) : (
            <Grid size={12}>
              <MainCard>
                <Typography align="center" color="textSecondary" sx={{ py: 4 }}>
                  Nenhum produto encontrado
                </Typography>
              </MainCard>
            </Grid>
          )}
        </Grid>
      </Grid>

      {/* Product Modal */}
      <ProductModal
        open={modalOpen}
        onClose={handleCloseModal}
        product={selectedProduct}
        categories={categories}
        onSave={handleSaveProduct}
      />
    </Grid>
  );
}
