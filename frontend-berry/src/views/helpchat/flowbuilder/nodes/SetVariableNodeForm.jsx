import { useState, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Autocomplete from '@mui/material/Autocomplete';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Divider from '@mui/material/Divider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';

// icons
import { IconVariable, IconPlus, IconUser, IconPhone, IconMail, IconMessage, IconTicket, IconUsers, IconClock, IconHash } from '@tabler/icons-react';

// constants
import { SYSTEM_VARIABLES } from './constants';

// ==============================|| SET VARIABLE NODE FORM ||============================== //

const SetVariableNodeForm = ({ formData, setFormData, variables, setVariables }) => {
  const theme = useTheme();
  const valueInputRef = useRef(null);

  // Backward compat: migrate variableValue → value on first render
  if (formData.variableValue !== undefined && formData.value === undefined) {
    const migrated = { ...formData, value: formData.value || formData.variableValue || '' };
    delete migrated.variableValue;
    setFormData(migrated);
  }
  
  // States
  const [variableMenuAnchor, setVariableMenuAnchor] = useState(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newVariableName, setNewVariableName] = useState('');

  // Get icon for system variable
  const getVariableIcon = (name) => {
    if (name.includes('nome') || name.includes('name')) return IconUser;
    if (name.includes('telefone') || name.includes('phone')) return IconPhone;
    if (name.includes('email')) return IconMail;
    if (name.includes('mensagem') || name.includes('message')) return IconMessage;
    if (name.includes('ticket')) return IconTicket;
    if (name.includes('fila') || name.includes('queue')) return IconUsers;
    if (name.includes('data') || name.includes('hora') || name.includes('time')) return IconClock;
    if (name.includes('id')) return IconHash;
    return IconVariable;
  };

  // Build options list - user variables first, then system, then create option
  const userVariables = Object.keys(variables || {}).map(name => ({
    name,
    description: 'Variável do usuário',
    type: 'user'
  }));

  const systemVariables = SYSTEM_VARIABLES.map(v => ({
    ...v,
    type: 'system'
  }));

  const allVariableOptions = [
    ...userVariables,
    ...systemVariables
  ];

  // Handle variable selection for name
  const handleVariableSelect = (event, newValue) => {
    if (newValue === null) {
      setFormData({ ...formData, variableName: '' });
    } else if (typeof newValue === 'string') {
      // User typed a new value
      const sanitized = newValue.replace(/[^a-zA-Z0-9_]/g, '');
      setFormData({ ...formData, variableName: sanitized });
    } else if (newValue.inputValue) {
      // Create new variable option selected
      setNewVariableName(newValue.inputValue);
      setCreateDialogOpen(true);
    } else {
      // Existing variable selected
      setFormData({ ...formData, variableName: newValue.name });
    }
  };

  // Create new variable
  const handleCreateVariable = () => {
    const sanitized = newVariableName.replace(/[^a-zA-Z0-9_]/g, '');
    if (sanitized && setVariables) {
      setVariables(prev => ({
        ...prev,
        [sanitized]: ''
      }));
      setFormData({ ...formData, variableName: sanitized });
    }
    setCreateDialogOpen(false);
    setNewVariableName('');
  };

  // Insert variable into value field
  const handleInsertVariable = (varName) => {
    const input = valueInputRef.current;
    const currentValue = formData.value || '';
    
    if (input) {
      const start = input.selectionStart || currentValue.length;
      const end = input.selectionEnd || currentValue.length;
      const newValue = currentValue.substring(0, start) + `{{${varName}}}` + currentValue.substring(end);
      setFormData({ ...formData, value: newValue });
      
      // Set cursor position after inserted variable
      setTimeout(() => {
        const newPos = start + varName.length + 4; // 4 = {{}}
        input.setSelectionRange(newPos, newPos);
        input.focus();
      }, 0);
    } else {
      setFormData({ ...formData, value: currentValue + `{{${varName}}}` });
    }
    
    setVariableMenuAnchor(null);
  };

  // Filter options for autocomplete
  const filterOptions = (options, params) => {
    const filtered = options.filter(option => 
      option.name.toLowerCase().includes(params.inputValue.toLowerCase())
    );

    const { inputValue } = params;
    const isExisting = options.some(option => option.name === inputValue);
    
    if (inputValue !== '' && !isExisting) {
      filtered.push({
        inputValue,
        name: `Criar "${inputValue}"`,
        type: 'create'
      });
    }

    return filtered;
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      {/* Info Box */}
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(121, 85, 72, 0.1)' : 'rgba(121, 85, 72, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(121, 85, 72, 0.3)' : 'rgba(121, 85, 72, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconVariable size={18} style={{ color: '#795548', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#795548', mb: 0.5 }}>
              Definir Variável
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Cria ou atualiza uma variável que pode ser usada em outros nós do fluxo.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Variable Name - Autocomplete */}
      <Autocomplete
        freeSolo
        selectOnFocus
        clearOnBlur
        handleHomeEndKeys
        value={allVariableOptions.find(v => v.name === formData.variableName) || formData.variableName || null}
        onChange={handleVariableSelect}
        filterOptions={filterOptions}
        options={allVariableOptions}
        getOptionLabel={(option) => {
          if (typeof option === 'string') return option;
          if (option.inputValue) return option.inputValue;
          return option.name;
        }}
        groupBy={(option) => {
          if (option.type === 'create') return 'Criar Nova';
          if (option.type === 'user') return 'Minhas Variáveis';
          return 'Variáveis do Sistema';
        }}
        renderOption={(props, option) => {
          const { key, ...otherProps } = props;
          const Icon = option.type === 'create' ? IconPlus : getVariableIcon(option.name);
          return (
            <li key={key} {...otherProps}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                <Icon size={16} style={{ color: option.type === 'create' ? '#4CAF50' : '#795548' }} />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" sx={{ color: option.type === 'create' ? '#4CAF50' : 'inherit' }}>
                    {option.type === 'create' ? option.name : `{{${option.name}}}`}
                  </Typography>
                  {option.description && option.type !== 'create' && (
                    <Typography variant="caption" color="text.secondary">
                      {option.description}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </li>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Nome da Variável"
            placeholder="Selecione ou digite para criar"
            helperText="Escolha uma variável existente ou digite para criar uma nova"
          />
        )}
      />

      {/* Value Field with Variable Picker */}
      <TextField
        fullWidth
        multiline
        rows={3}
        label="Valor"
        value={formData.value || ''}
        onChange={(e) => setFormData({ ...formData, value: e.target.value })}
        placeholder="Digite o valor ou insira variáveis"
        inputRef={valueInputRef}
        helperText="Use o botão ao lado para inserir variáveis"
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end" sx={{ alignSelf: 'flex-start', mt: 1 }}>
                <IconButton
                  size="small"
                  onClick={(e) => setVariableMenuAnchor(e.currentTarget)}
                  sx={{
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(121, 85, 72, 0.2)' : 'rgba(121, 85, 72, 0.1)',
                    '&:hover': {
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(121, 85, 72, 0.3)' : 'rgba(121, 85, 72, 0.2)'
                    }
                  }}
                >
                  <IconVariable size={18} style={{ color: '#795548' }} />
                </IconButton>
              </InputAdornment>
            )
          }
        }}
      />

      {/* Variable Picker Menu */}
      <Menu
        anchorEl={variableMenuAnchor}
        open={Boolean(variableMenuAnchor)}
        onClose={() => setVariableMenuAnchor(null)}
        slotProps={{
          paper: {
            sx: { maxHeight: 300, width: 280 }
          }
        }}
      >
        {userVariables.length > 0 && (
          <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 0.5, display: 'block' }}>
            Minhas Variáveis
          </Typography>
        )}
        {userVariables.map((v) => {
          const Icon = getVariableIcon(v.name);
          return (
            <MenuItem key={v.name} onClick={() => handleInsertVariable(v.name)}>
              <ListItemIcon>
                <Icon size={16} />
              </ListItemIcon>
              <ListItemText 
                primary={`{{${v.name}}}`}
                primaryTypographyProps={{ variant: 'body2' }}
              />
            </MenuItem>
          );
        })}
        
        {userVariables.length > 0 && <Divider />}
        
        <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 0.5, display: 'block' }}>
          Variáveis do Sistema
        </Typography>
        {systemVariables.map((v) => {
          const Icon = getVariableIcon(v.name);
          return (
            <MenuItem key={v.name} onClick={() => handleInsertVariable(v.name)}>
              <ListItemIcon>
                <Icon size={16} />
              </ListItemIcon>
              <ListItemText 
                primary={`{{${v.name}}}`}
                secondary={v.description}
                primaryTypographyProps={{ variant: 'body2' }}
                secondaryTypographyProps={{ variant: 'caption' }}
              />
            </MenuItem>
          );
        })}
      </Menu>

      {/* Create Variable Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Criar Nova Variável</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Nome da Variável"
            value={newVariableName}
            onChange={(e) => setNewVariableName(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
            placeholder="minhaVariavel"
            helperText="Use apenas letras, números e underscore (_)"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancelar</Button>
          <Button 
            onClick={handleCreateVariable} 
            variant="contained"
            disabled={!newVariableName.trim()}
          >
            Criar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview */}
      {formData.variableName && (
        <Box
          sx={{
            p: 1.5,
            borderRadius: 2,
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.03)',
            border: `1px solid ${theme.palette.divider}`
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
            Preview:
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Chip
              label={`{{${formData.variableName}}}`}
              size="small"
              icon={<IconVariable size={12} />}
              sx={{
                bgcolor: '#795548',
                color: '#fff',
                fontWeight: 600,
                '& .MuiChip-icon': { color: '#fff' }
              }}
            />
            <Typography variant="body2" color="text.secondary">=</Typography>
            <Typography 
              variant="body2" 
              sx={{ 
                fontFamily: 'monospace',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
                px: 1,
                py: 0.25,
                borderRadius: 1,
                maxWidth: 200,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {formData.value || '(vazio)'}
            </Typography>
          </Stack>
        </Box>
      )}
    </Stack>
  );
};

export default SetVariableNodeForm;
