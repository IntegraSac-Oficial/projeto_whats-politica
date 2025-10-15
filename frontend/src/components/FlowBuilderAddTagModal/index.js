import React, { useState, useEffect, useRef, useCallback } from 'react';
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

// Types
interface ITag {
  id: number;
  name: string;
  color?: string;
}

interface ITagNodeData {
  tagIds: number[];
  method: 'add' | 'remove';
}

interface ITagNode {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: ITagNodeData;
}

type TModalAdd = 'create' | 'edit' | null;

interface FlowBuilderAddTagModalProps {
  open: TModalAdd;
  onClose: () => void;
  onSave: (data: ITagNodeData) => void;
  onUpdate: (node: ITagNode) => void;
  data?: ITagNode;
}

interface TagsContainerProps {
  initialTagIds: number[];
  selectedTags: ITag[];
  setSelectedTags: (tags: ITag[]) => void;
}

const TagsContainer = ({
  initialTagIds,
  selectedTags,
  setSelectedTags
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

  useEffect(() => {
    setSelectedTags(
      tags.filter(tag => initialTagIds.find(id => id === tag.id))
    );
  }, [tags, initialTagIds]);

  const createTag = async (data: { name: string; color?: string }) => {
    try {
      const response = await api.post(`/tags`, data);
      return response.data;
    } catch (err) {
      toastError(err);
    }
  };

  const loadTags = async () => {
    try {
      const { data } = await api.get(`/tags/list`);
      setTags(data);
    } catch (err) {
      toastError(err);
    }
  };

  const onChange = async (value: (ITag | string)[], reason: string) => {
    let optionsChanged: ITag[] = [];

    if (reason === 'create-option') {
      if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string') {
            if (item.length > 0) {
              const newTag = await createTag({ name: item });
              if (newTag) {
                optionsChanged.push(newTag);
              }
            }
          } else {
            optionsChanged.push(item);
          }
        }
      }
    } else {
      optionsChanged = value.filter((item) => typeof item !== 'string');
    }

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

const FlowBuilderAddTagModal: React.FC<FlowBuilderAddTagModalProps> = ({
  open,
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

  useEffect(() => {
    if (open === 'edit') {
      if (!data) {
        throw new Error('Data is required');
      }
      setActiveModal(true);
      setMethod(data.data?.method || 'add');
    } else if (open === 'create') {
      setActiveModal(true);
      setMethod('add');
    } else {
      setActiveModal(false);
    }
    
    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  // Separate useEffect to handle selectedTags reset for create mode
  useEffect(() => {
    if (open === 'create') {
      setSelectedTags([]);
    }
  }, [open]);

  const handleClose = () => {
    setActiveModal(false);
    onClose();
  };

  const handleSave = () => {
    const formData: ITagNodeData = {
      tagIds: selectedTags.map(tag => tag.id),
      method,
    };

    if (open === 'edit') {
      if (!data) {
        console.error('Propriedade data não encontrada.');
        toast.error('Erro interno ao editar o node.');
        return;
      }

      onUpdate({
        ...data,
        data: formData,
      });
    } else if (open === 'create') {
      onSave(formData);
    }

    handleClose();
  };

  const labels = {
    title: open === 'edit' ? 'Editar Tags' : 'Adicionar Tags',
    btn: open === 'edit' ? 'Salvar' : 'Adicionar'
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
          initialTagIds={data?.data?.tagIds || []}
          selectedTags={selectedTags}
          setSelectedTags={handleSetSelectedTags}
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