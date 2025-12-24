import React, { useState } from 'react';
import {
  Paper,
  Typography,
  TextField,
  IconButton,
  Box,
  Button,
  makeStyles,
  Menu,
  MenuItem,
  Card,
  CardContent,
  Tooltip,
  FormControl,
  Select,
  FormControlLabel,
  Checkbox,
  Divider,
  useTheme,
} from '@material-ui/core';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  ArrowUpward as ArrowUpIcon,
  ArrowDownward as ArrowDownIcon,
  TextFields as TextIcon,
  Image as ImageIcon,
  VideoLibrary as VideoIcon,
  FormatBold as BoldIcon,
  FormatItalic as ItalicIcon,
  FormatAlignLeft as AlignLeftIcon,
  FormatAlignCenter as AlignCenterIcon,
  FormatAlignRight as AlignRightIcon,
  FormatSize as FontSizeIcon,
  Palette as ColorIcon,
} from '@material-ui/icons';

const useStyles = makeStyles((theme) => ({
  container: {
    marginBottom: theme.spacing(3),
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: 'bold',
  },
  addButton: {
    borderStyle: 'dashed',
  },
  blockContainer: {
    marginBottom: theme.spacing(2),
    position: 'relative',
  },
  blockHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(1, 2),
    backgroundColor: theme.palette.action.hover,
    borderTopLeftRadius: theme.spacing(1),
    borderTopRightRadius: theme.spacing(1),
    minHeight: 48,
  },
  blockContent: {
    padding: theme.spacing(2),
  },
  blockType: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  typeIcon: {
    fontSize: 20,
  },
  deleteButton: {
    color: theme.palette.error.main,
  },
  fullWidth: {
    width: '100%',
    marginBottom: theme.spacing(2),
  },
  emptyState: {
    textAlign: 'center',
    color: theme.palette.text.secondary,
    fontStyle: 'italic',
    padding: theme.spacing(4),
    border: `2px dashed ${theme.palette.divider}`,
    borderRadius: theme.spacing(1),
  },
  orderNumber: {
    minWidth: 24,
    height: 24,
    borderRadius: '50%',
    backgroundColor: theme.palette.primary.main,
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    fontWeight: 'bold',
  },
  formatControls: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    padding: theme.spacing(0.5, 1),
    backgroundColor: 'transparent',
    borderRadius: theme.spacing(0.5),
    '& > *': {
      marginRight: theme.spacing(0.5),
      '&:last-child': {
        marginRight: 0,
      },
    },
  },
  formatGroup: {
    display: 'flex',
    alignItems: 'center',
    paddingRight: theme.spacing(0.75),
    marginRight: theme.spacing(0.75),
    borderRight: `1px solid ${theme.palette.divider}`,
    opacity: 0.7,
    '&:hover': {
      opacity: 1,
    },
    '&:last-child': {
      borderRight: 'none',
      marginRight: 0,
    },
    '& > *': {
      marginRight: theme.spacing(0.25),
      '&:last-child': {
        marginRight: 0,
      },
    },
  },
  formatButton: {
    padding: theme.spacing(0.25),
    minWidth: 28,
    height: 28,
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
    '&.active': {
      backgroundColor: theme.palette.action.selected,
      color: theme.palette.primary.main,
    },
  },
  formatSelect: {
    minWidth: 80,
    height: 28,
    fontSize: '0.75rem',
    '& .MuiSelect-select': {
      padding: theme.spacing(0.5, 1),
      fontSize: '0.75rem',
    },
  },
  formatLabel: {
    fontSize: '0.7rem',
    color: theme.palette.text.secondary,
    marginRight: theme.spacing(0.5),
    fontWeight: 500,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
}));

/**
 * Componente de controles de formatação compacto
 */
