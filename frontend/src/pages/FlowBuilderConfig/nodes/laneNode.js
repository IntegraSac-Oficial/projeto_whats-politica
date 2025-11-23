import React, { memo, useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { 
  Card, 
  CardContent, 
  Typography, 
  Box, 
  Chip,
  IconButton,
  Tooltip
} from '@material-ui/core';
import { 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  SwapHoriz
} from '@material-ui/icons';
import { getNodeColorByCategory } from '../types';
import api from '../../../services/api';
import { toast } from 'react-toastify';

const nodeColor = getNodeColorByCategory('lane');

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
  nodeCard: {
    minWidth: 200,
    maxWidth: 250,
    border: `2px solid ${nodeColor}`,
    borderRadius: 8,
    boxShadow: `0 2px 8px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    position: 'relative',
    background: theme.palette.type === 'dark' ? '#1e1e1e' : '#fff',
    overflow: 'visible',
    '&:hover': {
      boxShadow: `0 4px 16px ${nodeColor}40`,
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 2px ${nodeColor}50`,
    }
  },
  nodeHeader: {
    background: nodeColor,
    color: '#fff',
    padding: '8px 12px',
    borderRadius: '6px 6px 0 0',
  },
  nodeContent: {
    padding: '12px',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : 'inherit',
  },
  nodeTitle: {
    fontWeight: 600,
    fontSize: '0.875rem',
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  actionButtons: {
    position: 'absolute',
    top: 4,
    right: 4,
    display: 'flex',
    gap: 2,
    opacity: 0,
    transition: 'opacity 0.2s ease',
    '$nodeCard:hover &': {
      opacity: 1,
    }
  },
  actionButton: {
    width: 24,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 1)',
    }
  },
  laneInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  laneChip: {
    fontSize: '0.75rem',
    height: 24,
    fontWeight: 500,
  },
  handle: {
    width: 10,
    height: 10,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : '#fff'}`,
    backgroundColor: nodeColor,
  }
}));

const LaneNode = ({ data, selected, id }) => {
  const classes = useStyles();
  const theme = useTheme();
  const [laneInfo, setLaneInfo] = useState(null);

  useEffect(() => {
    if (data?.laneId && data.laneId !== 'default') {
      loadLaneInfo();
    } else if (data?.laneId === 'default') {
      setLaneInfo({ name: 'Em aberto (Padrão)', color: '#666' });
    }
  }, [data?.laneId]);

  const loadLaneInfo = async () => {
    try {
      const { data: response } = await api.get('/tag/kanban/');
      const lane = response.lista.find(l => l.id === data.laneId);
      if (lane) {
        setLaneInfo(lane);
      }
    } catch (err) {
      console.error('Erro ao carregar informações da lane:', err);
    }
  };

  const handleEdit = () => {
    if (data?.onEdit) {
      data.onEdit(id, data);
    }
  };

  const handleDelete = () => {
    if (data?.onDelete) {
      data.onDelete(id);
    }
  };

  // Use data.label if available (from header editing), otherwise use default title
  const displayTitle = data?.label ? fixEncoding(data.label) : 'Lane';

  return (
    <Card className={`${classes.nodeCard} ${selected ? 'selected' : ''}`}>
      <Handle
        type="target"
        position={Position.Top}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />
      
      {!(data?.onUpdateLabel || data?.onDelete || data?.onDuplicate) && (
        <div className={classes.actionButtons}>
          <Tooltip title="Editar">
            <IconButton
              size="small"
              className={classes.actionButton}
              onClick={handleEdit}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir">
            <IconButton
              size="small"
              className={classes.actionButton}
              onClick={handleDelete}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>
      )}

      <div className={classes.nodeHeader}>
        <Typography className={classes.nodeTitle}>
          <SwapHoriz fontSize="small" />
          {displayTitle}
        </Typography>
      </div>

      <div className={classes.nodeContent}>
        <div className={classes.laneInfo}>
          <Typography 
            variant="body2" 
            style={{ 
              color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : 'inherit' 
            }}
          >
            Método: {data?.method || 'move'}
          </Typography>
          
          {laneInfo && (
            <Chip
              label={laneInfo.name}
              size="small"
              className={classes.laneChip}
              style={{ 
                backgroundColor: theme.palette.type === 'dark' 
                  ? laneInfo.color + '30' 
                  : laneInfo.color + '20',
                color: laneInfo.color,
                border: `1px solid ${laneInfo.color}40`
              }}
            />
          )}
          
          {!laneInfo && data?.laneId && (
            <Typography 
              variant="caption" 
              style={{ 
                color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : 'inherit' 
              }}
            >
              Carregando...
            </Typography>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Card>
  );
};

export default memo(LaneNode);
