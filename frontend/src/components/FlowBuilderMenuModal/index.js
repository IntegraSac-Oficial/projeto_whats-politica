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
  Chip
} from '@material-ui/core';
import {
  FiX,
  FiPlus,
  FiTrash2,
  FiType,
  FiItalic,
  FiUnderline,
  FiMessageSquare,
  FiHash,
  FiList,
  FiSettings,
  FiCheck
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import FlowBuilderMenuModalCustomErrorMessageConfig from './FlowBuilderMenuModalCustomErrorMessageConfig';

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
      borderRadius: '0 0 12px 12px',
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
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '18px',
      height: '18px',
    },
  },
  optionCard: {
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : '#ffffff',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
    marginBottom: '12px',
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(0, 0, 0, 0.12)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 2px 8px rgba(0, 0, 0, 0.2)' 
        : '0 2px 8px rgba(0, 0, 0, 0.04)',
    },
  },
  optionLabel: {
    fontSize: '12px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
    marginBottom: '10px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  emptyState: {
    textAlign: 'center',
    padding: '40px 20px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#94a3b8',
    fontSize: '14px',
    fontStyle: 'italic',
  },
  previewBox: {
    marginTop: '12px',
    padding: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(241, 245, 249, 0.6)',
    borderRadius: '8px',
    fontSize: '12px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
}));