const FormatControls = ({ format, onFormatChange, label }) => {
  const classes = useStyles();
  const theme = useTheme();

  const handleAlignChange = (align) => {
    onFormatChange('textAlign', align);
  };

  const handleFontSizeChange = (e) => {
    onFormatChange('fontSize', e.target.value);
  };

  const handleColorChange = (e) => {
    onFormatChange('textColor', e.target.value);
  };

  const toggleBold = () => {
    onFormatChange('bold', !format.bold);
  };

  const toggleItalic = () => {
    onFormatChange('italic', !format.italic);
  };

  return (
    <Box className={classes.formatControls}>
      <Typography variant="caption" className={classes.formatLabel}>
        {label}
      </Typography>

      {/* Alinhamento */}
      <div className={classes.formatGroup}>
        <Tooltip title="Esquerda" arrow>
          <IconButton
            size="small"
            className={`${classes.formatButton} ${format.textAlign === 'left' ? 'active' : ''}`}
            onClick={() => handleAlignChange('left')}
          >
            <AlignLeftIcon style={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Centro" arrow>
          <IconButton
            size="small"
            className={`${classes.formatButton} ${format.textAlign === 'center' ? 'active' : ''}`}
            onClick={() => handleAlignChange('center')}
          >
            <AlignCenterIcon style={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Direita" arrow>
          <IconButton
            size="small"
            className={`${classes.formatButton} ${format.textAlign === 'right' ? 'active' : ''}`}
            onClick={() => handleAlignChange('right')}
          >
            <AlignRightIcon style={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </div>

      {/* Negrito e Itálico */}
      <div className={classes.formatGroup}>
        <Tooltip title="Negrito" arrow>
          <IconButton
            size="small"
            className={`${classes.formatButton} ${format.bold ? 'active' : ''}`}
            onClick={toggleBold}
          >
            <BoldIcon style={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Itálico" arrow>
          <IconButton
            size="small"
            className={`${classes.formatButton} ${format.italic ? 'active' : ''}`}
            onClick={toggleItalic}
          >
            <ItalicIcon style={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </div>

      {/* Tamanho da fonte */}
      <div className={classes.formatGroup}>
        <FormControl size="small" className={classes.formatSelect}>
          <Select
            native
            value={format.fontSize || 'normal'}
            onChange={handleFontSizeChange}
            variant="outlined"
            style={{ height: 28 }}
          >
            <option value="small">Pequeno</option>
            <option value="normal">Normal</option>
            <option value="large">Grande</option>
          </Select>
        </FormControl>
      </div>

      {/* Cor do texto */}
      <div className={classes.formatGroup}>
        <FormControl size="small" className={classes.formatSelect}>
          <Select
            native
            value={format.textColor || 'default'}
            onChange={handleColorChange}
            variant="outlined"
            style={{ height: 28 }}
          >
            <option value="default">Padrão</option>
            <option value="primary">Primária</option>
            <option value="secondary">Secundária</option>
            <option value="success">Sucesso</option>
            <option value="warning">Aviso</option>
            <option value="error">Erro</option>
          </Select>
        </FormControl>
      </div>
    </Box>
  );
};

const ContentBlocksManager = ({ blocks, onBlocksChange }) => {
  const classes = useStyles();
  const [addMenuAnchor, setAddMenuAnchor] = useState(null);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addBlock = (type) => {
    const newBlock = {
      id: generateId(),
      type,
      order: blocks.length,
      data: {
        title: '',
        content: type === 'text' ? '' : undefined,
        url: type === 'image' ? '' : undefined,
        videoId: type === 'video' ? '' : undefined,
        description: '',
        titleFormat: {
          fontSize: 'normal',
          bold: type !== 'text',
          italic: false,
          textColor: 'primary',
          textAlign: 'left',
        },
        contentFormat: {
          fontSize: 'normal',
          bold: false,
          italic: false,
          textColor: 'default',
          textAlign: 'left',
        },
        descriptionFormat: {
          fontSize: 'small',
          bold: false,
          italic: true,
          textColor: 'default',
          textAlign: 'left',
        },
      },
    };

    onBlocksChange([...blocks, newBlock]);
    setAddMenuAnchor(null);
  };

  const updateBlock = (id, field, value) => {
    const updatedBlocks = blocks.map((block) =>
      block.id === id ? { ...block, data: { ...block.data, [field]: value } } : block
    );
    onBlocksChange(updatedBlocks);
  };

  const updateFormat = (id, formatType, property, value) => {
    const updatedBlocks = blocks.map((block) =>
      block.id === id
        ? {
            ...block,
            data: {
              ...block.data,
              [formatType]: {
                fontSize: 'normal',
                bold: false,
                italic: false,
                textColor: 'default',
                textAlign: 'left',
                ...block.data[formatType],
                [property]: value,
              },
            },
          }
        : block
    );
    onBlocksChange(updatedBlocks);
  };

  const removeBlock = (id) => {
    const filteredBlocks = blocks.filter((block) => block.id !== id);
    const reorderedBlocks = filteredBlocks.map((block, index) => ({
      ...block,
      order: index,
    }));
    onBlocksChange(reorderedBlocks);
  };

  const moveBlock = (dragIndex, hoverIndex) => {
    const draggedBlock = blocks[dragIndex];
    const newBlocks = [...blocks];
    newBlocks.splice(dragIndex, 1);
    newBlocks.splice(hoverIndex, 0, draggedBlock);

    const reorderedBlocks = newBlocks.map((block, index) => ({
      ...block,
      order: index,
    }));
    onBlocksChange(reorderedBlocks);
  };

  const moveUp = (index) => {
    if (index > 0) {
      moveBlock(index, index - 1);
    }
  };

  const moveDown = (index) => {
    if (index < blocks.length - 1) {
      moveBlock(index, index + 1);
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'text':
        return <TextIcon className={classes.typeIcon} />;
      case 'image':
        return <ImageIcon className={classes.typeIcon} />;
      case 'video':
        return <VideoIcon className={classes.typeIcon} />;
      default:
        return null;
    }
  };

  const getTypeName = (type) => {
    switch (type) {
      case 'text':
        return 'Texto';
      case 'image':
        return 'Imagem';
      case 'video':
        return 'Vídeo';
      default:
        return type;
    }
  };

  return (
    <div className={classes.container}>
      <div className={classes.header}>
        <Typography className={classes.title}>📋 Blocos de Conteúdo</Typography>
        <Button
          startIcon={<AddIcon />}
          onClick={(e) => setAddMenuAnchor(e.currentTarget)}
          variant="outlined"
          size="small"
          className={classes.addButton}
        >
          Adicionar Bloco
        </Button>
      </div>

      <Menu
        anchorEl={addMenuAnchor}
        open={Boolean(addMenuAnchor)}
        onClose={() => setAddMenuAnchor(null)}
      >
        <MenuItem onClick={() => addBlock('text')}>
          <TextIcon style={{ marginRight: 8 }} />
          Texto
        </MenuItem>
        <MenuItem onClick={() => addBlock('image')}>
          <ImageIcon style={{ marginRight: 8 }} />
          Imagem
        </MenuItem>
        <MenuItem onClick={() => addBlock('video')}>
          <VideoIcon style={{ marginRight: 8 }} />
          Vídeo
        </MenuItem>
      </Menu>

      {blocks.length === 0 ? (
        <div className={classes.emptyState}>
          <Typography variant="h6" gutterBottom>
            💡 Sistema de Blocos Ordenados
          </Typography>
          <Typography variant="body2" gutterBottom>
            Crie documentação flexível intercalando textos, imagens e vídeos na ordem que desejar.
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Exemplo: Texto introdutório → Imagem explicativa → Texto com passos → Vídeo tutorial
          </Typography>
          <br />
          <Typography variant="body2" style={{ fontWeight: 600 }}>
            Clique em "Adicionar Bloco" para começar.
          </Typography>
        </div>
      ) : (
        blocks
          .sort((a, b) => a.order - b.order)
          .map((block, index) => (
            <Card key={block.id} className={classes.blockContainer} elevation={2}>
              <div className={classes.blockHeader}>
                <Box display="flex" alignItems="center" style={{ gap: 8 }}>
                  <div className={classes.orderNumber}>{index + 1}</div>
                  <div className={classes.blockType}>
                    {getTypeIcon(block.type)}
                    <Typography variant="body2" style={{ fontWeight: 600 }}>
                      {getTypeName(block.type)} #{index + 1}
                    </Typography>
                  </div>
                </Box>

                <Box display="flex" alignItems="center">
                  <IconButton
                    size="small"
                    onClick={() => moveUp(index)}
                    disabled={index === 0}
                    title="Mover para cima"
                  >
                    <ArrowUpIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => moveDown(index)}
                    disabled={index === blocks.length - 1}
                    title="Mover para baixo"
                  >
                    <ArrowDownIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => removeBlock(block.id)}
                    className={classes.deleteButton}
                    title="Remover bloco"
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              </div>

              <CardContent className={classes.blockContent}>
                {/* Controles de formatação do Título */}
                <FormatControls
                  format={block.data.titleFormat || {}}
                  onFormatChange={(property, value) => updateFormat(block.id, 'titleFormat', property, value)}
                  label="Título"
                />
                <TextField
                  label="Título"
                  value={block.data.title || ''}
                  onChange={(e) => updateBlock(block.id, 'title', e.target.value)}
                  variant="outlined"
                  size="small"
                  className={classes.fullWidth}
                  margin="dense"
                />

                {block.type === 'text' && (
                  <>
                    {/* Controles de formatação do Conteúdo */}
                    <FormatControls
                      format={block.data.contentFormat || {}}
                      onFormatChange={(property, value) => updateFormat(block.id, 'contentFormat', property, value)}
                      label="Conteúdo"
                    />
                    <TextField
                      label="Conteúdo"
                      value={block.data.content || ''}
                      onChange={(e) => updateBlock(block.id, 'content', e.target.value)}
                      variant="outlined"
                      size="small"
                      multiline
                      rows={4}
                      className={classes.fullWidth}
                      margin="dense"
                      helperText="Use quebras de linha e numeração (1., 2., 3.) para listas ordenadas"
                    />
                  </>
                )}

                {block.type === 'image' && (
                  <TextField
                    label="URL da Imagem"
                    value={block.data.url || ''}
                    onChange={(e) => updateBlock(block.id, 'url', e.target.value)}
                    variant="outlined"
                    size="small"
                    className={classes.fullWidth}
                    margin="dense"
                    helperText="URL completa da imagem (https://...)"
                  />
                )}

                {block.type === 'video' && (
                  <TextField
                    label="ID do Vídeo YouTube"
                    value={block.data.videoId || ''}
                    onChange={(e) => updateBlock(block.id, 'videoId', e.target.value)}
                    variant="outlined"
                    size="small"
                    className={classes.fullWidth}
                    margin="dense"
                    helperText="Apenas o ID do vídeo (ex: dQw4w9WgXcQ)"
                  />
                )}

                {/* Controles de formatação da Descrição */}
                <FormatControls
                  format={block.data.descriptionFormat || {}}
                  onFormatChange={(property, value) => updateFormat(block.id, 'descriptionFormat', property, value)}
                  label="Descrição"
                />
                <TextField
                  label="Descrição (opcional)"
                  value={block.data.description || ''}
                  onChange={(e) => updateBlock(block.id, 'description', e.target.value)}
                  variant="outlined"
                  size="small"
                  className={classes.fullWidth}
                  margin="dense"
                />
              </CardContent>
            </Card>
          ))
      )}
    </div>
  );
};

export default ContentBlocksManager;
