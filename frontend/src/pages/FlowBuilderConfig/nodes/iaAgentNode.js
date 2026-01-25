import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { SmartToy } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('iaAgent');

// Função para escapar caracteres especiais de regex
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Função para corrigir encoding corrompido
const fixEncoding = (text) => {
  if (!text || typeof text !== 'string') return text;
  
  // Mapeamento de caracteres corrompidos comuns para caracteres corretos
  const encodingMap = {
    'CÃ³pia': 'Cópia',
    'InformaÃ§Ãµes': 'Informações',
    'ConexÃµes': 'Conexões',
    'NÃ³s': 'Nós',
    'OpÃ§Ã£o': 'Opção',
    'OpÃ§Ãµes': 'Opções',
    'NavegaÃ§Ã£o': 'Navegação',
    'SeleÃ§Ã£o': 'Seleção',
    'EdiÃ§Ã£o': 'Edição',
    'VisualizaÃ§Ã£o': 'Visualização',
    'InÃ­cio': 'Início',
    'NÃ£o': 'Não',
    'possÃ­vel': 'possível',
    'nÃ³': 'nó',
    'nÃ³s': 'nós',
    'conexÃµes': 'conexões',
    'saÃ­da': 'saída',
    'disponÃ­vel': 'disponível',
    'disponÃ­veis': 'disponíveis',
    'invÃ¡lido': 'inválido',
    'invÃ¡lida': 'inválida',
    'opÃ§Ã£o': 'opção',
    'opÃ§Ãµes': 'opções',
    'nÃ£o': 'não',
    'JÃ¡': 'Já',
    'â€¢': '•',
  };
  
  let fixed = text;
  
  // Substituir caracteres corrompidos (escapando caracteres especiais de regex)
  Object.keys(encodingMap).forEach(corrupted => {
    const correct = encodingMap[corrupted];
    const escaped = escapeRegex(corrupted);
    fixed = fixed.replace(new RegExp(escaped, 'g'), correct);
  });
  
  return fixed;
};

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    maxWidth: 350,
    minHeight: 100,
    maxHeight: 200,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    position: 'relative',
    overflow: 'visible',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  nodeIcon: {
    marginRight: theme.spacing(1),
    fontSize: 18
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: 600,
    flex: 1
  },
  nodeBody: {
    padding: theme.spacing(1, 1.5),
    minHeight: 60,
    overflow: 'hidden'
  },
  modelInfo: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    gap: theme.spacing(0.5)
  },
  modelBadge: {
    fontSize: '10px',
    fontWeight: 'bold',
    padding: '2px 6px',
    borderRadius: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px'
  },
  modelName: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    fontWeight: 500
  },
  memoryBadge: {
    fontSize: '10px',
    padding: '1px 4px',
    borderRadius: '3px',
    marginTop: theme.spacing(0.5),
    display: 'inline-block'
  },
  promptPreview: {
    backgroundColor: theme.palette.background.default,
    borderRadius: '8px',
    padding: theme.spacing(1),
    marginTop: theme.spacing(0.5),
    maxHeight: '60px',
    overflow: 'hidden'
  },
  promptText: {
    fontSize: '11px',
    wordBreak: 'break-word',
    fontFamily: 'monospace',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    display: '-webkit-box',
    WebkitLineClamp: 3,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    lineHeight: 1.3
  },
  emptyText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.4)' : '#bbb',
    fontStyle: 'italic',
    marginTop: theme.spacing(0.5)
  }
}));

