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
  useTheme,
  Typography,
  IconButton
} from '@mui/material';
import { Autocomplete, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { toast } from 'react-toastify';

import api from '../../services/api';
import toastError from '../../errors/toastError';

// Types removed for JavaScript compatibility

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

  return (
    <div style={{ marginTop: theme.spacing(2) }}>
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
            />
          ))
        }
        renderInput={(params) => (
          <TextField
            {...params}
            variant="outlined"
            label="Tags"
            placeholder="Digite para buscar ou criar uma nova tag"
          />
        )}
        PaperComponent={({ children }) => (
          <Paper style={{ backgroundColor: theme.palette.background.paper }}>
            {children}
          </Paper>
        )}
      />
    </div>
  );
};

const FlowBuilderAddTagModal = ({
  isOpen,
  onClose,
  onSave,
  onUpdate,
  data
}) => {
  const theme = useTheme();
  const isMounted = useRef(true);
  const [activeModal, setActiveModal] = useState(false);
  const [selectedTags, setSelectedTags] = useState([]);
  const [method, setMethod] = useState('add');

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
          borderRadius: '16px',
          maxHeight: '90vh'
        }
      }}
    >
      <DialogTitle
        style={{
          backgroundColor: theme.palette.background.paper,
          color: theme.palette.text.primary,
          borderBottom: `1px solid ${theme.palette.divider}`,
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <Typography variant="h6">{labels.title}</Typography>
        <IconButton
          aria-label="close"
          onClick={handleClose}
          size="small"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        style={{
          backgroundColor: theme.palette.background.default,
          padding: '24px'
        }}
      >
        <FormControl fullWidth style={{ marginBottom: theme.spacing(3) }}>
          <InputLabel id="method-select-label">Ação</InputLabel>
          <Select
            labelId="method-select-label"
            value={method}
            label="Ação"
            onChange={(e) => setMethod(e.target.value)}
            style={{
              minWidth: 120,
              borderRadius: 8,
            }}
          >
            <MenuItem value="add">Adicionar Tags</MenuItem>
            <MenuItem value="remove">Remover Tags</MenuItem>
          </Select>
        </FormControl>

        <TagsContainer
          initialTagIds={initialTagIds}
          selectedTags={selectedTags}
          setSelectedTags={handleSetSelectedTags}
          isOpen={isOpen}
        />
      </DialogContent>

      <DialogActions
        style={{
          padding: '16px 24px',
          borderTop: `1px solid ${theme.palette.divider}`,
          backgroundColor: theme.palette.background.paper
        }}
      >
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={selectedTags.length === 0}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderAddTagModal;