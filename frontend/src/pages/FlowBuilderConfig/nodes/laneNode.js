import React, { memo, useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { makeStyles } from '@material-ui/core/styles';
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
import api from '../../../services/api';
import { toast } from 'react-toastify';

const useStyles = makeStyles((theme) => ({
  nodeCard: {
    minWidth: 200,
    maxWidth: 250,
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
    transition: 'all 0.2s ease',
    position: 'relative',
    background: '#fff',
    '&:hover': {
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.15)',
    },
    '&.selected': {
      borderColor: theme.palette.primary.main,
      boxShadow: `0 0 0 2px ${theme.palette.primary.main}40`,
    }
  },
  nodeHeader: {
    background: theme.palette.primary.main,
    color: '#fff',
    padding: '8px 12px',
    borderRadius: '6px 6px 0 0',
  },
  nodeContent: {
    padding: '12px',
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
    border: '2px solid #fff',
    backgroundColor: theme.palette.primary.main,
  }
}));

const LaneNode = ({ data, selected, id }) => {
  const classes = useStyles();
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

  return (
    <Card className={`${classes.nodeCard} ${selected ? 'selected' : ''}`}>
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handle}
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
          Lane
        </Typography>
      </div>

      <div className={classes.nodeContent}>
        <div className={classes.laneInfo}>
          <Typography variant="body2" color="textSecondary">
            Método: {data?.method || 'move'}
          </Typography>
          
          {laneInfo && (
            <Chip
              label={laneInfo.name}
              size="small"
              className={classes.laneChip}
              style={{ 
                backgroundColor: laneInfo.color + '20',
                color: laneInfo.color,
                border: `1px solid ${laneInfo.color}40`
              }}
            />
          )}
          
          {!laneInfo && data?.laneId && (
            <Typography variant="caption" color="textSecondary">
              Carregando...
            </Typography>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handle}
      />
    </Card>
  );
};

export default memo(LaneNode);
