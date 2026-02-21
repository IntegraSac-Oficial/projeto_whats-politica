import { useState, useEffect, useMemo, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import InputAdornment from '@mui/material/InputAdornment';
import Popover from '@mui/material/Popover';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

// icons
import { IconGitBranch, IconVariable, IconTrash, IconPlus } from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';

// constants
import { SYSTEM_VARIABLES, IF_OPERATORS } from './constants';

// ==============================|| IF NODE FORM ||============================== //

const IfNodeForm = ({ formData, setFormData, variables = {}, setVariables }) => {
  const theme = useTheme();
  const [variableAnchor, setVariableAnchor] = useState(null);
  const [activeField, setActiveField] = useState(null);
  const [createVarModalOpen, setCreateVarModalOpen] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const inputRefs = useRef({});

  // Get custom variables (excluding system ones)
  const customVariables = useMemo(() => {
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    return Object.keys(variables || {}).filter(v => !systemNames.includes(v));
  }, [variables]);

  // Initialize conditions if not present
  useEffect(() => {
    if (!formData.conditions || formData.conditions.length === 0) {
      setFormData({
        ...formData,
        conditions: [{
          id: `cond_${Date.now()}`,
          variable: '',
          operator: 'equals_to',
          value: '',
          andConditions: [],
          orConditions: []
        }]
      });
    }
  }, []);

  // Create new variable
  const handleCreateVariable = () => {
    if (!newVarName.trim()) return;
    
    const varName = newVarName.trim().replace(/\s+/g, '_');
    
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    if (systemNames.includes(varName) || customVariables.includes(varName)) {
      return;
    }
    
    if (setVariables) {
      setVariables(prev => ({ ...prev, [varName]: '' }));
    }
    
    if (activeField) {
      handleSelectVariable(varName);
    }
    
    setNewVarName('');
    setCreateVarModalOpen(false);
  };

  // Handle variable picker open
  const handleOpenVariablePicker = (event, fieldInfo) => {
    setVariableAnchor(event.currentTarget);
    setActiveField(fieldInfo);
  };

  // Handle variable selection
  const handleSelectVariable = (varName) => {
    if (!activeField) return;
    
    const { conditionIndex, subIndex, type, field } = activeField;
    const variableText = `{{${varName}}}`;
    
    let currentValue = '';
    if (subIndex !== undefined && type) {
      const subKey = type === 'and' ? 'andConditions' : 'orConditions';
      currentValue = formData.conditions[conditionIndex][subKey][subIndex][field] || '';
    } else {
      currentValue = formData.conditions[conditionIndex][field] || '';
    }
    
    const refKey = `${conditionIndex}-${subIndex || 'main'}-${type || 'main'}-${field}`;
    const inputEl = inputRefs.current[refKey];
    let newValue = variableText;
    
    if (inputEl) {
      const cursorPos = inputEl.selectionStart || currentValue.length;
      newValue = currentValue.substring(0, cursorPos) + variableText + currentValue.substring(cursorPos);
    } else {
      newValue = currentValue + variableText;
    }
    
    if (subIndex !== undefined && type) {
      updateSubCondition(conditionIndex, subIndex, type, field, newValue);
    } else {
      updateCondition(conditionIndex, field, newValue);
    }
    
    setVariableAnchor(null);
    setActiveField(null);
  };

  const addCondition = () => {
    setFormData({
      ...formData,
      conditions: [
        ...(formData.conditions || []),
        {
          id: `cond_${Date.now()}`,
          variable: '',
          operator: 'equals_to',
          value: '',
          andConditions: [],
          orConditions: []
        }
      ]
    });
  };

  const removeCondition = (index) => {
    const newConditions = [...(formData.conditions || [])];
    newConditions.splice(index, 1);
    setFormData({ ...formData, conditions: newConditions });
  };

  const updateCondition = (index, field, value) => {
    const newConditions = [...(formData.conditions || [])];
    newConditions[index] = { ...newConditions[index], [field]: value };
    setFormData({ ...formData, conditions: newConditions });
  };

  const addSubCondition = (conditionIndex, type) => {
    const newConditions = [...(formData.conditions || [])];
    const subKey = type === 'and' ? 'andConditions' : 'orConditions';
    newConditions[conditionIndex][subKey] = [
      ...(newConditions[conditionIndex][subKey] || []),
      {
        id: `sub_${Date.now()}`,
        variable: '',
        operator: 'equals_to',
        value: '',
        type
      }
    ];
    setFormData({ ...formData, conditions: newConditions });
  };

  const removeSubCondition = (conditionIndex, subIndex, type) => {
    const newConditions = [...(formData.conditions || [])];
    const subKey = type === 'and' ? 'andConditions' : 'orConditions';
    newConditions[conditionIndex][subKey].splice(subIndex, 1);
    setFormData({ ...formData, conditions: newConditions });
  };

  const updateSubCondition = (conditionIndex, subIndex, type, field, value) => {
    const newConditions = [...(formData.conditions || [])];
    const subKey = type === 'and' ? 'andConditions' : 'orConditions';
    newConditions[conditionIndex][subKey][subIndex] = {
      ...newConditions[conditionIndex][subKey][subIndex],
      [field]: value
    };
    setFormData({ ...formData, conditions: newConditions });
  };

  const changeSubConditionType = (conditionIndex, subIndex, oldType, newType) => {
    const newConditions = [...(formData.conditions || [])];
    const oldKey = oldType === 'and' ? 'andConditions' : 'orConditions';
    const newKey = newType === 'and' ? 'andConditions' : 'orConditions';
    
    const subCondition = newConditions[conditionIndex][oldKey][subIndex];
    newConditions[conditionIndex][oldKey].splice(subIndex, 1);
    newConditions[conditionIndex][newKey] = [
      ...(newConditions[conditionIndex][newKey] || []),
      { ...subCondition, type: newType }
    ];
    setFormData({ ...formData, conditions: newConditions });
  };

  const isValueRequired = (operator) => {
    return !['is_empty', 'is_not_empty'].includes(operator);
  };

  const renderConditionRow = (condition, onChange, conditionIndex, subIndex = null, type = null, showDelete = false, onDelete = null) => {
    const varRefKey = `${conditionIndex}-${subIndex || 'main'}-${type || 'main'}-variable`;
    const valRefKey = `${conditionIndex}-${subIndex || 'main'}-${type || 'main'}-value`;
    
    return (
      <Stack spacing={1.5}>
        <Stack direction="row" spacing={1} alignItems="flex-start">
          <TextField
            fullWidth
            size="small"
            label="Variável"
            value={condition.variable || ''}
            onChange={(e) => onChange('variable', e.target.value)}
            placeholder="{{variavel}}"
            helperText="Use {{nome}} para variáveis"
            inputRef={(el) => { inputRefs.current[varRefKey] = el; }}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={(e) => handleOpenVariablePicker(e, { conditionIndex, subIndex, type, field: 'variable' })}
                      sx={{ 
                        color: '#F97316',
                        '&:hover': { bgcolor: 'rgba(249, 115, 22, 0.1)' }
                      }}
                      title="Inserir variável"
                    >
                      <IconVariable size={16} />
                    </IconButton>
                  </InputAdornment>
                )
              }
            }}
          />
          <FormControl sx={{ minWidth: 160 }} size="small">
            <InputLabel>Operador</InputLabel>
            <Select
              value={condition.operator || 'equals_to'}
              label="Operador"
              onChange={(e) => onChange('operator', e.target.value)}
            >
              {IF_OPERATORS.map(op => (
                <MenuItem key={op.value} value={op.value}>{op.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
          {isValueRequired(condition.operator) && (
            <TextField
              fullWidth
              size="small"
              label="Valor"
              value={condition.value || ''}
              onChange={(e) => onChange('value', e.target.value)}
              placeholder="valor ou {{variavel}}"
              inputRef={(el) => { inputRefs.current[valRefKey] = el; }}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={(e) => handleOpenVariablePicker(e, { conditionIndex, subIndex, type, field: 'value' })}
                        sx={{ 
                          color: '#F97316',
                          '&:hover': { bgcolor: 'rgba(249, 115, 22, 0.1)' }
                        }}
                        title="Inserir variável"
                      >
                        <IconVariable size={16} />
                      </IconButton>
                    </InputAdornment>
                  )
                }
              }}
            />
          )}
          {showDelete && onDelete && (
            <IconButton size="small" color="error" onClick={onDelete} sx={{ mt: 0.5 }}>
              <IconTrash size={16} />
            </IconButton>
          )}
        </Stack>
      </Stack>
    );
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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(249, 115, 22, 0.1)' : 'rgba(249, 115, 22, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(249, 115, 22, 0.3)' : 'rgba(249, 115, 22, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconGitBranch size={18} style={{ color: '#F97316', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#F97316', mb: 0.5 }}>
              Condição IF
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Avalia condições e direciona o fluxo. Se verdadeiro, segue pela saída "Sim", caso contrário pela saída "Não".
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Conditions */}
      <Stack spacing={2}>
        {(formData.conditions || []).map((condition, index) => (
          <SubCard
            key={condition.id || index}
            title={
              <Stack direction="row" alignItems="center" spacing={1}>
                <IconGitBranch size={16} style={{ color: '#F97316' }} />
                <span>Condição {index + 1}</span>
              </Stack>
            }
            secondary={
              (formData.conditions || []).length > 1 && (
                <IconButton size="small" color="error" onClick={() => removeCondition(index)}>
                  <IconTrash size={16} />
                </IconButton>
              )
            }
          >
            <Stack spacing={2}>
              {/* Main condition */}
              {renderConditionRow(
                condition,
                (field, value) => updateCondition(index, field, value),
                index
              )}

              {/* AND Subconditions */}
              {(condition.andConditions || []).map((subCond, subIndex) => (
                <Box
                  key={subCond.id || subIndex}
                  sx={{
                    ml: 2,
                    pl: 2,
                    borderLeft: `2px solid ${theme.palette.mode === 'dark' ? 'rgba(34, 197, 94, 0.5)' : 'rgba(34, 197, 94, 0.3)'}`
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <FormControl size="small" sx={{ minWidth: 80 }}>
                        <Select
                          value="and"
                          onChange={(e) => {
                            if (e.target.value !== 'and') {
                              changeSubConditionType(index, subIndex, 'and', e.target.value);
                            }
                          }}
                          sx={{
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(34, 197, 94, 0.1)',
                            '& .MuiSelect-select': { py: 0.5, fontWeight: 600, color: '#22C55E' }
                          }}
                        >
                          <MenuItem value="and">AND</MenuItem>
                          <MenuItem value="or">OR</MenuItem>
                        </Select>
                      </FormControl>
                      <Typography variant="caption" color="text.secondary">
                        Todas as condições devem ser verdadeiras
                      </Typography>
                    </Stack>
                    {renderConditionRow(
                      subCond,
                      (field, value) => updateSubCondition(index, subIndex, 'and', field, value),
                      index,
                      subIndex,
                      'and',
                      true,
                      () => removeSubCondition(index, subIndex, 'and')
                    )}
                  </Stack>
                </Box>
              ))}

              {/* OR Subconditions */}
              {(condition.orConditions || []).map((subCond, subIndex) => (
                <Box
                  key={subCond.id || subIndex}
                  sx={{
                    ml: 2,
                    pl: 2,
                    borderLeft: `2px solid ${theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.5)' : 'rgba(59, 130, 246, 0.3)'}`
                  }}
                >
                  <Stack spacing={1}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <FormControl size="small" sx={{ minWidth: 80 }}>
                        <Select
                          value="or"
                          onChange={(e) => {
                            if (e.target.value !== 'or') {
                              changeSubConditionType(index, subIndex, 'or', e.target.value);
                            }
                          }}
                          sx={{
                            bgcolor: theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)',
                            '& .MuiSelect-select': { py: 0.5, fontWeight: 600, color: '#3B82F6' }
                          }}
                        >
                          <MenuItem value="and">AND</MenuItem>
                          <MenuItem value="or">OR</MenuItem>
                        </Select>
                      </FormControl>
                      <Typography variant="caption" color="text.secondary">
                        Pelo menos uma condição deve ser verdadeira
                      </Typography>
                    </Stack>
                    {renderConditionRow(
                      subCond,
                      (field, value) => updateSubCondition(index, subIndex, 'or', field, value),
                      index,
                      subIndex,
                      'or',
                      true,
                      () => removeSubCondition(index, subIndex, 'or')
                    )}
                  </Stack>
                </Box>
              ))}

              {/* Add subcondition buttons */}
              <Stack direction="row" spacing={1} justifyContent="center" sx={{ mt: 1 }}>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<IconPlus size={14} />}
                  onClick={() => addSubCondition(index, 'and')}
                  sx={{
                    borderColor: 'rgba(34, 197, 94, 0.5)',
                    color: '#22C55E',
                    '&:hover': { borderColor: '#22C55E', bgcolor: 'rgba(34, 197, 94, 0.1)' }
                  }}
                >
                  AND
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<IconPlus size={14} />}
                  onClick={() => addSubCondition(index, 'or')}
                  sx={{
                    borderColor: 'rgba(59, 130, 246, 0.5)',
                    color: '#3B82F6',
                    '&:hover': { borderColor: '#3B82F6', bgcolor: 'rgba(59, 130, 246, 0.1)' }
                  }}
                >
                  OR
                </Button>
              </Stack>
            </Stack>
          </SubCard>
        ))}

        {/* Add new condition button */}
        <Button
          variant="outlined"
          startIcon={<IconPlus size={16} />}
          onClick={addCondition}
          fullWidth
          sx={{
            borderStyle: 'dashed',
            borderColor: theme.palette.divider,
            color: 'text.secondary',
            '&:hover': { borderColor: '#F97316', color: '#F97316', bgcolor: 'rgba(249, 115, 22, 0.05)' }
          }}
        >
          Adicionar Nova Condição
        </Button>
      </Stack>

      {/* Variable Picker Popover */}
      <Popover
        open={Boolean(variableAnchor)}
        anchorEl={variableAnchor}
        onClose={() => { setVariableAnchor(null); setActiveField(null); }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
      >
        <Box sx={{ p: 1, minWidth: 280, maxHeight: 400, overflow: 'auto' }}>
          <Typography
            variant="caption"
            sx={{
              px: 1,
              py: 0.5,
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
          <List dense disablePadding>
            {SYSTEM_VARIABLES.map((v) => (
              <ListItemButton
                key={v.name}
                onClick={() => handleSelectVariable(v.name)}
                sx={{ borderRadius: 1, py: 0.5 }}
              >
                <ListItemIcon sx={{ minWidth: 32 }}>
                  <IconVariable size={14} style={{ color: theme.palette.info.main }} />
                </ListItemIcon>
                <ListItemText
                  primary={v.label}
                  secondary={`{{${v.name}}}`}
                  primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: 500 }}
                  secondaryTypographyProps={{ fontSize: '0.65rem', fontFamily: 'monospace', color: theme.palette.info.main }}
                />
              </ListItemButton>
            ))}
          </List>
          
          {/* Custom Variables */}
          {customVariables.length > 0 && (
            <>
              <Divider sx={{ my: 1 }} />
              <Typography
                variant="caption"
                sx={{
                  px: 1,
                  py: 0.5,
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
              <List dense disablePadding>
                {customVariables.map((v) => (
                  <ListItemButton
                    key={v}
                    onClick={() => handleSelectVariable(v)}
                    sx={{ borderRadius: 1, py: 0.5 }}
                  >
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <IconVariable size={14} style={{ color: theme.palette.secondary.main }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={v}
                      secondary={`{{${v}}}`}
                      primaryTypographyProps={{ fontSize: '0.8rem', fontWeight: 500 }}
                      secondaryTypographyProps={{ fontSize: '0.65rem', fontFamily: 'monospace', color: theme.palette.secondary.main }}
                    />
                  </ListItemButton>
                ))}
              </List>
            </>
          )}
          
          <Divider sx={{ my: 1 }} />
          <ListItemButton
            onClick={() => {
              setVariableAnchor(null);
              setCreateVarModalOpen(true);
            }}
            sx={{ 
              borderRadius: 1, 
              py: 0.75,
              color: theme.palette.primary.main
            }}
          >
            <ListItemIcon sx={{ minWidth: 32 }}>
              <IconPlus size={16} style={{ color: theme.palette.primary.main }} />
            </ListItemIcon>
            <ListItemText
              primary="Criar variável"
              primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: 600, color: theme.palette.primary.main }}
            />
          </ListItemButton>
        </Box>
      </Popover>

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

export default IfNodeForm;
