import { useEffect, useState, useCallback } from 'react';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardMedia from '@mui/material/CardMedia';
import CardActionArea from '@mui/material/CardActionArea';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import MuiAccordion from '@mui/material/Accordion';
import MuiAccordionSummary from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';
import useConfig from 'hooks/useConfig';

// assets
import SearchIcon from '@mui/icons-material/Search';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ArticleIcon from '@mui/icons-material/Article';
import ImageIcon from '@mui/icons-material/Image';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import LinkIcon from '@mui/icons-material/Link';

// ==============================|| HELP ARTICLE CARD ||============================== //

const HelpArticleCard = ({ article, onClick }) => {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();

  const getIcon = () => {
    if (article.video || article.videoItems?.length > 0) return <VideoLibraryIcon />;
    if (article.imageUrl || article.imageItems?.length > 0) return <ImageIcon />;
    return <ArticleIcon />;
  };

  return (
    <Card 
      sx={{ 
        height: '100%',
        borderRadius: `${borderRadius}px`,
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: theme.shadows[8]
        }
      }}
    >
      <CardActionArea onClick={() => onClick(article)} sx={{ height: '100%' }}>
        {article.imageUrl && (
          <CardMedia
            component="img"
            height="140"
            image={article.imageUrl}
            alt={article.title}
            sx={{ objectFit: 'cover' }}
          />
        )}
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Box sx={{ color: 'primary.main', mt: 0.5 }}>
              {getIcon()}
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5" gutterBottom>
                {article.title}
              </Typography>
              <Typography 
                variant="body2" 
                color="text.secondary"
                sx={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}
              >
                {article.description}
              </Typography>
              {article.tags && (
                <Stack direction="row" spacing={0.5} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
                  {article.tags.split(',').slice(0, 3).map((tag, idx) => (
                    <Chip 
                      key={idx} 
                      label={tag.trim()} 
                      size="small" 
                      variant="outlined"
                      sx={{ height: 20, fontSize: '0.7rem' }}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
};

// ==============================|| HELP DETAIL MODAL ||============================== //

const HelpDetailModal = ({ open, onClose, article }) => {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();

  if (!article) return null;

  const renderContentBlock = (block, index) => {
    switch (block.type) {
      case 'text':
        return (
          <Box key={block.id || index} sx={{ mb: 2 }}>
            {block.data?.title && (
              <Typography variant="h5" gutterBottom>{block.data.title}</Typography>
            )}
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {block.data?.content}
            </Typography>
          </Box>
        );
      case 'image':
        return (
          <Box key={block.id || index} sx={{ mb: 2 }}>
            {block.data?.title && (
              <Typography variant="h5" gutterBottom>{block.data.title}</Typography>
            )}
            <Box
              component="img"
              src={block.data?.url}
              alt={block.data?.title || 'Imagem'}
              sx={{ 
                maxWidth: '100%', 
                borderRadius: `${borderRadius}px`,
                boxShadow: theme.shadows[2]
              }}
            />
            {block.data?.description && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                {block.data.description}
              </Typography>
            )}
          </Box>
        );
      case 'video':
        return (
          <Box key={block.id || index} sx={{ mb: 2 }}>
            {block.data?.title && (
              <Typography variant="h5" gutterBottom>{block.data.title}</Typography>
            )}
            <Box
              sx={{
                position: 'relative',
                paddingBottom: '56.25%',
                height: 0,
                overflow: 'hidden',
                borderRadius: `${borderRadius}px`,
                '& iframe': {
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: '100%'
                }
              }}
            >
              <iframe
                src={`https://www.youtube.com/embed/${block.data?.videoId}`}
                title={block.data?.title || 'Vídeo'}
                style={{ border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </Box>
            {block.data?.description && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                {block.data.description}
              </Typography>
            )}
          </Box>
        );
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth scroll="paper">
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h3">{article.title}</Typography>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {/* Description */}
        {article.description && (
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            {article.description}
          </Typography>
        )}

        {/* Main Image */}
        {article.imageUrl && !article.contentBlocks?.length && (
          <Box
            component="img"
            src={article.imageUrl}
            alt={article.title}
            sx={{ 
              maxWidth: '100%', 
              borderRadius: `${borderRadius}px`,
              mb: 3,
              boxShadow: theme.shadows[2]
            }}
          />
        )}

        {/* Main Video */}
        {article.video && !article.contentBlocks?.length && (
          <Box
            sx={{
              position: 'relative',
              paddingBottom: '56.25%',
              height: 0,
              overflow: 'hidden',
              borderRadius: `${borderRadius}px`,
              mb: 3
            }}
          >
            <iframe
              src={`https://www.youtube.com/embed/${article.video}`}
              title={article.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
            />
          </Box>
        )}

        {/* Text Content */}
        {article.textContent && !article.contentBlocks?.length && (
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mb: 3 }}>
            {article.textContent}
          </Typography>
        )}

        {/* Content Blocks */}
        {article.contentBlocks?.length > 0 && (
          <Box>
            {article.contentBlocks
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((block, index) => renderContentBlock(block, index))}
          </Box>
        )}

        {/* Text Items (Accordion) */}
        {article.textItems?.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="h5" gutterBottom>Tópicos</Typography>
            {article.textItems.map((item, index) => (
              <MuiAccordion key={item.id || index} elevation={0}>
                <MuiAccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="subtitle1">{item.title}</Typography>
                </MuiAccordionSummary>
                <MuiAccordionDetails>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {item.content}
                  </Typography>
                </MuiAccordionDetails>
              </MuiAccordion>
            ))}
          </Box>
        )}

        {/* External Link */}
        {article.link && (
          <Box sx={{ mt: 3 }}>
            <Chip
              icon={<LinkIcon />}
              label="Acessar link externo"
              color="primary"
              clickable
              component="a"
              href={article.link}
              target="_blank"
              rel="noopener noreferrer"
            />
          </Box>
        )}

        {/* Tags */}
        {article.tags && (
          <Box sx={{ mt: 3 }}>
            <Divider sx={{ mb: 2 }} />
            <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
              {article.tags.split(',').map((tag, idx) => (
                <Chip key={idx} label={tag.trim()} size="small" variant="outlined" />
              ))}
            </Stack>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};


// ==============================|| HELP PAGE ||============================== //

export default function HelpPage() {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();

  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // Fetch help articles
  const fetchArticles = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/helps');
      const articlesList = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setArticles(articlesList);
    } catch (err) {
      console.error('Error fetching help articles:', err);
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  // Get unique tags
  const allTags = [...new Set(
    articles
      .filter(a => a.tags)
      .flatMap(a => a.tags.split(',').map(t => t.trim()))
  )];

  // Filter articles
  const filteredArticles = articles.filter(article => {
    const matchSearch = !search || 
      article.title?.toLowerCase().includes(search.toLowerCase()) ||
      article.description?.toLowerCase().includes(search.toLowerCase());
    const matchTag = !selectedTag || article.tags?.includes(selectedTag);
    return matchSearch && matchTag;
  });

  // Handle article click
  const handleArticleClick = (article) => {
    setSelectedArticle(article);
    setDetailOpen(true);
  };

  return (
    <Grid container spacing={gridSpacing}>
      {/* Header */}
      <Grid size={12}>
        <MainCard
          sx={{
            bgcolor: alpha(theme.palette.primary.main, 0.1),
            border: 'none'
          }}
        >
          <Stack spacing={2} alignItems="center" sx={{ py: 2 }}>
            <HelpOutlineIcon sx={{ fontSize: 48, color: 'primary.main' }} />
            <Typography variant="h2" align="center">
              Central de Ajuda
            </Typography>
            <Typography variant="body1" color="text.secondary" align="center">
              Encontre respostas para suas dúvidas e aprenda a usar o sistema
            </Typography>
            <TextField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar artigos de ajuda..."
              size="medium"
              sx={{ 
                width: { xs: '100%', sm: 400 },
                bgcolor: 'background.paper',
                borderRadius: `${borderRadius}px`,
                '& .MuiOutlinedInput-root': {
                  borderRadius: `${borderRadius}px`
                }
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon />
                    </InputAdornment>
                  )
                }
              }}
            />
          </Stack>
        </MainCard>
      </Grid>

      {/* Tags Filter */}
      {allTags.length > 0 && (
        <Grid size={12}>
          <Stack direction="row" spacing={1} flexWrap="wrap" gap={1} justifyContent="center">
            <Chip
              label="Todos"
              color={!selectedTag ? 'primary' : 'default'}
              onClick={() => setSelectedTag('')}
              sx={{ borderRadius: `${borderRadius}px` }}
            />
            {allTags.map((tag, idx) => (
              <Chip
                key={idx}
                label={tag}
                color={selectedTag === tag ? 'primary' : 'default'}
                onClick={() => setSelectedTag(tag === selectedTag ? '' : tag)}
                sx={{ borderRadius: `${borderRadius}px` }}
              />
            ))}
          </Stack>
        </Grid>
      )}

      {/* Articles Grid */}
      <Grid size={12}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : filteredArticles.length > 0 ? (
          <Grid container spacing={gridSpacing}>
            {filteredArticles.map((article) => (
              <Grid key={article.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <HelpArticleCard article={article} onClick={handleArticleClick} />
              </Grid>
            ))}
          </Grid>
        ) : (
          <MainCard>
            <Stack spacing={2} alignItems="center" sx={{ py: 4 }}>
              <HelpOutlineIcon sx={{ fontSize: 48, color: 'text.secondary', opacity: 0.5 }} />
              <Typography color="text.secondary">
                {search || selectedTag 
                  ? 'Nenhum artigo encontrado com os filtros selecionados'
                  : 'Nenhum artigo de ajuda disponível'}
              </Typography>
            </Stack>
          </MainCard>
        )}
      </Grid>

      {/* Detail Modal */}
      <HelpDetailModal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        article={selectedArticle}
      />
    </Grid>
  );
}
