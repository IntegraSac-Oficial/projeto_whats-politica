import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  Button,
  TextField,
  Typography,
  Box,
  IconButton,
  Grid,
  Paper,
  Divider,
  LinearProgress,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar
} from '@material-ui/core';
import {
  FiX,
  FiPlay,
  FiCheckCircle,
  FiAlertCircle,
  FiMessageSquare,
  FiChevronDown,
  FiClock,
  FiCode,
  FiSend,
  FiUser,
  FiMessageCircle,
  FiVolume2
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { toast } from 'react-toastify';
import api from '../../services/api';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '0 !important',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
    display: 'flex',
    flexDirection: 'column',
    flex: '1 1 auto',
    minHeight: 0,
    maxHeight: '100%',
    overflow: 'hidden',
    height: '100%'
  },
  chatContainer: {
    flex: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    padding: theme.spacing(2.5),
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(1.5),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.3)' 
      : 'rgba(248, 250, 252, 0.5)',
    minHeight: 0,
    '&::-webkit-scrollbar': {
      width: '8px',
    },
    '&::-webkit-scrollbar-track': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      borderRadius: '4px',
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
      borderRadius: '4px',
      '&:hover': {
        background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
      },
    },
  },
  messageBubble: {
    maxWidth: '75%',
    padding: theme.spacing(1.5, 2),
    borderRadius: '16px',
    wordWrap: 'break-word',
    position: 'relative',
    '&.bot': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(33, 150, 243, 0.2)' 
        : '#e3f2fd',
      border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(33, 150, 243, 0.4)' : '#90caf9'}`,
      alignSelf: 'flex-start',
      borderBottomLeftRadius: '4px'
    },
    '&.user': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(76, 175, 80, 0.2)' 
        : '#e8f5e9',
      border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(76, 175, 80, 0.4)' : '#81c784'}`,
      alignSelf: 'flex-end',
      borderBottomRightRadius: '4px'
    }
  },
  messageHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(0.5)
  },
  messageContent: {
    fontSize: '14px',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap'
  },
  messageTime: {
    fontSize: '10px',
    opacity: 0.7,
    marginTop: theme.spacing(0.5)
  },
  inputContainer: {
    padding: theme.spacing(2.5),
    borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.6)' 
      : 'rgba(255, 255, 255, 0.7)',
    display: 'flex',
    gap: theme.spacing(1.5),
    alignItems: 'flex-end',
    flexShrink: 0,
    backdropFilter: 'blur(10px)'
  },
  inputField: {
    flex: 1
  },
  configSection: {
    padding: theme.spacing(2.5),
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(30, 30, 30, 0.3)' 
      : 'rgba(248, 250, 252, 0.5)',
    overflowY: 'auto',
    overflowX: 'hidden',
    flex: '1 1 auto',
    minHeight: 0,
    maxHeight: '100%',
    display: 'flex',
    flexDirection: 'column',
    '&::-webkit-scrollbar': {
      width: '8px',
    },
    '&::-webkit-scrollbar-track': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
      borderRadius: '4px',
    },
    '&::-webkit-scrollbar-thumb': {
      background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
      borderRadius: '4px',
      '&:hover': {
        background: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
      },
    },
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b'
  },
  waitingIndicator: {
    padding: theme.spacing(1.5),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 193, 7, 0.15)' 
      : '#fff3cd',
    borderRadius: 8,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 193, 7, 0.3)' : '#ffeaa7'}`,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1)
  },
  resultContainer: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#f8f9fa',
    borderRadius: 8,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`,
    marginTop: theme.spacing(2)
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
  audioPlayer: {
    marginTop: theme.spacing(1),
    width: '100%',
    height: '36px',
    borderRadius: '8px',
    '&::-webkit-media-controls-panel': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.1)' 
        : 'rgba(0, 0, 0, 0.05)',
    },
  },
  audioIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    marginTop: theme.spacing(0.5),
    fontSize: '11px',
    opacity: 0.7,
    color: theme.palette.primary.main,
  },
}));

export default function FlowBuilderTestModal({
  open,
  onClose,
  flowId,
  flowName,
  variables = {}
}) {
  const classes = useStyles();
  const theme = useTheme();
  const darkMode = theme.palette.type === 'dark';
  
  const [chatMessages, setChatMessages] = useState([]);
  const [userInput, setUserInput] = useState('');
  const [testVariables, setTestVariables] = useState({});
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [waitingForInput, setWaitingForInput] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [showConfig, setShowConfig] = useState(true);
  const [processedMessageIds, setProcessedMessageIds] = useState(new Set());
  const [processedActionIds, setProcessedActionIds] = useState(new Set());
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // Initialize test variables from flow variables
  React.useEffect(() => {
    if (open) {
      // Reset state
      setChatMessages([]);
      setUserInput('');
      setTestResult(null);
      setSessionId(null);
      setWaitingForInput(false);
      setShowConfig(true);
      setProcessedMessageIds(new Set());
      setProcessedActionIds(new Set());
      
      if (variables) {
        const initialVars = {};
        Object.keys(variables).forEach(key => {
          initialVars[key] = '';
        });
        setTestVariables(initialVars);
      }
    }
  }, [open, variables]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // Focus input when waiting for input
  useEffect(() => {
    if (waitingForInput && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [waitingForInput]);

  const addMessage = (content, type = 'bot', timestamp = null, audioBase64 = null) => {
    setChatMessages(prev => [...prev, {
      id: Date.now() + Math.random(),
      content,
      type,
      timestamp: timestamp || new Date(),
      audioBase64
    }]);
  };

  const handleStartTest = async () => {
    if (!flowId) {
      toast.error('ID do fluxo não encontrado');
      return;
    }

    setLoading(true);
    setShowConfig(false);
    setChatMessages([]);

    try {
      // Prepare test variables (filter empty values and validate types)
      const varsToSend = {};
      const validationErrors = [];
      
      Object.keys(testVariables).forEach(key => {
        const value = testVariables[key];
        
        // Skip empty values
        if (!value || (typeof value === 'string' && value.trim() === '')) {
          return;
        }
        
        // Try to parse as JSON if it looks like JSON
        const trimmedValue = typeof value === 'string' ? value.trim() : value;
        const looksLikeJson = typeof trimmedValue === 'string' && 
          (trimmedValue.startsWith('{') || trimmedValue.startsWith('[') || 
           trimmedValue.startsWith('"') || trimmedValue === 'true' || trimmedValue === 'false' || 
           /^-?\d+\.?\d*$/.test(trimmedValue));
        
        if (looksLikeJson) {
          try {
            varsToSend[key] = JSON.parse(trimmedValue);
          } catch (parseError) {
            // If JSON parse fails, use as string
            varsToSend[key] = trimmedValue;
            validationErrors.push(`Variável "${key}": valor parece JSON mas não é válido, usando como string`);
          }
        } else {
          // Use as string
          varsToSend[key] = trimmedValue;
        }
      });
      
      // Show validation warnings if any
      if (validationErrors.length > 0) {
        validationErrors.forEach(error => {
          console.warn(`[TEST] ${error}`);
        });
      }

      // Timeout de 5 minutos para testes de fluxo (pode ser longo se houver muitos nodes)
      const response = await api.post(`/flowbuilder/${flowId}/test`, {
        message: '',
        variables: varsToSend
      }, {
        timeout: 300000 // 5 minutos
      });

      handleTestResponse(response.data);
    } catch (error) {
      console.error('Erro ao iniciar teste:', error);
      
      // Tratar timeout especificamente
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        toast.error('Tempo de espera esgotado ao iniciar teste. O fluxo pode estar muito complexo.');
        addMessage('⏱️ Tempo de espera esgotado ao iniciar teste. Verifique se o fluxo não está em loop infinito.', 'error');
      } else {
        toast.error('Erro ao iniciar teste: ' + (error.response?.data?.error || error.message || 'Erro desconhecido'));
        addMessage('Erro ao iniciar teste: ' + (error.response?.data?.error || error.message || 'Erro desconhecido'), 'error');
      }
      
      setLoading(false);
    }
  };

  const handleTestResponse = (data) => {
    setTestResult(data);
    if (data.sessionId) {
      setSessionId(data.sessionId);
    }

    // Process messages (now already merged with actions and sorted by timestamp)
    // Messages array now contains both regular messages and actions in chronological order
    if (data.messages && Array.isArray(data.messages)) {
      data.messages.forEach((msg, index) => {
        // Criar ID único baseado em timestamp + índice + conteúdo
        const messageId = `${msg.timestamp}-${index}-${msg.content?.substring(0, 20) || ''}`;
        
        if (!processedMessageIds.has(messageId)) {
          // Check if it's an action (from merged timeline)
          if (msg.isAction || msg.type === 'action') {
            // Add action as a system message in the chat
            addMessage(msg.content, 'action', new Date(msg.timestamp));
          } else {
            // Regular message - include audio if available
            addMessage(msg.content, 'bot', new Date(msg.timestamp), msg.audioBase64 || null);
          }
          setProcessedMessageIds(prev => new Set([...prev, messageId]));
        }
      });
    }

    // Legacy support: if actions array exists separately (for backwards compatibility)
    // Only process if messages array doesn't contain actions (old format)
    if (data.actions && Array.isArray(data.actions) && data.actions.length > 0) {
      // Check if messages already contain actions (new format)
      const hasActionsInMessages = data.messages?.some(msg => msg.isAction || msg.type === 'action');
      
      if (!hasActionsInMessages) {
        // Old format: process actions separately
        data.actions.forEach((action, index) => {
          // Criar ID único baseado em timestamp + nodeId + tipo
          const actionId = `${action.timestamp}-${action.nodeId}-${action.type}-${index}`;
          
          if (!processedActionIds.has(actionId)) {
            // Add action as a system message in the chat
            addMessage(action.description, 'action', new Date(action.timestamp));
            setProcessedActionIds(prev => new Set([...prev, actionId]));
          }
        });
      }
    }

    if (data.error) {
      addMessage(`❌ Erro: ${data.error}`, 'error');
      setLoading(false);
      setWaitingForInput(false);
    } else if (data.waitingForInput) {
      setWaitingForInput(true);
      setLoading(false);
      // Only add waiting message if not already waiting
      if (!waitingForInput) {
        addMessage('⏳ Aguardando sua resposta...', 'system');
      }
    } else {
      // Flow completed
      setWaitingForInput(false);
      setLoading(false);
      addMessage('✅ Fluxo executado com sucesso!', 'system');
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || !sessionId || loading) return;

    const userMessage = userInput.trim();
    setUserInput('');
    addMessage(userMessage, 'user');
    setLoading(true);
    setWaitingForInput(false);

    try {
      // Timeout de 2 minutos para respostas do usuário (normalmente mais rápido)
      const response = await api.post(`/flowbuilder/${flowId}/test`, {
        sessionId,
        userInput: userMessage,
        variables: {}
      }, {
        timeout: 120000 // 2 minutos
      });

      handleTestResponse(response.data);
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error);
      
      // Tratar timeout especificamente
      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        toast.error('Tempo de espera esgotado. O fluxo pode estar demorando muito para processar.');
        addMessage('⏱️ Tempo de espera esgotado. Tente novamente ou verifique se o fluxo não está em loop infinito.', 'error');
      } else {
        toast.error('Erro ao processar resposta: ' + (error.response?.data?.error || error.message));
        addMessage('Erro ao processar resposta: ' + (error.response?.data?.error || error.message), 'error');
      }
      
      setLoading(false);
      setWaitingForInput(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClose = () => {
    setChatMessages([]);
    setUserInput('');
    setTestVariables({});
    setTestResult(null);
    setSessionId(null);
    setWaitingForInput(false);
    setShowConfig(true);
    onClose();
  };

  const formatExecutionTime = (ms) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose}
      maxWidth={false}
      fullWidth={false}
      style={{
        position: 'fixed',
        right: 0,
        top: 0,
        height: '100vh',
        zIndex: 1300
      }}
      PaperProps={{
        style: {
          position: 'fixed',
          right: 0,
          top: 0,
          margin: 0,
          height: '100vh',
          maxHeight: '100vh',
          width: '480px',
          maxWidth: '90vw',
          borderRadius: 0,
          borderLeft: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: darkMode 
            ? '-8px 0 32px rgba(0, 0, 0, 0.6)' 
            : '-8px 0 32px rgba(0, 0, 0, 0.2)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
        }
      }}
      BackdropProps={{
        style: {
          backgroundColor: 'rgba(0, 0, 0, 0.3)',
        }
      }}
    >
      <DialogTitle
        style={{
          background: darkMode 
            ? `linear-gradient(135deg, ${theme.palette.primary.main}25 0%, ${theme.palette.primary.main}12 100%)` 
            : `linear-gradient(135deg, ${theme.palette.primary.main}18 0%, ${theme.palette.primary.main}10 100%)`,
          borderBottom: `2px solid ${theme.palette.primary.main}50`,
          padding: '24px 28px',
          margin: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
          flexShrink: 0,
          minHeight: '72px',
          boxSizing: 'border-box'
        }}
      >
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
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
            <FiMessageSquare style={{ fontSize: '24px', color: theme.palette.primary.main }} />
            Testar Fluxo - {flowName}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {loading && <LinearProgress style={{ margin: 0 }} />}

        {/* Configuração Inicial */}
        {showConfig && (
          <Box className={classes.configSection}>
            <Box style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden', paddingRight: 8 }}>
              <Typography className={classes.sectionTitle}>
                Configuração do Teste
              </Typography>

              {/* Variáveis de Teste */}
              {Object.keys(variables).length > 0 && (
                <Box>
                  <Typography variant="subtitle2" style={{ marginBottom: 16, fontWeight: 600, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Variáveis de Teste
                  </Typography>
                  <Grid container spacing={2}>
                    {Object.keys(variables).map((varName) => (
                      <Grid item xs={12} key={varName}>
                        <TextField
                          fullWidth
                          label={varName}
                          variant="outlined"
                          size="small"
                          value={testVariables[varName] || ''}
                          onChange={(e) => setTestVariables(prev => ({
                            ...prev,
                            [varName]: e.target.value
                          }))}
                          placeholder={`Valor para ${varName}`}
                          helperText={`Tipo: ${typeof variables[varName] === 'object' ? 'JSON' : typeof variables[varName]}`}
                          style={{ marginBottom: 8 }}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}

              {Object.keys(variables).length === 0 && (
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                  Clique em "Iniciar Teste" para começar a simulação do fluxo.
                </Typography>
              )}
            </Box>

            {/* Botões fixos no final */}
            <Box style={{ 
              display: 'flex', 
              justifyContent: 'flex-end', 
              gap: 12, 
              paddingTop: 16,
              borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
              flexShrink: 0,
              marginTop: 'auto'
            }}>
              <Button 
                onClick={handleClose} 
                variant="outlined"
                className={classes.modernButton}
                style={{
                  color: '#64748b',
                  borderColor: 'rgba(100, 116, 139, 0.3)',
                }}
              >
                Fechar
              </Button>
              <Button 
                onClick={handleStartTest} 
                variant="contained"
                disabled={loading}
                className={classes.modernButton}
                startIcon={loading ? null : <FiPlay style={{ fontSize: '18px' }} />}
                style={{
                  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                  color: '#fff',
                  boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
                  opacity: loading ? 0.5 : 1,
                }}
              >
                {loading ? 'Iniciando...' : 'Iniciar Teste'}
              </Button>
            </Box>
          </Box>
        )}

        {/* Chat Container */}
        {!showConfig && (
          <Box className={classes.chatContainer}>
            {chatMessages.length === 0 && !loading && (
              <Box style={{ textAlign: 'center', padding: 32, opacity: 0.6 }}>
                <FiMessageSquare style={{ fontSize: 48, marginBottom: 16 }} />
                <Typography variant="body2">
                  Iniciando teste do fluxo...
                </Typography>
              </Box>
            )}

            {chatMessages.map((msg) => {
              // Determine action type color based on action description
              let actionColor = '#9C27B0'; // Default purple
              if (msg.type === 'action') {
                if (msg.content.includes('🏷️')) actionColor = '#4CAF50'; // Green for tags
                else if (msg.content.includes('📋')) actionColor = '#2196F3'; // Blue for lanes
                else if (msg.content.includes('🎫')) actionColor = '#FF9800'; // Orange for tickets
                else if (msg.content.includes('📝')) actionColor = '#9C27B0'; // Purple for variables
              }
              
              return (
                <Box
                  key={msg.id}
                  className={`${classes.messageBubble} ${msg.type === 'user' ? 'user' : msg.type === 'error' ? 'error' : msg.type === 'action' ? 'action' : 'bot'}`}
                  style={{
                    backgroundColor: msg.type === 'error' 
                      ? (darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fee')
                      : msg.type === 'action'
                      ? (darkMode ? `${actionColor}20` : `${actionColor}15`)
                      : undefined,
                    borderColor: msg.type === 'error' 
                      ? (darkMode ? 'rgba(239, 68, 68, 0.4)' : '#fcc')
                      : msg.type === 'action'
                      ? (darkMode ? `${actionColor}40` : `${actionColor}30`)
                      : undefined,
                    borderLeft: msg.type === 'action' ? `3px solid ${actionColor}` : undefined
                  }}
                >
                  <Box className={classes.messageHeader}>
                    {msg.type === 'user' ? (
                      <FiUser style={{ fontSize: 16, color: theme.palette.primary.main }} />
                    ) : msg.type === 'error' ? (
                      <FiAlertCircle style={{ fontSize: 16, color: '#ef4444' }} />
                    ) : msg.type === 'action' ? (
                      <FiCheckCircle style={{ fontSize: 16, color: actionColor }} />
                    ) : (
                      <FiMessageCircle style={{ fontSize: 16, color: theme.palette.primary.main }} />
                    )}
                    <Typography variant="caption" style={{ fontWeight: 600 }}>
                      {msg.type === 'user' ? 'Você' : msg.type === 'error' ? 'Erro' : msg.type === 'action' ? 'Ação' : 'Bot'}
                    </Typography>
                    {msg.audioBase64 && (
                      <Box className={classes.audioIndicator}>
                        <FiVolume2 style={{ fontSize: 12 }} />
                        <span>TTS</span>
                      </Box>
                    )}
                  </Box>
                  <Typography className={classes.messageContent}>
                    {msg.content}
                  </Typography>
                  {msg.audioBase64 && (
                    <audio 
                      controls 
                      className={classes.audioPlayer}
                      src={`data:audio/mp3;base64,${msg.audioBase64}`}
                    >
                      Seu navegador não suporta o elemento de áudio.
                    </audio>
                  )}
                  <Typography className={classes.messageTime}>
                    {msg.timestamp instanceof Date 
                      ? msg.timestamp.toLocaleTimeString('pt-BR')
                      : new Date(msg.timestamp).toLocaleTimeString('pt-BR')}
                  </Typography>
                </Box>
              );
            })}

            {loading && (
              <Box style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: 0.7 }}>
                <FiMessageCircle style={{ fontSize: 16 }} />
                <Typography variant="body2">Processando...</Typography>
              </Box>
            )}

            <div ref={chatEndRef} />
          </Box>
        )}

        {/* Indicador de Aguardando Input */}
        {waitingForInput && (
          <Box className={classes.waitingIndicator}>
            <FiClock style={{ fontSize: 18, color: '#f59e0b' }} />
            <Typography variant="body2" style={{ flex: 1 }}>
              <strong>Aguardando sua resposta...</strong>
              {testResult?.waitingForVariable && (
                <span style={{ display: 'block', fontSize: '12px', opacity: 0.8, marginTop: 4 }}>
                  Variável: {testResult.waitingForVariable}
                </span>
              )}
            </Typography>
          </Box>
        )}

        {/* Input de Resposta */}
        {!showConfig && (
          <Box className={classes.inputContainer}>
            <TextField
              inputRef={inputRef}
              className={classes.inputField}
              placeholder={waitingForInput ? "Digite sua resposta..." : "Aguardando fluxo..."}
              variant="outlined"
              size="small"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={!waitingForInput || loading}
              multiline
              maxRows={3}
            />
            <IconButton
              color="primary"
              onClick={handleSendMessage}
              disabled={!waitingForInput || loading || !userInput.trim()}
              style={{
                backgroundColor: waitingForInput && userInput.trim() && !loading
                  ? theme.palette.primary.main
                  : 'transparent',
                color: waitingForInput && userInput.trim() && !loading ? '#fff' : undefined
              }}
            >
              <FiSend />
            </IconButton>
          </Box>
        )}

        {/* Resultados Detalhados (Accordion) */}
        {testResult && !showConfig && (
          <Box style={{ 
            padding: 16, 
            borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
            flexShrink: 0,
            overflowY: 'auto',
            overflowX: 'hidden',
            maxHeight: '300px'
          }}>
            <Accordion style={{ backgroundColor: 'transparent' }}>
              <AccordionSummary expandIcon={<FiChevronDown />}>
                <Box display="flex" gap={1} alignItems="center">
                  {testResult.success ? (
                    <FiCheckCircle style={{ color: '#10b981' }} />
                  ) : (
                    <FiAlertCircle style={{ color: '#ef4444' }} />
                  )}
                  <Typography variant="subtitle2" style={{ fontWeight: 600 }}>
                    Detalhes da Execução
                  </Typography>
                  <Chip
                    icon={<FiClock />}
                    label={formatExecutionTime(testResult.executionTime)}
                    size="small"
                    variant="outlined"
                    style={{ marginLeft: 8 }}
                  />
                  <Chip
                    icon={<FiCode />}
                    label={`${testResult.nodesExecuted?.length || 0} nodes`}
                    size="small"
                    variant="outlined"
                  />
                  {testResult.actions && testResult.actions.length > 0 && (
                    <Chip
                      icon={<FiCheckCircle />}
                      label={`${testResult.actions.length} ações`}
                      size="small"
                      variant="outlined"
                      style={{ color: '#4CAF50' }}
                    />
                  )}
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Box width="100%">
                  {/* Ações Executadas */}
                  {testResult.actions && testResult.actions.length > 0 && (
                    <Box marginBottom={2}>
                      <Typography variant="subtitle2" style={{ fontWeight: 600, marginBottom: 8 }}>
                        Ações Executadas:
                      </Typography>
                      <Box>
                        {testResult.actions.map((action, index) => (
                          <Box 
                            key={index} 
                            style={{ 
                              padding: '8px',
                              marginBottom: '4px',
                              backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                              borderRadius: '4px',
                              borderLeft: `3px solid ${action.type === 'tag' ? '#4CAF50' : action.type === 'lane' ? '#2196F3' : action.type === 'ticket' ? '#FF9800' : '#9C27B0'}`
                            }}
                          >
                            <Typography variant="body2" style={{ fontSize: '13px' }}>
                              {action.description}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  )}

                  {/* Nodes Executados */}
                  {testResult.nodesExecuted && testResult.nodesExecuted.length > 0 && (
                    <Box marginBottom={2}>
                      <Typography variant="subtitle2" style={{ fontWeight: 600, marginBottom: 8 }}>
                        Nodes Executados:
                      </Typography>
                      <Box style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                        {testResult.nodesExecuted.map((nodeId, index) => (
                          <div key={index}>{index + 1}. {nodeId}</div>
                        ))}
                      </Box>
                    </Box>
                  )}

                  {/* Variáveis Finais */}
                  {testResult.variables && Object.keys(testResult.variables).length > 0 && (
                    <Box>
                      <Typography variant="subtitle2" style={{ fontWeight: 600, marginBottom: 8 }}>
                        Variáveis Finais:
                      </Typography>
                      <TableContainer>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell style={{ fontWeight: 600 }}>Variável</TableCell>
                              <TableCell style={{ fontWeight: 600 }}>Valor</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {Object.entries(testResult.variables).slice(0, 10).map(([key, value]) => (
                              <TableRow key={key}>
                                <TableCell style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                                  {key}
                                </TableCell>
                                <TableCell style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                                  {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Box>
                  )}
                </Box>
              </AccordionDetails>
            </Accordion>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
