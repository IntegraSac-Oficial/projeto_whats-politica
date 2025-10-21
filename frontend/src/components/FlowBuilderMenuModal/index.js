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
  Toolbar,
  Divider,
  Tooltip
} from '@material-ui/core';
import {
  Close,
  AddCircle,
  Delete,
  FormatBold,
  FormatItalic,
  FormatUnderlined
} from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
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
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '16px',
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
        maxWidth="md"
        PaperProps={{
          style: {
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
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
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              {labels.title}
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: primaryTextColor,
                padding: '8px'
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>
        
        <DialogContent 
          dividers
          style={{
            padding: '24px',
            backgroundColor: contentBgColor,
            maxHeight: '70vh',
            overflowY: 'auto'
          }}
        >
          <Box display="flex" flexDirection="column" gap={3}>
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
                Mensagem de explicação do menu
              </Typography>
              
              {/* Barra de Ferramentas de Formatação */}
              <div style={{
                backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                borderRadius: '8px 8px 0 0',
                padding: '8px',
                borderBottom: `1px solid ${borderColor}`,
                display: 'flex',
                gap: '4px',
                flexWrap: 'wrap'
              }}>
                <Tooltip title="Negrito (*texto*)">
                  <IconButton
                    size="small"
                    onClick={() => toggleFormatting('bold')}
                    style={{
                      color: textFormatting.bold ? theme.palette.primary.main : primaryTextColor,
                      backgroundColor: textFormatting.bold ? 'rgba(25, 118, 210, 0.1)' : 'transparent'
                    }}
                  >
                    <FormatBold fontSize="small" />
                  </IconButton>
                </Tooltip>
                
                <Tooltip title="Itálico (_texto_)">
                  <IconButton
                    size="small"
                    onClick={() => toggleFormatting('italic')}
                    style={{
                      color: textFormatting.italic ? theme.palette.primary.main : primaryTextColor,
                      backgroundColor: textFormatting.italic ? 'rgba(25, 118, 210, 0.1)' : 'transparent'
                    }}
                  >
                    <FormatItalic fontSize="small" />
                  </IconButton>
                </Tooltip>
                
                <Tooltip title="Sublinhado (~texto~)">
                   <IconButton
                     size="small"
                     onClick={() => toggleFormatting('underline')}
                     style={{
                       color: textFormatting.underline ? theme.palette.primary.main : primaryTextColor,
                       backgroundColor: textFormatting.underline ? 'rgba(25, 118, 210, 0.1)' : 'transparent'
                     }}
                   >
                     <FormatUnderlined fontSize="small" />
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
                className={classes.textField}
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
              
              {/* Preview da Formatação */}
              <div style={{
                marginTop: '8px',
                padding: '8px',
                backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                borderRadius: '4px',
                fontSize: '12px',
                color: primaryTextColor
              }}>
                <strong>Preview:</strong> Use *negrito*, _itálico_, ~sublinhado~ para formatar o texto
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
                  onChange={(e) => {
                    const newType = e.target.value;
                    setIdentifierType(newType);
                    updateIdentifiersForType(newType);
                  }}
                  label="Tipo de Identificador"
                  style={{
                    borderRadius: '8px',
                  }}
                >
                  <MenuItem value="numbers">Números (1, 2, 3...)</MenuItem>
                  <MenuItem value="emojis">Emojis (1️⃣, 2️⃣, 3️⃣...)</MenuItem>
                </Select>
              </FormControl>
            </div>

            {/* Opções do Menu */}
            <div style={{
              backgroundColor: sectionBgColor,
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <Box display="flex" flexDirection="row" justifyContent="space-between" alignItems="center" style={{ marginBottom: '16px' }}>
                <Typography 
                  variant="subtitle1" 
                  style={{ 
                    fontWeight: 500,
                    color: primaryTextColor,
                  }}
                >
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
                  variant="outlined"
                  startIcon={<AddCircle />}
                  style={{
                    borderRadius: '8px',
                    textTransform: 'none',
                    padding: '6px 16px',
                    borderColor: theme.palette.primary.main,
                    color: theme.palette.primary.main,
                    backgroundColor: darkMode ? 'rgba(63, 81, 181, 0.08)' : 'rgba(63, 81, 181, 0.04)',
                  }}
                >
                  Adicionar Opção
                </Button>
              </Box>

              {arrayOption.map((item, index) => (
                 <Box width={'100%'} key={item.number} style={{ marginBottom: '16px' }}>
                   <Typography 
                     variant="body2" 
                     style={{ 
                       marginBottom: '8px',
                       fontWeight: 500,
                       color: primaryTextColor,
                     }}
                   >
                     Opção {item.identifier || item.number}
                   </Typography>
                   <Box display="flex" flexDirection="row" width={'100%'} style={{ gap: '8px' }}>
                    <TextField
                      placeholder={'Digite opção'}
                      variant="outlined"
                      defaultValue={item.value}
                      style={{ 
                        width: '100%',
                        backgroundColor: inputBgColor,
                      }}
                      InputProps={{
                        style: {
                          borderRadius: '8px',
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
                        style={{
                          color: deleteButtonColor,
                          backgroundColor: deleteButtonBgColor,
                          borderRadius: '8px',
                        }}
                      >
                        <Delete />
                      </IconButton>
                    )}
                  </Box>
                 </Box>
              ))}

              {arrayOption.length === 0 && (
                <Typography 
                  variant="body2" 
                  style={{ 
                    color: secondaryTextColor,
                    fontStyle: 'italic',
                    textAlign: 'center',
                    padding: '8px'
                  }}
                >
                  Nenhuma opção adicionada
                </Typography>
              )}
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
            onClick={() => handleSave()}
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: primaryButtonShadow,
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
            }}
          >
            {`${labels.btn}`}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}