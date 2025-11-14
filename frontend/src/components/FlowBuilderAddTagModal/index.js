import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Paper,
  Typography,
  IconButton,
  Box,
  TextField
} from '@material-ui/core';
import { Autocomplete } from '@material-ui/lab';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiTag,
  FiCheck,
  FiSettings,
  FiHash
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

import api from '../../services/api';
import toastError from '../../errors/toastError';

// Types removed for JavaScript compatibility

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    marginBottom: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    letterSpacing: '-0.01em',
  },
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
  chip: {
    borderRadius: '8px',
    '&:hover': {
      opacity: 0.8,
    },
  },
  autocompleteTextField: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  autocompletePaper: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.95)' 
      : '#ffffff',
    backdropFilter: 'blur(10px)',
    borderRadius: '12px',
    boxShadow: theme.palette.type === 'dark' 
      ? '0 8px 32px rgba(0, 0, 0, 0.4)' 
      : '0 8px 32px rgba(0, 0, 0, 0.12)',
  },
}));

const TagsContainer = ({
  initialTagIds,
  selectedTags,
  setSelectedTags,
  isOpen
}) => {
  const isMounted = useRef(true);
  const theme = useTheme();
  const [tags, setTags] = useState([]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (isMounted.current) {
      loadTags();
    }
  }, []);

  // Recarregar tags sempre que o modal for aberto
  useEffect(() => {
    if (isOpen && (isOpen === 'edit' || isOpen === 'create')) {
      console.log('Modal opened, reloading tags...');
      loadTags();
    }
  }, [isOpen]);

  useEffect(() => {
    if (tags.length > 0 && initialTagIds.length > 0) {
      const filteredTags = tags.filter(tag => initialTagIds.find(id => id === tag.id));
      setSelectedTags(filteredTags);
    }
  }, [tags, initialTagIds]);

  const createTag = async (data) => {
    try {
      const response = await api.post(`/tags`, data);
      return response.data;
    } catch (err) {
      toastError(err);
    }
  };

  const loadTags = async () => {
    try {
      console.log('Loading attendance tags from backend...');
      const { data } = await api.get(`/tags/list`, { params: { kanban: 0 } });
      console.log('Attendance tags loaded from backend:', data);
      setTags(data);
    } catch (err) {
      toastError(err);
    }
  };

  const onChange = async (event, value, reason) => {
    console.log('onChange called:', { value, reason, selectedTags });
    let optionsChanged = [];

    if (reason === 'create-option') {
      console.log('Creating new tag option');
      if (Array.isArray(value)) {
        // Começar com as tags já selecionadas (objetos válidos)
        optionsChanged = selectedTags.slice();
        
        for (const item of value) {
          if (typeof item === 'string') {
            if (item.length > 0) {
              console.log('Creating tag with name:', item);
              const newTag = await createTag({ name: item });
              console.log('New tag created:', newTag);
              if (newTag) {
                optionsChanged.push(newTag);
                // Atualizar a lista de tags disponíveis
                setTags(prevTags => [...prevTags, newTag]);
              }
            }
          } else {
            // Se é um objeto (tag existente), verificar se já não está na lista
            const exists = optionsChanged.find(tag => tag.id === item.id);
            if (!exists) {
              optionsChanged.push(item);
            }
          }
        }
      }
    } else {
      // Para seleção normal, manter todas as tags válidas (objetos)
      if (Array.isArray(value)) {
        optionsChanged = value;
      } else {
        // Se value não é um array, tratar como array vazio
        optionsChanged = [];
      }
    }

    console.log('Setting selectedTags to:', optionsChanged);
    setSelectedTags(optionsChanged);
  };

  const classes = useStyles();
  const darkMode = theme.palette.type === 'dark';

  return (
    <Box style={{ marginTop: '16px' }}>
      <Autocomplete
        multiple
        freeSolo
        options={tags}
        value={selectedTags}
        onChange={onChange}
        getOptionLabel={(option) => typeof option === 'string' ? option : option.name}
        isOptionEqualToValue={(option, value) => {
          if (typeof option === 'string' && typeof value === 'string') {
            return option === value;
          }
          if (typeof option === 'object' && typeof value === 'object') {
            return option.id === value.id;
          }
          return false;
        }}
        renderTags={(value, getTagProps) =>
          value.map((option, index) => (
            <Chip
              key={typeof option === 'string' ? option : option.id}
              variant="outlined"
              label={typeof option === 'string' ? option : option.name}
              {...getTagProps({ index })}
              className={classes.chip}
              style={{
                borderRadius: '8px',
                backgroundColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.08)' 
                  : 'rgba(0, 0, 0, 0.04)',
                borderColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.2)' 
                  : 'rgba(0, 0, 0, 0.2)',
              }}
            />
          ))
        }
        renderInput={(params) => (
          <TextField
            {...params}
            variant="outlined"
            label="Tags"
            placeholder="Digite para buscar ou criar uma nova tag"
            className={classes.autocompleteTextField}
          />
        )}
        PaperComponent={({ children }) => (
          <Paper className={classes.autocompletePaper}>
            {children}
          </Paper>
        )}
      />
    </Box>
  );
};

