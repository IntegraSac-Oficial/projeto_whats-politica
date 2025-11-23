import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { CallMerge } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('callFlow');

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
    minHeight: 80,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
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
    minHeight: 40
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  flowNameBox: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#333',
    backgroundColor: `${nodeColor}15`,
    padding: theme.spacing(0.5, 1),
    borderRadius: 4,
    marginTop: theme.spacing(0.5),
    wordBreak: 'break-all',
    fontFamily: 'monospace'
  },
  modeChip: {
    fontSize: 10,
    height: 20,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5),
    fontStyle: 'italic'
  },
  handle: {
    width: 10,
    height: 10,
    backgroundColor: nodeColor,
    border: `2px solid ${nodeColor}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -12
  },
  handleTarget: {
    top: -12
  }
}));

const CallFlowNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();
  
  const {
    name = 'Chamar Fluxo',
    flowId = '',
    flowName = '',
    executionMode = 'sync'
  } = data;

  const getModeLabel = (mode) => {
    const labels = {
      sync: 'Síncrono',
      async: 'Assíncrono'
    };
    return labels[mode] || mode;
  };

  // Use data.label if available (from header editing), otherwise use data.name or default title
  const displayTitle = data?.label ? fixEncoding(data.label) : (name || 'Chamar Fluxo');

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <CallMerge className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {displayTitle}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getModeLabel(executionMode)}
          className={classes.modeChip}
          style={{ backgroundColor: `${nodeColor}15`, color: nodeColor }}
          size="small"
        />
        
        {flowName ? (
          <>
            <Typography className={classes.nodeLabel}>
              Fluxo chamado:
            </Typography>
            <Box className={classes.flowNameBox}>
              {flowName.length > 35 ? `${flowName.substring(0, 35)}...` : flowName}
            </Box>
          </>
        ) : (
          <Typography className={classes.infoText}>
            Clique para selecionar um fluxo
          </Typography>
        )}

        {flowId && (
          <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
            ID: {flowId}
          </Typography>
        )}
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Paper>
  );
};

export default CallFlowNode;
