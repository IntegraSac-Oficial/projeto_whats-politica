import { useState, useRef, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Autocomplete from '@mui/material/Autocomplete';

// tabler icons
import { IconVariable, IconPlus } from '@tabler/icons-react';

// constants
import { SYSTEM_VARIABLES } from './constants';

// ==============================|| INPUT NODE FORM ||============================== //

const InputNodeForm = ({ formData, setFormData, variables = {}, setVariables }) => {
  const theme = useTheme();
  const [varMenuAnchor, setVarMenuAnchor] = useState(null);
  const [createVarModalOpen, setCreateVarModalOpen] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const messageInputRef = useRef(null);

  // Get custom variables (excluding system ones)
  const customVariables = useMemo(() => {
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    return Object.keys(variables).filter(v => !systemNames.includes(v));
  }, [variables]);

  // All variables for selection
  const allVariableOptions = useMemo(() => {
    const systemOpts = SYSTEM_VARIABLES.map(v => ({
      name: v.name,
      label: v.label,
      type: 'system'
    }));
    const customOpts = customVariables.map(v => ({
      name: v,
      label: v,
      type: 'custom'
    }));
    // Add "create new" option at the end
    return [...systemOpts, ...customOpts, { name: '__create__', label: '+ Criar variável', type: 'action' }];
  }, [customVariables]);

  // Get selected variable object
  const selectedVariable = useMemo(() => {
    if (!formData.variableName) return null;
    return allVariableOptions.find(v => v.name === formData.variableName && v.type !== 'action') || null;
  }, [formData.variableName, allVariableOptions]);

  // Insert variable into message at cursor position
  const handleInsertVariable = (varName) => {
    const currentMessage = formData.userMessage || formData.message || '';
    const variableText = `{{${varName}}}`;
    
    const textarea = messageInputRef.current?.querySelector('textarea');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newMessage = currentMessage.substring(0, start) + variableText + currentMessage.substring(end);
      setFormData({ ...formData, userMessage: newMessage, message: newMessage });
      
      setTimeout(() => {
        textarea.focus();
        const newPos = start + variableText.length;
        textarea.setSelectionRange(newPos, newPos);
      }, 0);
    } else {
      setFormData({ ...formData, userMessage: currentMessage + variableText, message: currentMessage + variableText });
    }
    
    setVarMenuAnchor(null);
  };

  const handleVariableSelect = (event, newValue) => {
    // Check if "create new" was selected
    if (newValue?.name === '__create__') {
      setCreateVarModalOpen(true);
      return;
    }
    
    setFormData({ 
      ...formData, 
      variableName: newValue?.name || '',
      saveToVariable: newValue?.name || ''
    });
  };

  // Create new variable
  const handleCreateVariable = () => {
    if (!newVarName.trim()) return;
    
    const varName = newVarName.trim().replace(/\s+/g, '_');
    
    // Check if already exists
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    if (systemNames.includes(varName) || customVariables.includes(varName)) {
      return;
    }
    
    // Add to variables
    if (setVariables) {
      setVariables(prev => ({ ...prev, [varName]: '' }));
    }
    
    // Select the new variable
    setFormData({ 
      ...formData, 
      variableName: varName,
      saveToVariable: varName
    });
    
    setNewVarName('');
    setCreateVarModalOpen(false);
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />
      
      {/* Message field with variable button */}
      <Box sx={{ position: 'relative' }}>
        <TextField
          ref={messageInputRef}
          fullWidth
          multiline
          rows={3}
          label="Mensagem para o usuário"
          value={formData.userMessage || formData.message || ''}
          onChange={(e) => setFormData({ ...formData, userMessage: e.target.value, message: e.target.value })}
          placeholder="Digite a mensagem que será exibida para o usuário"
          sx={{
            '& .MuiOutlinedInput-root': {
              pr: 5
            }
          }}
        />
        {/* Variable button */}
        <IconButton
          size="small"
          onClick={(e) => setVarMenuAnchor(e.currentTarget)}
          sx={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 188, 212, 0.15)' : 'rgba(0, 188, 212, 0.1)',
            color: theme.palette.mode === 'dark' ? '#00BCD4' : '#00838F',
            border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(0, 188, 212, 0.3)' : 'rgba(0, 188, 212, 0.3)'}`,
            '&:hover': {
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 188, 212, 0.25)' : 'rgba(0, 188, 212, 0.2)',
              color: theme.palette.mode === 'dark' ? '#4DD0E1' : '#006064'
            }
          }}
          title="Inserir variável"
        >
          <IconVariable size={18} />
        </IconButton>
        
        {/* Variables Menu */}
        <Menu
          anchorEl={varMenuAnchor}
          open={Boolean(varMenuAnchor)}
          onClose={() => setVarMenuAnchor(null)}
          PaperProps={{
            sx: {
              maxHeight: 300,
              minWidth: 220
            }
          }}
        >
          <Typography
            variant="caption"
            sx={{
              px: 2,
              py: 1,
              display: 'block',
              fontWeight: 600,
              color: theme.palette.info.main,
              textTransform: 'uppercase',
              fontSize: '0.65rem',
              letterSpacing: '0.05em'
            }}
          >
            Variáveis do Sistema
          </Typography>
          {SYSTEM_VARIABLES.map((v) => (
            <MenuItem
              key={v.name}
              onClick={() => handleInsertVariable(v.name)}
              sx={{ py: 0.75 }}
            >
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
                <Typography variant="body2">{v.label}</Typography>
                <Chip
                  label={`{{${v.name}}}`}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    bgcolor: theme.palette.info.light,
                    color: theme.palette.info.dark
                  }}
                />
              </Stack>
            </MenuItem>
          ))}
          {customVariables.length > 0 && (
            <>
              <Divider sx={{ my: 1 }} />
              <Typography
                variant="caption"
                sx={{
                  px: 2,
                  py: 1,
                  display: 'block',
                  fontWeight: 600,
                  color: theme.palette.secondary.main,
                  textTransform: 'uppercase',
                  fontSize: '0.65rem',
                  letterSpacing: '0.05em'
                }}
              >
                Variáveis Personalizadas
              </Typography>
              {customVariables.map((v) => (
                <MenuItem
                  key={v}
                  onClick={() => handleInsertVariable(v)}
                  sx={{ py: 0.75 }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
                    <Typography variant="body2">{v}</Typography>
                    <Chip
                      label={`{{${v}}}`}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        bgcolor: theme.palette.secondary.light,
                        color: theme.palette.secondary.dark
                      }}
                    />
                  </Stack>
                </MenuItem>
              ))}
            </>
          )}
          <Divider sx={{ my: 1 }} />
          <MenuItem
            onClick={() => {
              setVarMenuAnchor(null);
              setCreateVarModalOpen(true);
            }}
            sx={{ 
              py: 0.75,
              color: theme.palette.primary.main,
              fontWeight: 500
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconPlus size={16} />
              <Typography variant="body2" fontWeight={500}>Criar variável</Typography>
            </Stack>
          </MenuItem>
        </Menu>
      </Box>

      {/* Variable selector - Autocomplete */}
      <Autocomplete
        options={allVariableOptions}
        value={selectedVariable}
        onChange={handleVariableSelect}
        getOptionLabel={(option) => option.label || option.name}
        isOptionEqualToValue={(option, value) => option.name === value?.name}
        groupBy={(option) => {
          if (option.type === 'action') return '';
          return option.type === 'system' ? 'Variáveis do Sistema' : 'Variáveis Personalizadas';
        }}
        filterOptions={(options, state) => {
          // Filter normal options but always keep the "create" action
          const filtered = options.filter(opt => {
            if (opt.type === 'action') return true;
            const label = (opt.label || opt.name).toLowerCase();
            return label.includes(state.inputValue.toLowerCase());
          });
          return filtered;
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Salvar resposta em"
            placeholder="Selecione uma variável..."
            helperText="A resposta do usuário será armazenada nesta variável"
          />
        )}
        renderOption={(props, option) => {
          const { key, ...otherProps } = props;
          
          // Render "Criar variável" option differently
          if (option.type === 'action') {
            return (
              <Box
                component="li"
                key={key}
                {...otherProps}
                sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 1,
                  color: theme.palette.primary.main,
                  fontWeight: 500,
                  borderTop: `1px solid ${theme.palette.divider}`,
                  mt: 1,
                  pt: 1
                }}
              >
                <IconPlus size={16} />
                <Typography variant="body2" fontWeight={500}>Criar variável</Typography>
              </Box>
            );
          }
          
          return (
            <Box
              component="li"
              key={key}
              {...otherProps}
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Typography variant="body2">{option.label}</Typography>
              <Chip
                label={`{{${option.name}}}`}
                size="small"
                sx={{
                  height: 20,
                  fontSize: '0.65rem',
                  bgcolor: option.type === 'system' 
                    ? theme.palette.info.light 
                    : theme.palette.secondary.light,
                  color: option.type === 'system'
                    ? theme.palette.info.dark
                    : theme.palette.secondary.dark
                }}
              />
            </Box>
          );
        }}
        renderGroup={(params) => {
          // Don't render group header for action items
          if (!params.group) {
            return <Box key={params.key}>{params.children}</Box>;
          }
          return (
            <Box key={params.key}>
              <Typography
                variant="caption"
                sx={{
                  px: 2,
                  py: 1,
                  display: 'block',
                  fontWeight: 600,
                  color: params.group === 'Variáveis do Sistema' 
                    ? theme.palette.info.main 
                    : theme.palette.secondary.main,
                  textTransform: 'uppercase',
                  fontSize: '0.65rem',
                  letterSpacing: '0.05em'
                }}
              >
                {params.group}
              </Typography>
              {params.children}
            </Box>
          );
        }}
        noOptionsText="Nenhuma variável encontrada"
      />

      <Typography variant="caption" color="text.secondary">
        Use o botão de variáveis para inserir dados dinâmicos na mensagem.
      </Typography>

      {/* Create Variable Modal */}
      <Dialog 
        open={createVarModalOpen} 
        onClose={() => setCreateVarModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconVariable size={20} color={theme.palette.primary.main} />
            <Typography variant="h6" fontWeight={600}>Criar Variável</Typography>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Nome da Variável"
            value={newVarName}
            onChange={(e) => setNewVarName(e.target.value)}
            placeholder="minhaVariavel"
            sx={{ mt: 1 }}
            helperText="Use apenas letras, números e underscores"
            onKeyPress={(e) => e.key === 'Enter' && handleCreateVariable()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateVarModalOpen(false)}>Cancelar</Button>
          <Button 
            variant="contained" 
            onClick={handleCreateVariable}
            disabled={!newVarName.trim()}
          >
            Criar
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default InputNodeForm;
