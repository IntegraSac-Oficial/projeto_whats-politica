import { useState, useEffect, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';

// api
import api from 'services/api';

// ==============================|| TAG NODE FORM ||============================== //

const TagNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [tags, setTags] = useState([]);
  const [loadingTags, setLoadingTags] = useState(true);

  // Backward compat: migrate 'action' to 'method' on init
  useEffect(() => {
    if (formData.action && !formData.method) {
      setFormData(prev => ({
        ...prev,
        method: prev.method || prev.action || 'add'
      }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load tags from API
  useEffect(() => {
    const fetchTags = async () => {
      try {
        setLoadingTags(true);
        const { data } = await api.get('/tags/list');
        setTags(data || []);
      } catch (error) {
        console.error('Erro ao carregar tags:', error);
        setTags([]);
      } finally {
        setLoadingTags(false);
      }
    };
    fetchTags();
  }, []);

  // Get selected tags objects from IDs
  const selectedTags = useMemo(() => {
    const selectedIds = formData.tagIds || [];
    return tags.filter(tag => selectedIds.includes(tag.id));
  }, [formData.tagIds, tags]);

  const handleTagsChange = (event, newValue) => {
    setFormData({
      ...formData,
      tagIds: newValue.map(tag => tag.id),
      tags: newValue // Store full tag objects for reference
    });
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      <FormControl fullWidth>
        <InputLabel>Ação</InputLabel>
        <Select
          value={formData.method || 'add'}
          label="Ação"
          onChange={(e) => setFormData({ ...formData, method: e.target.value })}
        >
          <MenuItem value="add">Adicionar Tag</MenuItem>
          <MenuItem value="remove">Remover Tag</MenuItem>
        </Select>
      </FormControl>

      <Autocomplete
        multiple
        options={tags}
        value={selectedTags}
        onChange={handleTagsChange}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value.id}
        loading={loadingTags}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Selecionar Tags"
            placeholder={selectedTags.length === 0 ? "Buscar tags..." : ""}
            slotProps={{
              input: {
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingTags ? <CircularProgress color="inherit" size={20} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                )
              }
            }}
          />
        )}
        renderOption={(props, option) => {
          const { key, ...otherProps } = props;
          return (
            <Box
              component="li"
              key={key}
              {...otherProps}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
            >
              <Box
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  bgcolor: option.color,
                  flexShrink: 0
                }}
              />
              <Typography variant="body2">{option.name}</Typography>
            </Box>
          );
        }}
        renderTags={(value, getTagProps) =>
          value.map((option, index) => {
            const { key, ...tagProps } = getTagProps({ index });
            return (
              <Chip
                key={key}
                label={option.name}
                size="small"
                {...tagProps}
                style={{
                  backgroundColor: option.color,
                  color: '#fff'
                }}
                sx={{
                  fontWeight: 500,
                  '& .MuiChip-deleteIcon': {
                    color: 'rgba(255,255,255,0.7)',
                    '&:hover': {
                      color: '#fff'
                    }
                  }
                }}
              />
            );
          })
        }
        noOptionsText="Nenhuma tag encontrada"
        loadingText="Carregando tags..."
      />

      <Typography variant="caption" color="text.secondary">
        {formData.method === 'add'
          ? 'As tags selecionadas serão adicionadas ao contato quando este nó for executado.'
          : 'As tags selecionadas serão removidas do contato quando este nó for executado.'
        }
      </Typography>
    </Stack>
  );
}

export default TagNodeForm;
