import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box } from '@material-ui/core';
import { AccountBalanceWallet } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('carteira');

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
  usersContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 8,
    paddingRight: 20
  },
  userItem: {
    padding: theme.spacing(0.75, 1),
    backgroundColor: `${nodeColor}15`,
    borderRadius: 6,
    border: `1px solid ${nodeColor}30`
  },
  userCode: {
    display: 'block',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#333',
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 1.4
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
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
    right: -12
  },
  handleTarget: {
    left: -12
  }
}));

const CarteiraNode = memo(({ data, isConnectable, id, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

  console.log('carteiraNode', data);

  const userIds = data?.userIds || [];
  const userNames = data?.userNames || [];

  // Preparar lista de usuários para exibição
  const allUsers = [
    ...userIds.map((userId, index) => ({
      type: 'user',
      index: index,
      label: userNames[index] || `Usuário ${userId}`,
      id: userId
    })),
    {
      type: 'fallback',
      label: 'Outros',
      index: userIds.length
    }
  ];

  // Calcular altura dinâmica baseada no número de usuários
  const headerHeight = 60; // altura do header + label
  const userItemHeight = 36; // altura de cada item (28px + gap)
  const padding = 20; // padding inferior
  const dynamicHeight = headerHeight + (allUsers.length * userItemHeight) + padding;

  // Calcular posicionamento dos handles alinhados com os usuários
  const calculateHandlePosition = (index) => {
    const usersStartY = headerHeight + 12; // início dos usuários
    const userCenterY = usersStartY + (index * userItemHeight) + 14; // centro do item
    return userCenterY;
  };

  // Use data.label if available (from header editing), otherwise use default title
  const displayTitle = data?.label ? fixEncoding(data.label) : 'Carteira';

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Handle de entrada (left) */}
      <Handle
        type="target"
        position={Position.Left}
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          left: -12
        }}
        isConnectable={isConnectable}
      />

      {/* Cabeçalho do nó */}
      <Box className={classes.nodeHeader}>
        <AccountBalanceWallet className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {displayTitle}
        </Typography>
      </Box>

      {/* Corpo do nó com usuários */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Usuários configurados
        </Typography>
        
        <Box className={classes.usersContainer}>
          {allUsers.map((user, index) => (
            <Box key={index} className={classes.userItem}>
              <code className={classes.userCode}>
                {user.label}
              </code>
            </Box>
          ))}
        </Box>
      </Box>

      {/* Handles de saída (right) - um para cada usuário */}
      {allUsers.map((user, index) => {
        const handleTop = calculateHandlePosition(index);
        return (
          <Handle
            key={`source-${index}`}
            type="source"
            position={Position.Right}
            id={user.type === 'fallback' ? 'fallback' : `user_${user.index}`}
            className={classes.handleSource}
            style={{ 
              width: 10,
              height: 10,
              backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
              border: `3px solid ${nodeColor}`,
              top: `${handleTop}px`,
              right: -12
            }}
            isConnectable={isConnectable}
          />
        );
      })}
    </div>
  );
});

CarteiraNode.displayName = 'CarteiraNode';

export default CarteiraNode;