export default function FlowBuilderMenuModal({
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
  const [textDig, setTextDig] = useState('');
  const [arrayOption, setArrayOption] = useState([]);
  const [customErrorMessageEnabled, setCustomErrorMessageEnabled] = useState(false);
  const [customErrorMessage, setCustomErrorMessage] = useState('');
  const [showOptionsOnErrorEnabled, setShowOptionsOnErrorEnabled] = useState(false);
  const [identifierType, setIdentifierType] = useState('numbers');

  // Estados para formatação de texto
  const [textFormatting, setTextFormatting] = useState({
    bold: false,
    italic: false,
    underline: false
  });
  const textAreaRef = useRef(null);

  const [labels, setLabels] = useState({
    title: 'Adicionar menu ao fluxo',
    btn: 'Adicionar',
  });

  // Cores baseadas no tema
  const darkMode = theme.palette.type === 'dark';
  
  // Obter cor da categoria do node (menu está na categoria Balões)
  const nodeCategoryColor = getNodeColorByCategory('menu');

  const getErrorMessage = () => {
    if (customErrorMessageEnabled) {
      return customErrorMessage;
    }
    return undefined;
  };

  // Função para gerar identificador baseado no tipo
  const generateIdentifier = (index, type) => {
    switch (type) {
      case 'emojis':
        const number = index + 1;
        if (number <= 10) {
          const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
          return emojis[index];
        } else {
          // Para números acima de 10, usar dois emojis separados
          const numberStr = number.toString();
          const emojiMap = {
            '0': '0️⃣', '1': '1️⃣', '2': '2️⃣', '3': '3️⃣', '4': '4️⃣',
            '5': '5️⃣', '6': '6️⃣', '7': '7️⃣', '8': '8️⃣', '9': '9️⃣'
          };
          return numberStr.split('').map(digit => emojiMap[digit]).join('');
        }
      case 'numbers':
      default:
        return (index + 1).toString();
    }
  };

  // Função para atualizar identificadores quando o tipo muda
  const updateIdentifiersForType = (newType) => {
    setArrayOption(old => old.map((option, index) => ({
      ...option,
      identifier: generateIdentifier(index, newType)
    })));
  };

  // Funções para formatação de texto
  const applyFormatting = (formatType) => {
    const textarea = textAreaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textDig.substring(start, end);
    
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
      
      const newText = textDig.substring(0, start) + formattedText + textDig.substring(end);
      setTextDig(newText);
      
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
        throw new Error('Cannot open in edit mode menu node without data');
      }

      console.log('🔍 [MenuModal] Loading data for edit mode:', data);
      console.log('🔍 [MenuModal] data.data:', data.data);
      console.log('🔍 [MenuModal] data.data.message:', data.data?.message);
      console.log('🔍 [MenuModal] data.data.arrayOption:', data.data?.arrayOption);
      console.log('🔍 [MenuModal] data.data.customErrorMessage:', data.data?.customErrorMessage);
      console.log('🔍 [MenuModal] data.data.showOptionsOnError:', data.data?.showOptionsOnError);

      setLabels({
        title: 'Editar menu',
        btn: 'Salvar',
      });

      setTextDig(data.data.message || data.message || '');
      setArrayOption(data.data.arrayOption || data.arrayOption || []);
      setCustomErrorMessageEnabled(
        typeof data.data?.customErrorMessage === 'string' || typeof data?.customErrorMessage === 'string',
      );
      setCustomErrorMessage(data.data?.customErrorMessage || data?.customErrorMessage || '');
      setShowOptionsOnErrorEnabled(data.data?.showOptionsOnError || data?.showOptionsOnError || false);
      setIdentifierType(data.data?.identifierType || data?.identifierType || 'numbers');

      setActiveModal(true);
    } else if (open === 'create') {
      setLabels({
        title: 'Adicionar menu ao fluxo',
        btn: 'Adicionar',
      });

      setTextDig('');
      setArrayOption([]);
      setCustomErrorMessageEnabled(false);
      setCustomErrorMessage('');
      setShowOptionsOnErrorEnabled(false);
      setIdentifierType('numbers');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  const handleClose = () => {
    close(null);
    setActiveModal(false);
  };

  const handleSave = async () => {
    if (open === 'edit') {
      if (!data) {
        throw new Error('Cannot update menu node without data');
      }

      console.log('💾 [MenuModal] Saving data in edit mode');
      console.log('💾 [MenuModal] Current state:');
      console.log('💾 [MenuModal] textDig:', textDig);
      console.log('💾 [MenuModal] arrayOption:', arrayOption);
      console.log('💾 [MenuModal] customErrorMessageEnabled:', customErrorMessageEnabled);
      console.log('💾 [MenuModal] customErrorMessage:', customErrorMessage);
      console.log('💾 [MenuModal] showOptionsOnErrorEnabled:', showOptionsOnErrorEnabled);

      handleClose();

      const errorMessage = getErrorMessage();
      
      const updatedData = {
        ...data,
        data: {
          message: textDig,
          arrayOption: arrayOption,
          customErrorMessage: customErrorMessageEnabled ? errorMessage : undefined,
          showOptionsOnError: customErrorMessageEnabled ? showOptionsOnErrorEnabled : undefined,
          identifierType: identifierType,
        },
      };

      console.log('💾 [MenuModal] Updated data being sent to onUpdate:', updatedData);

      onUpdate(updatedData);

      return;
    } else if (open === 'create') {
      handleClose();
      
      const errorMessage = getErrorMessage();
      
      onSave({
        message: textDig,
        arrayOption: arrayOption,
        customErrorMessage: customErrorMessageEnabled ? errorMessage : undefined,
        showOptionsOnError: customErrorMessageEnabled ? showOptionsOnErrorEnabled : undefined,
        identifierType: identifierType,
      });
    }
  };

  const removeOption = (number) => {
    setArrayOption(old => old.filter(item => item.number !== number));
  };

  return (
    <div className={classes.root}>
      <Dialog 
        open={Boolean(activeModal)} 
        onClose={handleClose} 
        fullWidth 
        maxWidth="sm"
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
            backdropFilter: 'blur(20px)',
            position: 'relative',
            overflow: 'hidden',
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
          dividers
          style={{
            padding: '28px',
            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
            maxHeight: '70vh',
            overflowY: 'auto',
            backdropFilter: 'blur(20px)',
          }}
        >
          <Box display="flex" flexDirection="column" gap={2.5}>
            {/* Mensagem do Menu */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiMessageSquare style={{ fontSize: '18px', color: theme.palette.primary.main }} />
                Mensagem de explicação do menu
              </Typography>
              
              {/* Barra de Ferramentas de Formatação */}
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
              
              {/* Campo de Texto */}
              <TextField
                inputRef={textAreaRef}
                placeholder="Digite a mensagem de explicação do menu..."
                rows={4}
                name="text"
                multiline
                variant="outlined"
                value={textDig}
                onChange={e => setTextDig(e.target.value)}
                className={`${classes.textField} ${classes.modernInput}`}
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
              
              {/* Preview da Formatação */}
              <div className={classes.previewBox}>
                <strong>💡 Dica:</strong> Use *negrito*, _itálico_, ~sublinhado~ para formatar o texto
              </div>
            </div>

            {/* Tipo de Identificador */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiHash style={{ fontSize: '18px', color: theme.palette.primary.main }} />
                Tipo de Identificador
              </Typography>
              <FormControl 
                variant="outlined" 
                fullWidth
                style={{ 
                  backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
                  borderRadius: '12px',
                }}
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
                  onChange={(e) => {
                    const newType = e.target.value;
                    setIdentifierType(newType);
                    updateIdentifiersForType(newType);
                  }}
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
                  <MenuItem value="emojis">
                    <Box display="flex" alignItems="center" gap={1}>
                      <span>1️⃣</span>
                      <span>Emojis (1️⃣, 2️⃣, 3️⃣...)</span>
                    </Box>
                  </MenuItem>
                </Select>
              </FormControl>
            </div>

            {/* Opções do Menu */}
            <div className={classes.sectionContainer}>
              <Box display="flex" flexDirection="row" justifyContent="space-between" alignItems="center" style={{ marginBottom: '20px' }}>
                <Typography className={classes.sectionTitle}>
                  <FiList style={{ fontSize: '18px', color: theme.palette.primary.main }} />
                  Opções do Menu
                </Typography>
                <Button
                  onClick={() =>
                    setArrayOption(old => {
                      const newIndex = old.length;
                      return [
                        ...old,
                        { 
                          number: newIndex + 1, 
                          value: '',
                          identifier: generateIdentifier(newIndex, identifierType)
                        },
                      ];
                    })
                  }
                  className={classes.addButton}
                  startIcon={<FiPlus />}
                >
                  Adicionar Opção
                </Button>
              </Box>

              {arrayOption.map((item, index) => (
                 <div key={item.number} className={classes.optionCard}>
                   <Typography className={classes.optionLabel}>
                     Opção {item.identifier || item.number}
                   </Typography>
                   <Box display="flex" flexDirection="row" width={'100%'} style={{ gap: '12px', alignItems: 'center' }}>
                    <TextField
                      placeholder="Digite a opção..."
                      variant="outlined"
                      defaultValue={item.value}
                      fullWidth
                      className={classes.modernInput}
                      InputProps={{
                        style: {
                          borderRadius: '12px',
                          fontSize: '14px',
                        }
                      }}
                      onChange={event =>
                        setArrayOption(old => {
                          const newArr = [...old];
                          newArr[index].value = event.target.value;
                          return newArr;
                        })
                      }
                    />
                    {arrayOption.length === item.number && (
                      <IconButton 
                        onClick={() => removeOption(item.number)}
                        className={classes.deleteButton}
                      >
                        <FiTrash2 />
                      </IconButton>
                    )}
                  </Box>
                 </div>
              ))}

              {arrayOption.length === 0 && (
                <div className={classes.emptyState}>
                  <FiList style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.3 }} />
                  <Typography variant="body2">
                    Nenhuma opção adicionada ainda
                  </Typography>
                </div>
              )}
            </div>

            {/* Configurações de Erro */}
            <div className={classes.sectionContainer}>
              <Typography className={classes.sectionTitle}>
                <FiSettings style={{ fontSize: '18px', color: theme.palette.primary.main }} />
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
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            onClick={() => handleSave()}
            className={classes.modernButton}
            style={{
              background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
              color: '#fff',
              boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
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