const IAAgentNode = ({ data, selected, id, isConnectable }) => {
  const classes = useStyles();
  const theme = useTheme();

  // Função para obter cor do badge do modelo
  const getModelBadgeColor = () => {
    if (!data?.model) return theme.palette.grey[500];
    
    const colorMap = {
      openai: '#10a37f',      // OpenAI green
      anthropic: '#b026ff',  // Anthropic purple
      gemini: '#1d87e4',      // Google blue
      groq: '#4CAF50',        // Groq green
      ollama: '#ff6b6b',      // Red for Ollama
      custom: '#f39c12'       // Orange for custom
    };
    
    return colorMap[data.model] || theme.palette.grey[500];
  };

  // Cor da categoria IA (rosa) - sempre usada para o node
  const iaCategoryColor = '#EC4899';
  const currentNodeColor = iaCategoryColor;
  const modelBadgeColor = getModelBadgeColor();
  const modelName = data?.modelName || 'Não configurado';
  const systemPrompt = data?.systemPrompt || '';
  const enableMemory = data?.enableMemory || false;
  const autonomousEnabled = data?.autonomousConfig?.enabled || false;
  
  // Use data.label if available (from header editing), otherwise use data.name or default title
  const displayTitle = data?.label ? fixEncoding(data.label) : (data?.name || 'Agente IA');

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
      style={{
        border: `2px solid ${currentNodeColor}`,
        boxShadow: selected 
          ? `0 0 0 3px ${currentNodeColor}50` 
          : `0 4px 12px ${currentNodeColor}26`,
      }}
      onMouseEnter={(e) => {
        if (!selected) {
          e.currentTarget.style.boxShadow = `0 6px 20px ${currentNodeColor}40`;
        }
      }}
      onMouseLeave={(e) => {
        if (!selected) {
          e.currentTarget.style.boxShadow = `0 4px 12px ${currentNodeColor}26`;
        }
      }}
    >
      {/* Header */}
      <Box 
        className={classes.nodeHeader}
        style={{ backgroundColor: currentNodeColor }}
      >
        <SmartToy className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {displayTitle}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        {/* Model Info */}
        <Box className={classes.modelInfo}>
          <Chip
            label={data?.model || 'N/A'}
            className={classes.modelBadge}
            style={{
              backgroundColor: modelBadgeColor,
              color: '#fff',
              height: '18px',
              fontSize: '9px'
            }}
            size="small"
          />
          <Typography className={classes.modelName}>
            {modelName.length > 20 ? `${modelName.substring(0, 20)}...` : modelName}
          </Typography>
        </Box>

        {/* Memory Badge */}
        {enableMemory && (
          <Chip
            label="Memória"
            className={classes.memoryBadge}
            style={{
              backgroundColor: theme.palette.info.main,
              color: theme.palette.info.contrastText,
              height: '16px',
              fontSize: '9px',
              marginRight: theme.spacing(0.5)
            }}
            size="small"
          />
        )}

        {/* Autonomous Badge */}
        {autonomousEnabled && (
          <Chip
            label="Autônomo"
            className={classes.memoryBadge}
            style={{
              backgroundColor: '#10b981',
              color: '#fff',
              height: '16px',
              fontSize: '9px'
            }}
            size="small"
          />
        )}

        {/* System Prompt Preview */}
        {systemPrompt ? (
          <Box className={classes.promptPreview}>
            <Typography className={classes.promptText}>
              {systemPrompt}
            </Typography>
          </Box>
        ) : (
          <Typography className={classes.emptyText}>
            Clique para configurar o agente...
          </Typography>
        )}
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        id="ia-agent-target"
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${currentNodeColor}`,
          top: -12,
          left: '50%',
          transform: 'translateX(-50%)',
          borderRadius: '50%',
          cursor: 'crosshair'
        }}
        isConnectable={isConnectable}
      />

      {/* Handle de saída - comportamento diferente se autônomo */}
      {!autonomousEnabled ? (
        // Modo normal: saída padrão
        <Handle
          type="source"
          position={Position.Bottom}
          id="ia-agent-source"
          style={{
            width: 10,
            height: 10,
            backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
            border: `3px solid ${currentNodeColor}`,
            bottom: -12,
            left: '50%',
            transform: 'translateX(-50%)',
            borderRadius: '50%',
            cursor: 'crosshair'
          }}
          isConnectable={isConnectable}
        />
      ) : (
        // Modo autônomo: apenas handle de fallback
        <>
          {/* Indicador visual de loop */}
          <Box
            style={{
              position: 'absolute',
              bottom: -8,
              left: '50%',
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 24,
              height: 24,
              borderRadius: '50%',
              backgroundColor: currentNodeColor,
              border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff'}`,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
              zIndex: 10
            }}
          >
            <Typography
              style={{
                fontSize: '14px',
                color: '#fff',
                fontWeight: 'bold',
                lineHeight: 1
              }}
            >
              ↻
            </Typography>
          </Box>
          
          {/* Handle de fallback */}
          <Handle
            type="source"
            position={Position.Right}
            id="fallback"
            style={{
              width: 12,
              height: 12,
              backgroundColor: '#ef4444',
              border: `3px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff'}`,
              right: -6,
              top: '50%',
              transform: 'translateY(-50%)',
              borderRadius: '50%',
              cursor: 'crosshair',
              boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)'
            }}
            isConnectable={isConnectable}
          />
          
          {/* Label do fallback */}
          <Box
            style={{
              position: 'absolute',
              right: -70,
              top: '50%',
              transform: 'translateY(-50%)',
              backgroundColor: '#ef4444',
              color: '#fff',
              padding: '2px 6px',
              borderRadius: '4px',
              fontSize: '9px',
              fontWeight: 'bold',
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
            }}
          >
            FALLBACK
          </Box>
        </>
      )}
    </Paper>
  );
};

export default IAAgentNode;

