import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  IconButton,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tooltip,
  Chip,
  Menu,

} from '@material-ui/core';
import {
  Close,
  FormatBold,
  FormatItalic,
  FormatUnderlined,
  Info,
  Code,
  Add,
  Delete
} from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import FlowBuilderMenuModalCustomErrorMessageConfig from '../FlowBuilderMenuModal/FlowBuilderMenuModalCustomErrorMessageConfig';

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '16px',
  },
  templateField: {
    fontFamily: 'monospace',
    fontSize: '14px',
  },
  variableChip: {
    margin: '2px',
    fontSize: '12px',
  },
  infoBox: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(33, 150, 243, 0.1)' : 'rgba(33, 150, 243, 0.05)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(33, 150, 243, 0.3)' : 'rgba(33, 150, 243, 0.2)'}`,
    borderRadius: '8px',
    padding: '12px',
    marginTop: '8px',
  },
}));

export default function FlowBuilderDynamicMenuModal({
  open,
  close,
  onSave,
  onUpdate,
  data,
  variables,
  setVariables
}) {
  const classes = useStyles();
  const theme = useTheme();

  const [activeModal, setActiveModal] = useState(false);
  const [message, setMessage] = useState('');
  const [sourceVariable, setSourceVariable] = useState('');
  const [displayTemplate, setDisplayTemplate] = useState('');

  const [identifierType, setIdentifierType] = useState('numbers');
  const [customErrorMessageEnabled, setCustomErrorMessageEnabled] = useState(false);
  const [customErrorMessage, setCustomErrorMessage] = useState('');
  const [showOptionsOnErrorEnabled, setShowOptionsOnErrorEnabled] = useState(false);
  
  // Configurações avançadas
  const [filterCondition, setFilterCondition] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [maxOptions, setMaxOptions] = useState('');
  const [emptyMessage, setEmptyMessage] = useState('Nenhuma opção disponível no momento.');
  
  // Configuração de templates de valor com variáveis
  const [valueTemplates, setValueTemplates] = useState([
    { template: '{{id}}', variable: '' } // Template padrão
  ]);

  // Estados para formataÃ§Ã£o de texto
  const [textFormatting, setTextFormatting] = useState({
    bold: false,
    italic: false,
    underline: false
  });
  const textAreaRef = useRef(null);

  // Estados para controle de foco dos campos
  const [focusedField, setFocusedField] = useState(null);
  const [focusedTemplateIndex, setFocusedTemplateIndex] = useState(null);

  // Anchor para menu de seleção de variável por template
  const [variableMenuAnchorEl, setVariableMenuAnchorEl] = useState(null);
  const [variableMenuIndex, setVariableMenuIndex] = useState(null);
  const [sourceVariableMenuAnchorEl, setSourceVariableMenuAnchorEl] = useState(null);

  const [labels, setLabels] = useState({
    title: 'Adicionar menu dinÃ¢mico ao fluxo',
    btn: 'Adicionar',
  });

  // Cores baseadas no tema
  const darkMode = theme.palette.type === 'dark';
  const headerBgColor = darkMode ? '#2c2c2c' : '#f5f5f5';
  const contentBgColor = darkMode ? '#1e1e1e' : '#ffffff';
  const borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
  const sectionBgColor = darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';
  const inputBgColor = darkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
  const primaryTextColor = darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)';
  const secondaryTextColor = darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)';
  const deleteButtonColor = darkMode ? '#ff5252' : '#d32f2f';
  const deleteButtonBgColor = darkMode ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)';
  const deleteButtonBorderColor = darkMode ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)';
  const primaryButtonShadow = darkMode ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)';

  // FunÃ§Ãµes para formataÃ§Ã£o de texto
  const applyFormatting = (formatType) => {
    const textarea = textAreaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = message.substring(start, end);
    
    if (selectedText) {
      let formattedText = selectedText;
      
      switch (formatType) {
        case 'bold':
          formattedText = `*${selectedText}*`;
          break;
        case 'italic':
          formattedText = `_${selectedText}_`;
          break;
        case 'underline':
          formattedText = `~${selectedText}~`;
          break;
        default:
          break;
      }
      
      const newText = message.substring(0, start) + formattedText + message.substring(end);
      setMessage(newText);
      
      // Reposicionar cursor
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + formattedText.length, start + formattedText.length);
      }, 0);
    }
  };

  const toggleFormatting = (formatType) => {
    setTextFormatting(prev => ({
      ...prev,
      [formatType]: !prev[formatType]
    }));
    
    if (formatType !== 'alignment') {
      applyFormatting(formatType);
    }
  };

  useEffect(() => {
    if (open === 'edit') {
      if (!data) {
        throw new Error('Cannot open in edit mode dynamic menu node without data');
      }

      console.log('ðŸ” [DynamicMenuModal] Loading data for edit mode:', data);

      setLabels({
        title: 'Editar menu dinÃ¢mico',
        btn: 'Salvar',
      });

      setActiveModal(true);
      setMessage(data.data?.message || '');
      setSourceVariable(data.data?.sourceVariable || '');
      setDisplayTemplate(data.data?.displayTemplate || '');

      setIdentifierType(data.data?.identifierType || 'numbers');
      setCustomErrorMessageEnabled(!!data.data?.customErrorMessage);
      setCustomErrorMessage(data.data?.customErrorMessage || '');
      setShowOptionsOnErrorEnabled(!!data.data?.showOptionsOnError);
      setFilterCondition(data.data?.filterCondition || '');
      setSortBy(data.data?.sortBy || '');
      setSortOrder(data.data?.sortOrder || 'asc');
      setMaxOptions(data.data?.maxOptions?.toString() || '');
      setEmptyMessage(data.data?.emptyMessage || 'Nenhuma opção disponível no momento.');
      
      // Inicializar templates de valor
      if (data.data?.valueTemplates && Array.isArray(data.data.valueTemplates)) {
        setValueTemplates(data.data.valueTemplates);
      } else {
        // Manter compatibilidade com formato antigo
        setValueTemplates([
          { template: data.data?.valueTemplate || '{{id}}', variable: data.data?.outputVariable || '' }
        ]);
      }
    } else if (open === 'create') {
      setLabels({
        title: 'Adicionar menu dinÃ¢mico ao fluxo',
        btn: 'Adicionar',
      });

      setActiveModal(true);
      // Reset all fields
      setMessage('');
      setSourceVariable('');
      setDisplayTemplate('');

      setIdentifierType('numbers');
      setCustomErrorMessageEnabled(false);
      setCustomErrorMessage('');
      setShowOptionsOnErrorEnabled(false);
      setFilterCondition('');
      setSortBy('');
      setSortOrder('asc');
      setMaxOptions('');
      setEmptyMessage('Nenhuma opção disponível no momento.');
      setValueTemplates([{ template: '{{id}}', variable: '' }]);
    }
  }, [open, data]);

  const handleClose = () => {
    setActiveModal(false);
    close(null);
  };

  const handleSave = () => {
    const nodeData = {
      message,
      sourceVariable,
      displayTemplate,
      valueTemplate: valueTemplates[0]?.template || '{{id}}', // Manter compatibilidade
      outputVariable: (valueTemplates[0]?.variable || '').trim() || undefined,
      identifierType,
      customErrorMessage: customErrorMessageEnabled ? customErrorMessage : undefined,
      showOptionsOnError: showOptionsOnErrorEnabled,
      filterCondition: filterCondition || undefined,
      sortBy: sortBy || undefined,
      sortOrder,
      maxOptions: maxOptions ? parseInt(maxOptions) : undefined,
      emptyMessage,
      valueTemplates: valueTemplates.length > 1 || valueTemplates[0]?.variable ? valueTemplates : undefined
    };

    if (open === 'edit') {
      const updatedData = { ...data, data: nodeData };
      onUpdate(updatedData);
    } else {
      onSave(nodeData);
    }

    handleClose();
  };

  const insertVariable = (variableName) => {
    // Se há um campo focado, usa ele; senão, usa displayTemplate como padrão
    const targetField = focusedField || 'displayTemplate';
    const templateIndex = Number.isInteger(focusedTemplateIndex) ? focusedTemplateIndex : 0;

    switch (targetField) {
      case 'message': {
        const variableText = `{{${variableName}}}`;
        setMessage(prev => prev + variableText);
        break;
      }
      case 'displayTemplate': {
        const variableText = `{{${variableName}}}`;
        setDisplayTemplate(prev => prev + variableText);
        break;
      }
      case 'valueTemplate': {
        const variableText = `{{${variableName}}}`;
        const newTemplates = [...valueTemplates];
        newTemplates[templateIndex].template = (newTemplates[templateIndex].template || '') + variableText;
        setValueTemplates(newTemplates);
        break;
      }
      case 'variable': {
        // Para o campo "Variável", inserimos somente o nome, sem chaves
        const newVariableTemplates = [...valueTemplates];
        const current = newVariableTemplates[templateIndex].variable || '';
        newVariableTemplates[templateIndex].variable = current + variableName;
        setValueTemplates(newVariableTemplates);
        break;
      }
      case 'filterCondition': {
        const variableText = `{{${variableName}}}`;
        setFilterCondition(prev => prev + variableText);
        break;
      }
      default:
        break;
    }
  };

  // Aplica um filtro (ex.: date_br) ao último placeholder {{...}} do campo focado
  const applyFilterToLastPlaceholder = (text, filter) => {
    if (!text) return text;
    // Captura o último placeholder {{...}} e insere " | filter" antes de fechar
    const replaced = text.replace(/(\{\{[^}]+)\}\}\s*$/m, `$1 | ${filter}}}`);
    return replaced;
  };

  const insertFilter = (filterName) => {
    const targetField = focusedField || 'displayTemplate';
    const templateIndex = Number.isInteger(focusedTemplateIndex) ? focusedTemplateIndex : 0;

    switch (targetField) {
      case 'message': {
        setMessage(prev => applyFilterToLastPlaceholder(prev, filterName));
        break;
      }
      case 'displayTemplate': {
        setDisplayTemplate(prev => applyFilterToLastPlaceholder(prev, filterName));
        break;
      }
      case 'valueTemplate': {
        const newTemplates = [...valueTemplates];
        newTemplates[templateIndex].template = applyFilterToLastPlaceholder(newTemplates[templateIndex].template || '', filterName);
        setValueTemplates(newTemplates);
        break;
      }
      default:
        // Para campos sem placeholder (ex.: "Variável"), não aplicamos filtros
        break;
    }
  };

  const getAvailableVariables = () => {
    return Object.keys(variables || {});
  };

  // Variáveis de origem que são arrays (para o menu dinâmico)
  const getArrayVariables = () => {
    const vars = variables || {};
    return Object.keys(vars).filter((key) => Array.isArray(vars[key]));
  };

  // Lista de propriedades disponíveis nos itens da variável de origem
  const getTemplateVariables = () => {
    try {
      const src = variables?.[sourceVariable];
      if (!src || !Array.isArray(src) || src.length === 0) return [];

      const keys = new Set();

      const collectKeys = (obj, prefix = '', depth = 2) => {
        if (!obj || typeof obj !== 'object') return;
        Object.keys(obj).forEach((k) => {
          const path = prefix ? `${prefix}.${k}` : k;
          keys.add(path);
          const val = obj[k];
          if (depth > 0 && val && typeof val === 'object' && !Array.isArray(val)) {
            collectKeys(val, path, depth - 1);
          }
        });
      };

      // Analisa os primeiros itens para captar chaves comuns
      src.slice(0, 3).forEach((item) => collectKeys(item));

      return Array.from(keys).sort();
    } catch (e) {
      return [];
    }
  };

  return (
    <div>
      <Dialog
        open={activeModal}
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        PaperProps={{
          style: {
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
            backgroundColor: contentBgColor,
          },
        }}
      >
        <DialogTitle
          style={{
            backgroundColor: headerBgColor,
            borderBottom: `1px solid ${borderColor}`,
            padding: '16px 24px',
            margin: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" style={{ fontWeight: 600, color: primaryTextColor }}>
              {labels.title}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: secondaryTextColor,
                padding: '8px'
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent style={{ padding: '24px', backgroundColor: contentBgColor }}>
          <Box>
            {/* Mensagem do Menu */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Mensagem do Menu
              </Typography>
              
              {/* Barra de FormataÃ§Ã£o */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                borderRadius: '8px 8px 0 0',
                padding: '8px 12px',
                borderBottom: `1px solid ${borderColor}`,
                gap: '4px'
              }}>
                <Tooltip title="Negrito">
                  <IconButton
                    size="small"
                    onClick={() => toggleFormatting('bold')}
                    style={{
                      color: textFormatting.bold ? theme.palette.primary.main : primaryTextColor,
                      backgroundColor: textFormatting.bold ? 'rgba(63, 81, 181, 0.1)' : 'transparent',
                    }}
                  >
                    <FormatBold fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Itálico">
                  <IconButton
                    size="small"
                    onClick={() => toggleFormatting('italic')}
                    style={{
                      color: textFormatting.italic ? theme.palette.primary.main : primaryTextColor,
                      backgroundColor: textFormatting.italic ? 'rgba(63, 81, 181, 0.1)' : 'transparent',
                    }}
                  >
                    <FormatItalic fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Sublinhado">
                  <IconButton
                    size="small"
                    onClick={() => toggleFormatting('underline')}
                    style={{
                      color: textFormatting.underline ? theme.palette.primary.main : primaryTextColor,
                      backgroundColor: textFormatting.underline ? 'rgba(63, 81, 181, 0.1)' : 'transparent',
                    }}
                  >
                    <FormatUnderlined fontSize="small" />
                  </IconButton>
                </Tooltip>
              </div>
              
              <TextField
                inputRef={textAreaRef}
                placeholder="Digite a mensagem que será exibida antes do menu dinâmico..."
                rows={4}
                multiline
                variant="outlined"
                value={message}
                onChange={e => setMessage(e.target.value)}
                onFocus={() => {
                  setFocusedField('message');
                  setFocusedTemplateIndex(null);
                }}
                onBlur={() => setFocusedField(null)}
                style={{ 
                  width: '100%',
                  backgroundColor: inputBgColor,
                }}
                InputProps={{
                  style: {
                    borderRadius: '0 0 8px 8px',
                    fontWeight: textFormatting.bold ? 'bold' : 'normal',
                    fontStyle: textFormatting.italic ? 'italic' : 'normal',
                    textDecoration: textFormatting.underline ? 'underline' : 'none'
                  }
                }}
              />

              {/* Variáveis Disponíveis */}
              {getAvailableVariables().length > 0 && (
                <Box style={{ marginTop: '12px' }}>
                  <Typography variant="body2" style={{ marginBottom: '8px', color: primaryTextColor }}>
                    Variáveis disponíveis:
                  </Typography>
                  <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {getAvailableVariables().map(variable => (
                      <Chip
                        key={variable}
                        label={`{{${variable}}}`}
                        size="small"
                        onClick={() => insertVariable(variable, 'message')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(63, 81, 181, 0.2)' : 'rgba(63, 81, 181, 0.1)',
                          color: theme.palette.primary.main,
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </div>

            {/* Configuração da Fonte de Dados */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Fonte de Dados
              </Typography>

              <TextField
                label="Variável de Origem"
                placeholder="Ex: servicos_disponiveis, profissionais_ativos"
                variant="outlined"
                value={sourceVariable}
                onChange={e => setSourceVariable(e.target.value)}
                onClick={(e) => setSourceVariableMenuAnchorEl(e.currentTarget)}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                  backgroundColor: inputBgColor,
                }}
                InputProps={{
                  style: { borderRadius: '8px' }
                }}
                helperText="Nome da variável que contém o array de dados para o menu"
              />
              

              <div className={classes.infoBox}>
                <Box display="flex" alignItems="center" style={{ marginBottom: '8px' }}>
                  <Info fontSize="small" style={{ marginRight: '8px', color: theme.palette.primary.main }} />
                  <Typography variant="body2" style={{ fontWeight: 500, color: primaryTextColor }}>
                    Como funciona
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: secondaryTextColor, lineHeight: 1.5 }}>
                  A variável de origem deve conter um array de objetos. Cada objeto será usado para gerar uma opção do menu usando os templates abaixo.
                </Typography>
              </div>
              <Menu
                id="source-variable-select-menu"
                anchorEl={sourceVariableMenuAnchorEl}
                open={Boolean(sourceVariableMenuAnchorEl)}
                onClose={() => setSourceVariableMenuAnchorEl(null)}
                PaperProps={{ style: { maxHeight: 300, width: '250px', backgroundColor: theme.palette.background.paper } }}
                MenuListProps={{ 'aria-labelledby': 'source-variable-select-menu-button' }}
              >
                {getArrayVariables().length > 0 ? (
                  getArrayVariables().map(variable => (
                    <MenuItem 
                      key={`source-variable-menu-${variable}`} 
                      onClick={() => { setSourceVariable(variable); setSourceVariableMenuAnchorEl(null); }}
                      style={{ fontSize: '14px', color: theme.palette.text.primary }}
                    >
                      {variable}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled style={{ fontSize: '14px' }}>
                    Nenhuma variável disponível
                  </MenuItem>
                )}
              </Menu>
            </div>

            {/* Templates de Exibição */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Templates de Exibição
              </Typography>

              <TextField
                label="Template de Exibição"
                placeholder="Ex: {{nome}} - R$ {{preco}}"
                variant="outlined"
                value={displayTemplate}
                onChange={e => setDisplayTemplate(e.target.value)}
                onFocus={() => {
                  setFocusedField('displayTemplate');
                  setFocusedTemplateIndex(null);
                }}
                
                onBlur={() => setFocusedField(null)}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                  backgroundColor: inputBgColor,
                }}
                InputProps={{
                  style: { borderRadius: '8px' },
                  className: classes.templateField
                }}
                helperText="Como cada opção será exibida para o usuário"
              />

              {/* Templates de Valor com Variáveis */}
              <Typography variant="body2" style={{ marginBottom: '8px', color: primaryTextColor, fontWeight: 500 }}>
                Templates de Valor
              </Typography>
              
              {valueTemplates.map((item, index) => (
                <Box key={index} style={{ 
                  display: 'flex', 
                  gap: '8px', 
                  marginBottom: '8px',
                  alignItems: 'flex-start'
                }}>
                  <TextField
                    label={`Template ${index + 1}`}
                    placeholder="Ex: {{id}} ou {{codigo}}"
                    variant="outlined"
                    value={item.template}
                    onChange={e => {
                      const newTemplates = [...valueTemplates];
                      newTemplates[index].template = e.target.value;
                      setValueTemplates(newTemplates);
                    }}
                    onFocus={() => {
                      setFocusedField('valueTemplate');
                      setFocusedTemplateIndex(index);
                    }}
                    
                    onBlur={() => setFocusedField(null)}
                    style={{ 
                      flex: 2,
                      backgroundColor: inputBgColor,
                    }}
                    InputProps={{
                      style: { borderRadius: '8px' },
                      className: classes.templateField
                    }}
                    helperText={index === 0 ? "Valor que será salvo quando o usuário escolher a opção" : ""}
                  />
                  
                  <TextField
                    label="Variável"
                    placeholder="Ex: selectedItem"
                    variant="outlined"
                    value={item.variable}
                    onChange={e => {
                      const newTemplates = [...valueTemplates];
                      newTemplates[index].variable = e.target.value;
                      setValueTemplates(newTemplates);
                    }}
                    onFocus={() => {
                      setFocusedField('variable');
                      setFocusedTemplateIndex(index);
                    }}
                    onClick={(e) => {
                      setVariableMenuAnchorEl(e.currentTarget);
                      setVariableMenuIndex(index);
                      setFocusedField('variable');
                      setFocusedTemplateIndex(index);
                    }}
                    onBlur={() => setFocusedField(null)}
                    style={{ 
                      flex: 1,
                      backgroundColor: inputBgColor,
                    }}
                    InputProps={{
                      style: { borderRadius: '8px' }
                    }}
                    helperText={index === 0 ? "Escolha da lista ou digite um nome" : ""}
                  />

                  
                  
                  {valueTemplates.length > 1 && (
                    <IconButton
                      onClick={() => {
                        const newTemplates = valueTemplates.filter((_, i) => i !== index);
                        setValueTemplates(newTemplates);
                      }}
                      style={{ 
                        marginTop: '8px',
                        color: '#f44336'
                      }}
                    >
                      <Delete />
                    </IconButton>
                  )}
                </Box>
              ))}
              
              <Button
                startIcon={<Add />}
                onClick={() => {
                  setValueTemplates([...valueTemplates, { template: '', variable: '' }]);
                }}
                style={{
                  marginBottom: '12px',
                  color: '#4caf50',
                  textTransform: 'none'
                }}
              >
                Adicionar Template de Valor
              </Button>

              {/* Inserção rápida de variáveis no template */}
              {getTemplateVariables().length > 0 && (
                <Box style={{ marginTop: '4px', marginBottom: '12px' }}>
                  <Typography variant="body2" style={{ marginBottom: '8px', color: primaryTextColor }}>
                    Inserir variável no template
                  </Typography>
                  <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {getTemplateVariables().map((v) => (
                      <Chip
                        key={`template-var-${v}`}
                        label={`{{${v}}}`}
                        size="small"
                        onClick={() => insertVariable(v)}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(63, 81, 181, 0.2)' : 'rgba(63, 81, 181, 0.1)',
                          color: theme.palette.primary.main,
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                  </Box>
                  <Typography variant="caption" style={{ color: secondaryTextColor }}>
                    Clique para inserir no campo que estiver focado (clique no campo primeiro)
                  </Typography>

                  {/* Filtros de Template */}
                  <Box style={{ marginTop: '12px' }}>
                    <Typography variant="body2" style={{ marginBottom: '8px', color: primaryTextColor }}>
                      Filtros de Template
                    </Typography>
                    <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                      <Chip
                        label="Data BR (DD-MM-YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                          color: '#2e7d32',
                          cursor: 'pointer'
                        }}
                      />
                      <Chip
                        label="Data BR (DD/MM/YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_slash')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                          color: '#2e7d32',
                          cursor: 'pointer'
                        }}
                      />
                      <Chip
                        label="Data BR + Dia (DD-MM-YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_weekday')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                          color: '#2e7d32',
                          cursor: 'pointer'
                        }}
                      />
                      <Chip
                        label="Data BR + Dia (DD/MM/YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_weekday_slash')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode ? 'rgba(76, 175, 80, 0.2)' : 'rgba(76, 175, 80, 0.1)',
                          color: '#2e7d32',
                          cursor: 'pointer'
                        }}
                      />
                    </Box>
                    <Typography variant="caption" style={{ color: secondaryTextColor }}>
                      {'Aplique no último {{...}} do campo focado. Ex.: {{data | date_br}}'}
                    </Typography>
                  </Box>
                </Box>
              )}



              {/* Menu para seleção de variável */}
              <Menu
                id="variable-select-menu"
                anchorEl={variableMenuAnchorEl}
                open={Boolean(variableMenuAnchorEl)}
                onClose={() => { setVariableMenuAnchorEl(null); setVariableMenuIndex(null); }}
                PaperProps={{ style: { maxHeight: 300, width: '250px', backgroundColor: theme.palette.background.paper } }}
                MenuListProps={{ 'aria-labelledby': 'variable-select-menu-button' }}
              >
                {getAvailableVariables().length > 0 ? (
                  getAvailableVariables().map(variable => (
                    <MenuItem 
                      key={`variable-menu-${variable}`} 
                      onClick={() => {
                        const newTemplates = [...valueTemplates];
                        if (Number.isInteger(variableMenuIndex)) {
                          newTemplates[variableMenuIndex].variable = variable;
                          setValueTemplates(newTemplates);
                        }
                        setVariableMenuAnchorEl(null);
                        setVariableMenuIndex(null);
                      }} 
                      style={{ fontSize: '14px', color: theme.palette.text.primary }}
                    >
                      {variable}
                    </MenuItem>
                  ))
                ) : (
                  <MenuItem disabled style={{ fontSize: '14px' }}>
                    Nenhuma variável disponível
                  </MenuItem>
                )}
              </Menu>

              
              <div className={classes.infoBox}>
                <Box display="flex" alignItems="center" style={{ marginBottom: '8px' }}>
                  <Code fontSize="small" style={{ marginRight: '8px', color: theme.palette.primary.main }} />
                  <Typography variant="body2" style={{ fontWeight: 500, color: primaryTextColor }}>
                    Exemplo de uso
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: secondaryTextColor, lineHeight: 1.5 }}>
                  Se sua variável contém: <code>[{`{nome: "Corte", preco: 30, id: 1}`}]</code><br/>
                  Template de exibição: <code>{`{{nome}} - R$ {{preco}}`}</code><br/>
                  Template de valor: <code>{`{{id}}`}</code><br/>
                  Resultado: "Corte - R$ 30" com valor "1"
                </Typography>
              </div>
            </div>

            {/* Tipo de Identificador */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Tipo de Identificador
              </Typography>
              <FormControl 
                variant="outlined" 
                style={{ 
                  width: '100%',
                  backgroundColor: inputBgColor,
                  borderRadius: '8px',
                }}
              >
                <InputLabel>Tipo de Identificador</InputLabel>
                <Select
                  value={identifierType}
                  onChange={(e) => setIdentifierType(e.target.value)}
                  label="Tipo de Identificador"
                  style={{ borderRadius: '8px' }}
                >
                  <MenuItem value="numbers">Números (1, 2, 3...)</MenuItem>
                  <MenuItem value="letters">Letras (A, B, C...)</MenuItem>
                  <MenuItem value="emojis">Emojis (1️⃣, 2️⃣, 3️⃣...)</MenuItem>
                </Select>
              </FormControl>
            </div>

            {/* Configurações Avançadas */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Configurações Avançadas (Opcional)
              </Typography>

              <TextField
                label="Condição de Filtro"
                placeholder="Ex: {{ativo}} == true"
                variant="outlined"
                value={filterCondition}
                onChange={e => setFilterCondition(e.target.value)}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                  backgroundColor: inputBgColor,
                }}
                InputProps={{
                  style: { borderRadius: '8px' },
                  className: classes.templateField
                }}
                helperText="Condição para filtrar quais itens serão exibidos"
              />

              <Box display="flex" gap="12px" style={{ marginBottom: '12px' }}>
                <TextField
                  label="Ordenar por Campo"
                  placeholder="Ex: nome, preco"
                  variant="outlined"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  style={{ 
                    flex: 1,
                    backgroundColor: inputBgColor,
                  }}
                  InputProps={{
                    style: { borderRadius: '8px' }
                  }}
                />
                <FormControl 
                  variant="outlined" 
                  style={{ 
                    minWidth: 120,
                    backgroundColor: inputBgColor,
                  }}
                >
                  <InputLabel>Ordem</InputLabel>
                  <Select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    label="Ordem"
                    style={{ borderRadius: '8px' }}
                  >
                    <MenuItem value="asc">Crescente</MenuItem>
                    <MenuItem value="desc">Decrescente</MenuItem>
                  </Select>
                </FormControl>
              </Box>

              <Box display="flex" gap="12px" style={{ marginBottom: '12px' }}>
                <TextField
                  label="Máximo de Opções"
                  placeholder="Ex: 10"
                  type="number"
                  variant="outlined"
                  value={maxOptions}
                  onChange={e => setMaxOptions(e.target.value)}
                  style={{ 
                    flex: 1,
                    backgroundColor: inputBgColor,
                  }}
                  InputProps={{
                    style: { borderRadius: '8px' }
                  }}
                  helperText="Limite de opções a serem exibidas"
                />
                <TextField
                  label="Mensagem quando Vazio"
                  placeholder="Nenhuma opção disponível"
                  variant="outlined"
                  value={emptyMessage}
                  onChange={e => setEmptyMessage(e.target.value)}
                  style={{ 
                    flex: 2,
                    backgroundColor: inputBgColor,
                  }}
                  InputProps={{
                    style: { borderRadius: '8px' }
                  }}
                />
              </Box>
            </div>



            {/* Configurações de Erro */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Typography 
                variant="subtitle1" 
                style={{ 
                  marginBottom: '12px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Configurações de Erro
              </Typography>
              <FlowBuilderMenuModalCustomErrorMessageConfig
                customErrorMessageEnabled={customErrorMessageEnabled}
                setCustomErrorMessageEnabled={setCustomErrorMessageEnabled}
                showOptionsOnErrorEnabled={showOptionsOnErrorEnabled}
                setShowOptionsOnErrorEnabled={setShowOptionsOnErrorEnabled}
                customErrorMessage={customErrorMessage}
                setCustomErrorMessage={setCustomErrorMessage}
                variables={variables}
                setVariables={setVariables}
              />
            </div>
          </Box>
        </DialogContent>
        
        <DialogActions
          style={{
            padding: '16px 24px',
            borderTop: `1px solid ${borderColor}`,
            backgroundColor: headerBgColor,
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <Button
            onClick={handleClose}
            variant="outlined"
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 16px',
              color: deleteButtonColor,
              borderColor: deleteButtonBorderColor,
              backgroundColor: deleteButtonBgColor,
            }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            onClick={handleSave}
            disabled={!message || !sourceVariable || !displayTemplate || !valueTemplates.some(vt => vt.template.trim())}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: primaryButtonShadow,
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
            }}
          >
            {labels.btn}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}