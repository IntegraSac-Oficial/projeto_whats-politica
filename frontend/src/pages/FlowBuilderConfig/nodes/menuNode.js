import React from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box, Chip } from '@material-ui/core';
import { Menu } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('menu');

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
    marginBottom: theme.spacing(1),
    fontWeight: 500
  },
  optionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    paddingRight: 20 // espaço para os handles
  },
  optionChip: {
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    width: '100%',
    justifyContent: 'flex-start',
    height: 28,
    '& .MuiChip-label': {
      padding: '0 8px',
      fontSize: '0.75rem'
    }
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: '2px solid white',
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    right: -6
  },
  handleTarget: {
    top: -6
  }
}));

const MenuNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

  // Opções do menu usando arrayOption (formato correto)
  const arrayOption = data?.arrayOption || [
    { number: 1, value: 'Opção 1' },
    { number: 2, value: 'Opção 2' },
    { number: 3, value: 'Opção 3' }
  ];

  // Calcular altura dinâmica baseada no número de opções
  const headerHeight = 60; // altura do header + label
  const optionHeight = 36; // altura de cada opção (28px + gap)
  const padding = 20; // padding inferior
  const dynamicHeight = headerHeight + (arrayOption.length * optionHeight) + padding;

  // Calcular posicionamento dos handles alinhados com as opções
  const calculateHandlePosition = (index) => {
    const optionStartY = headerHeight + 12; // início das opções
    const optionCenterY = optionStartY + (index * optionHeight) + 14; // centro da opção
    return optionCenterY;
  };

  // Use data.label if available (from header editing), otherwise use default title
  const displayTitle = data?.label ? fixEncoding(data.label) : 'Menu';

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Menu className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {displayTitle}
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Menu de opções'}
        </Typography>
        
        <Box className={classes.optionsContainer}>
          {arrayOption.map((option, index) => {
            const identifier = option.identifier || option.number?.toString() || (index + 1).toString();
            return (
              <Chip
                key={option.number || index}
                label={`${identifier}: ${option.value || `Opção ${index + 1}`}`}
                size="small"
                className={classes.optionChip}
              />
            );
          })}
        </Box>
      </Box>

      {/* Handle de entrada (top) */}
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

      {/* Handles de saída (right) - um para cada opção */}
      {arrayOption.map((option, index) => {
        const handleTop = calculateHandlePosition(index);
        return (
          <Handle
            key={`source-${option.number}`}
            type="source"
            position={Position.Right}
            id={`a${option.number}`}
            className={classes.handleSource}
            style={{ 
              width: 10,
              height: 10,
              backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
              border: `3px solid ${nodeColor}`,
              top: `${handleTop}px`,
              right: -12
            }}
          />
        );
      })}
    </div>
  );
};

export default MenuNode;