import React, { useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { LocalOffer } from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';
import api from '../../../services/api';
import { toast } from 'react-toastify';

const nodeColor = getNodeColorByCategory('tag');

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
  actionChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  tagChip: {
    fontSize: 9,
    height: 18,
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    margin: '2px',
    '& .MuiChip-label': {
      padding: '0 4px'
    }
  },
  tagsContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(0.5),
    marginTop: theme.spacing(0.5)
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    fontStyle: 'italic'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : 'white'}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const TagNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();
  const [allTags, setAllTags] = useState([]);
  
  const {
    label = 'Tag',
    method = 'add',
    tagIds = [],
    // Manter compatibilidade com dados antigos
    action,
    tags = [],
    tagNames = ''
  } = data;

  // Usar method se disponível, senão usar action para compatibilidade
  const currentAction = method || action || 'add';

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    try {
      const { data } = await api.get(`/tags/list`, { params: { kanban: 0 } });
      setAllTags(data);
    } catch (err) {
      console.error('Erro ao carregar tags de atendimento:', err);
    }
  };

  const getActionLabel = (action) => {
    const labels = {
      add: 'Adicionar',
      remove: 'Remover',
      replace: 'Substituir',
      clear: 'Limpar'
    };
    return labels[action] || action;
  };

  const getTagsToDisplay = () => {
    // Priorizar tagIds (novo formato)
    if (tagIds && tagIds.length > 0 && allTags.length > 0) {
      return allTags
        .filter(tag => tagIds.includes(tag.id))
        .map(tag => tag.name);
    }
    
    // Fallback para formato antigo
    if (tags && tags.length > 0) {
      return tags;
    }
    if (tagNames) {
      return tagNames.split(',').map(tag => tag.trim()).filter(tag => tag);
    }
    return [];
  };

  const tagsToShow = getTagsToDisplay();

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <LocalOffer className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getActionLabel(currentAction)}
          className={classes.actionChip}
          size="small"
        />
        
        {tagsToShow.length > 0 ? (
          <Box className={classes.tagsContainer}>
            {tagsToShow.slice(0, 3).map((tag, index) => (
              <Chip
                key={index}
                label={tag}
                className={classes.tagChip}
                size="small"
              />
            ))}
            {tagsToShow.length > 3 && (
              <Chip
                label={`+${tagsToShow.length - 3}`}
                className={classes.tagChip}
                size="small"
              />
            )}
          </Box>
        ) : (
          <Typography className={classes.infoText}>
            Nenhuma tag configurada
          </Typography>
        )}

        <Typography className={classes.nodeLabel} style={{ marginTop: 8 }}>
          Alvo: Contato Atual
        </Typography>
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

export default TagNode;