const FlowBuilderAddTagModal = ({
  isOpen,
  onClose,
  onSave,
  onUpdate,
  data
}) => {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  const [activeModal, setActiveModal] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [method, setMethod] = useState('add');

  // Obter cor da categoria do node (tag está na categoria Ações - vermelho)
  const nodeCategoryColor = getNodeColorByCategory('tag');
  const darkMode = theme.palette.type === 'dark';

  const handleSetSelectedTags = useCallback((tags) => {
    setSelectedTags(tags);
  }, []);

  const initialTagIds = useMemo(() => {
    return data?.data?.tagIds || [];
  }, [data?.data?.tagIds]);

  useEffect(() => {
    if (isOpen === 'edit') {
      if (!data) {
        throw new Error('Data is required');
      }
      setActiveModal(true);
      setMethod(data.data?.method || 'add');
    } else if (isOpen === 'create') {
      setActiveModal(true);
      setMethod('add');
    } else {
      setActiveModal(false);
    }
    
    return () => {
      isMounted.current = false;
    };
  }, [isOpen, data]);

  // Separate useEffect to handle selectedTags reset for create mode
  useEffect(() => {
    if (isOpen === 'create') {
      setSelectedTags([]);
    }
  }, [isOpen]);

  const handleClose = () => {
    setActiveModal(false);
    onClose();
  };

  const handleSave = () => {
    const formData = {
      tagIds: selectedTags.map(tag => tag.id),
      method,
    };

    console.log('FlowBuilderAddTagModal handleSave called');
    console.log('selectedTags:', selectedTags);
    console.log('formData:', formData);
    console.log('open mode:', isOpen);
    console.log('data prop:', data);

    if (isOpen === 'edit') {
      if (!data) {
        console.error('Propriedade data não encontrada.');
        toast.error('Erro interno ao editar o node.');
        return;
      }

      console.log('Calling onUpdate with formData directly:', formData);

      // Para o modo edit, passar apenas os dados do formulário
      // O handleNodeConfigSave vai mesclar com os dados existentes do node
      onUpdate(formData);
    } else if (isOpen === 'create') {
      console.log('Calling onSave with:', formData);
      onSave(formData);
    }

    handleClose();
  };

  const labels = {
    title: isOpen === 'edit' ? 'Editar Tags' : 'Adicionar Tags',
    btn: isOpen === 'edit' ? 'Salvar' : 'Adicionar'
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      aria-labelledby="form-dialog-title"
      maxWidth="sm"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: '24px',
          maxHeight: '90vh',
          overflow: 'hidden',
          boxShadow: darkMode 
            ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
            : '0 20px 60px rgba(0, 0, 0, 0.15)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        }
      }}
    >
      <DialogTitle
        style={{
          background: darkMode 
            ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
            : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
          borderBottom: `2px solid ${nodeCategoryColor}40`,
          padding: '20px 28px',
          margin: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Efeito de brilho sutil */}
        <Box
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }}
        />
        
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 700,
              fontSize: '20px',
              letterSpacing: '-0.02em',
              color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <FiTag style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {labels.title}
          </Typography>
          <IconButton
            aria-label="close"
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiSettings style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Ação
          </Typography>
          
          <FormControl fullWidth>
            <InputLabel 
              id="method-select-label"
              style={{
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              }}
            >
              Ação
            </InputLabel>
            <Select
              labelId="method-select-label"
              value={method}
              label="Ação"
              onChange={(e) => setMethod(e.target.value)}
              className={classes.modernSelect}
              style={{
                borderRadius: '12px',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
              }}
            >
              <MenuItem value="add" style={{ fontSize: '14px' }}>Adicionar Tags</MenuItem>
              <MenuItem value="remove" style={{ fontSize: '14px' }}>Remover Tags</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Tags
          </Typography>

          <TagsContainer
            initialTagIds={initialTagIds}
            selectedTags={selectedTags}
            setSelectedTags={handleSetSelectedTags}
            isOpen={isOpen}
          />
        </Box>
      </DialogContent>

      <DialogActions
        style={{
          padding: '20px 28px',
          borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
          flexShrink: 0,
          background: darkMode 
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
            : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
          justifyContent: 'flex-end',
          gap: '12px',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button 
          onClick={handleClose} 
          variant="outlined"
          className={classes.modernButton}
          style={{
            color: '#ef4444',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          }}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={selectedTags.length === 0}
          startIcon={<FiCheck />}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            opacity: selectedTags.length === 0 ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (selectedTags.length > 0) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderAddTagModal;