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
  FiX,
  FiCheck,
  FiMessageSquare,
  FiType,
  FiItalic,
  FiUnderline,
  FiInfo,
  FiCode,
  FiPlus,
  FiTrash2,
  FiHash,
  FiSettings,
  FiList,
  FiDatabase
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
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
  templateField: {
    fontFamily: 'monospace',
    fontSize: '14px',
  },
  variableChip: {
    margin: '2px',
    fontSize: '12px',
    transition: 'all 0.2s ease',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
    },
  },
  infoBox: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    borderRadius: '12px',
    padding: '16px',
    marginTop: '12px',
    backdropFilter: 'blur(10px)',
  },
  formatToolbar: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.06)' 
      : 'rgba(241, 245, 249, 0.8)',
    borderRadius: '12px 12px 0 0',
    padding: '8px',
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    display: 'flex',
    gap: '4px',
    flexWrap: 'wrap',
    backdropFilter: 'blur(10px)',
  },
  formatButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.1)' 
        : 'rgba(0, 0, 0, 0.06)',
      transform: 'translateY(-1px)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
  },
  formatButtonActive: {
    backgroundColor: theme.palette.primary.main,
    color: '#fff',
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
    },
  },
  modernInput: {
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
  addButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
    color: '#fff',
    border: 'none',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: `0 6px 20px ${theme.palette.primary.main}40`,
    },
    '& svg': {
      marginRight: '8px',
    },
  },
  deleteButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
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

  // Obter cor da categoria do node (menu dinâmico está na categoria Balões - verde)
  const nodeCategoryColor = getNodeColorByCategory('dynamicMenu');
  const darkMode = theme.palette.type === 'dark';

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
        maxWidth="sm"
        fullWidth
        PaperProps={{
          style: {
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: darkMode 
              ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
              : '0 20px 60px rgba(0, 0, 0, 0.15)',
            background: darkMode 
              ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
              : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
            border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
          },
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
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }} />
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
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
              <FiMessageSquare style={{ fontSize: '24px', color: nodeCategoryColor }} />
              {labels.title}
            </Typography>
            <IconButton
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
          </div>
        </DialogTitle>

        <DialogContent 
          style={{ 
            padding: '28px', 
            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(20px)',
            maxHeight: '70vh',
            overflowY: 'auto',
          }}
        >
          <Box>
            {/* Mensagem do Menu */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiMessageSquare style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Mensagem do Menu
              </Typography>
              
              {/* Barra de Formatação */}
              <div className={classes.formatToolbar}>
                <Tooltip title="Negrito (*texto*)" arrow>
                  <IconButton
                    className={`${classes.formatButton} ${textFormatting.bold ? classes.formatButtonActive : ''}`}
                    onClick={() => toggleFormatting('bold')}
                  >
                    <FiType />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Itálico (_texto_)" arrow>
                  <IconButton
                    className={`${classes.formatButton} ${textFormatting.italic ? classes.formatButtonActive : ''}`}
                    onClick={() => toggleFormatting('italic')}
                  >
                    <FiItalic />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Sublinhado (~texto~)" arrow>
                  <IconButton
                    className={`${classes.formatButton} ${textFormatting.underline ? classes.formatButtonActive : ''}`}
                    onClick={() => toggleFormatting('underline')}
                  >
                    <FiUnderline />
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
                className={classes.modernInput}
                style={{ width: '100%' }}
                InputProps={{
                  style: {
                    borderRadius: '0 0 12px 12px',
                    fontWeight: textFormatting.bold ? 'bold' : 'normal',
                    fontStyle: textFormatting.italic ? 'italic' : 'normal',
                    textDecoration: textFormatting.underline ? 'underline' : 'none',
                    fontSize: '14px',
                  }
                }}
              />

              {/* Variáveis Disponíveis */}
              {getAvailableVariables().length > 0 && (
                <Box style={{ marginTop: '12px' }}>
                  <Typography variant="body2" style={{ 
                    marginBottom: '8px', 
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}>
                    Variáveis disponíveis:
                  </Typography>
                  <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {getAvailableVariables().map(variable => (
                      <Chip
                        key={variable}
                        label={`{{${variable}}}`}
                        size="small"
                        onClick={() => insertVariable(variable, 'message')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(33, 150, 243, 0.2)' 
                            : 'rgba(33, 150, 243, 0.1)',
                          color: darkMode ? '#90caf9' : '#1976d2',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(33, 150, 243, 0.3)' : 'rgba(33, 150, 243, 0.2)'}`,
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </div>

            {/* Configuração da Fonte de Dados */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiDatabase style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Fonte de Dados
              </Typography>

              <TextField
                label="Variável de Origem"
                placeholder="Ex: servicos_disponiveis, profissionais_ativos"
                variant="outlined"
                value={sourceVariable}
                onChange={e => setSourceVariable(e.target.value)}
                onClick={(e) => setSourceVariableMenuAnchorEl(e.currentTarget)}
                className={classes.modernInput}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                }}
                helperText="Nome da variável que contém o array de dados para o menu"
                FormHelperTextProps={{
                  style: {
                    fontSize: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                  }
                }}
              />
              
              <div className={classes.infoBox}>
                <Box display="flex" alignItems="center" style={{ marginBottom: '8px' }}>
                  <FiInfo style={{ fontSize: '16px', marginRight: '8px', color: nodeCategoryColor }} />
                  <Typography variant="body2" style={{ 
                    fontWeight: 600, 
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                    fontSize: '13px',
                  }}>
                    Como funciona
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', 
                  lineHeight: 1.5,
                  fontSize: '13px',
                }}>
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
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiCode style={{ fontSize: '18px', color: nodeCategoryColor }} />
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
                className={classes.modernInput}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                }}
                InputProps={{
                  className: classes.templateField
                }}
                helperText="Como cada opção será exibida para o usuário"
                FormHelperTextProps={{
                  style: {
                    fontSize: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                  }
                }}
              />

              {/* Templates de Valor com Variáveis */}
              <Typography className={classes.sectionTitle} style={{ marginBottom: '12px', marginTop: '20px' }}>
                <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Templates de Valor
              </Typography>
              
              {valueTemplates.map((item, index) => (
                <Box key={index} style={{ 
                  display: 'flex', 
                  gap: '12px', 
                  marginBottom: '12px',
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
                    className={classes.modernInput}
                    style={{ 
                      flex: 2,
                    }}
                    InputProps={{
                      className: classes.templateField
                    }}
                    helperText={index === 0 ? "Valor que será salvo quando o usuário escolher a opção" : ""}
                    FormHelperTextProps={{
                      style: {
                        fontSize: '12px',
                        color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                      }
                    }}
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
                    className={classes.modernInput}
                    style={{ 
                      flex: 1,
                    }}
                    helperText={index === 0 ? "Escolha da lista ou digite um nome" : ""}
                    FormHelperTextProps={{
                      style: {
                        fontSize: '12px',
                        color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                      }
                    }}
                  />
                  
                  {valueTemplates.length > 1 && (
                    <IconButton
                      onClick={() => {
                        const newTemplates = valueTemplates.filter((_, i) => i !== index);
                        setValueTemplates(newTemplates);
                      }}
                      className={classes.deleteButton}
                      style={{ marginTop: '8px' }}
                    >
                      <FiTrash2 />
                    </IconButton>
                  )}
                </Box>
              ))}
              
              <Button
                startIcon={<FiPlus style={{ fontSize: '16px' }} />}
                onClick={() => {
                  setValueTemplates([...valueTemplates, { template: '', variable: '' }]);
                }}
                className={classes.addButton}
                style={{
                  marginBottom: '12px',
                }}
              >
                Adicionar Template de Valor
              </Button>

              {/* Inserção rápida de variáveis no template */}
              {getTemplateVariables().length > 0 && (
                <Box style={{ marginTop: '12px', marginBottom: '12px' }}>
                  <Typography variant="body2" style={{ 
                    marginBottom: '8px', 
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                    fontSize: '13px',
                    fontWeight: 500,
                  }}>
                    Inserir variável no template
                  </Typography>
                  <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {getTemplateVariables().map((v) => (
                      <Chip
                        key={`template-var-${v}`}
                        label={`{{${v}}}`}
                        size="small"
                        onClick={() => insertVariable(v)}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(33, 150, 243, 0.2)' 
                            : 'rgba(33, 150, 243, 0.1)',
                          color: darkMode ? '#90caf9' : '#1976d2',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(33, 150, 243, 0.3)' : 'rgba(33, 150, 243, 0.2)'}`,
                        }}
                      />
                    ))}
                  </Box>
                  <Typography variant="caption" style={{ 
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                    fontSize: '12px',
                    marginTop: '8px',
                    display: 'block',
                  }}>
                    Clique para inserir no campo que estiver focado (clique no campo primeiro)
                  </Typography>

                  {/* Filtros de Template */}
                  <Box style={{ marginTop: '16px' }}>
                    <Typography variant="body2" style={{ 
                      marginBottom: '8px', 
                      color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                      fontSize: '13px',
                      fontWeight: 500,
                    }}>
                      Filtros de Template
                    </Typography>
                    <Box style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <Chip
                        label="Data BR (DD-MM-YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(76, 175, 80, 0.2)' 
                            : 'rgba(76, 175, 80, 0.1)',
                          color: darkMode ? '#81c784' : '#2e7d32',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`,
                        }}
                      />
                      <Chip
                        label="Data BR (DD/MM/YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_slash')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(76, 175, 80, 0.2)' 
                            : 'rgba(76, 175, 80, 0.1)',
                          color: darkMode ? '#81c784' : '#2e7d32',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`,
                        }}
                      />
                      <Chip
                        label="Data BR + Dia (DD-MM-YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_weekday')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(76, 175, 80, 0.2)' 
                            : 'rgba(76, 175, 80, 0.1)',
                          color: darkMode ? '#81c784' : '#2e7d32',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`,
                        }}
                      />
                      <Chip
                        label="Data BR + Dia (DD/MM/YYYY)"
                        size="small"
                        onClick={() => insertFilter('date_br_weekday_slash')}
                        className={classes.variableChip}
                        style={{
                          backgroundColor: darkMode 
                            ? 'rgba(76, 175, 80, 0.2)' 
                            : 'rgba(76, 175, 80, 0.1)',
                          color: darkMode ? '#81c784' : '#2e7d32',
                          cursor: 'pointer',
                          border: `1px solid ${darkMode ? 'rgba(76, 175, 80, 0.3)' : 'rgba(76, 175, 80, 0.2)'}`,
                        }}
                      />
                    </Box>
                    <Typography variant="caption" style={{ 
                      color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                      fontSize: '12px',
                      marginTop: '8px',
                      display: 'block',
                    }}>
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
                  <FiCode style={{ fontSize: '16px', marginRight: '8px', color: nodeCategoryColor }} />
                  <Typography variant="body2" style={{ 
                    fontWeight: 600, 
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                    fontSize: '13px',
                  }}>
                    Exemplo de uso
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', 
                  lineHeight: 1.5,
                  fontSize: '13px',
                }}>
                  Se sua variável contém: <code style={{ 
                    backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                  }}>[{`{nome: "Corte", preco: 30, id: 1}`}]</code><br/>
                  Template de exibição: <code style={{ 
                    backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                  }}>{`{{nome}} - R$ {{preco}}`}</code><br/>
                  Template de valor: <code style={{ 
                    backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontFamily: 'monospace',
                  }}>{`{{id}}`}</code><br/>
                  Resultado: "Corte - R$ 30" com valor "1"
                </Typography>
              </div>
            </div>

            {/* Tipo de Identificador */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Tipo de Identificador
              </Typography>
              <FormControl 
                variant="outlined" 
                fullWidth
                className={classes.modernSelect}
              >
                <InputLabel 
                  style={{
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                  }}
                >
                  Tipo de Identificador
                </InputLabel>
                <Select
                  value={identifierType}
                  onChange={(e) => setIdentifierType(e.target.value)}
                  label="Tipo de Identificador"
                  style={{
                    borderRadius: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                  }}
                >
                  <MenuItem value="numbers">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>1</span>
                      <span>Números (1, 2, 3...)</span>
                    </Box>
                  </MenuItem>
                  <MenuItem value="letters">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>A</span>
                      <span>Letras (A, B, C...)</span>
                    </Box>
                  </MenuItem>
                  <MenuItem value="emojis">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>1️⃣</span>
                      <span>Emojis (1️⃣, 2️⃣, 3️⃣...)</span>
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </div>

            {/* Configurações Avançadas */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiSettings style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Configurações Avançadas (Opcional)
              </Typography>

              <TextField
                label="Condição de Filtro"
                placeholder="Ex: {{ativo}} == true"
                variant="outlined"
                value={filterCondition}
                onChange={e => setFilterCondition(e.target.value)}
                className={classes.modernInput}
                style={{ 
                  width: '100%',
                  marginBottom: '12px',
                }}
                InputProps={{
                  className: classes.templateField
                }}
                helperText="Condição para filtrar quais itens serão exibidos"
                FormHelperTextProps={{
                  style: {
                    fontSize: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                  }
                }}
              />

              <Box display="flex" gap="12px" style={{ marginBottom: '12px' }}>
                <TextField
                  label="Ordenar por Campo"
                  placeholder="Ex: nome, preco"
                  variant="outlined"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className={classes.modernInput}
                  style={{ 
                    flex: 1,
                  }}
                />
                <FormControl 
                  variant="outlined" 
                  className={classes.modernSelect}
                  style={{ 
                    minWidth: 120,
                  }}
                >
                  <InputLabel 
                    style={{
                      color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                    }}
                  >
                    Ordem
                  </InputLabel>
                  <Select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    label="Ordem"
                    style={{
                      borderRadius: '12px',
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                    }}
                  >
                    <MenuItem value="asc" style={{ fontSize: '14px' }}>Crescente</MenuItem>
                    <MenuItem value="desc" style={{ fontSize: '14px' }}>Decrescente</MenuItem>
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
                  className={classes.modernInput}
                  style={{ 
                    flex: 1,
                  }}
                  helperText="Limite de opções a serem exibidas"
                  FormHelperTextProps={{
                    style: {
                      fontSize: '12px',
                      color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                    }
                  }}
                />
                <TextField
                  label="Mensagem quando Vazio"
                  placeholder="Nenhuma opção disponível"
                  variant="outlined"
                  value={emptyMessage}
                  onChange={e => setEmptyMessage(e.target.value)}
                  className={classes.modernInput}
                  style={{ 
                    flex: 2,
                  }}
                />
              </Box>
            </div>



            {/* Configurações de Erro */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiSettings style={{ fontSize: '18px', color: nodeCategoryColor }} />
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
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            onClick={handleSave}
            disabled={!message || !sourceVariable || !displayTemplate || !valueTemplates.some(vt => vt.template.trim())}
            className={classes.modernButton}
            style={{
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              color: '#fff',
              boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            }}
            onMouseEnter={(e) => {
              if (!e.currentTarget.disabled) {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
            }}
            startIcon={<FiCheck />}
          >
            {labels.btn}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}