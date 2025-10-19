import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { ConfirmationNumber } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: '2px solid #FF9800',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(255, 152, 0, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(255, 152, 0, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#E65100',
      boxShadow: '0 0 0 3px rgba(255, 152, 0, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#FF9800',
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
    color: '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  actionChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: '#FFF3E0',
    color: '#E65100',
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#FF9800',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#E65100'
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const TicketNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    name = 'Sistema de Tickets',
    action = 'create',
    title = '',
    department = '',
    priority = 'medium'
  } = data;

  const getActionLabel = (action) => {
    const labels = {
      create: 'CRIAR',
      update: 'ATUALIZAR',
      close: 'FECHAR',
      assign: 'ATRIBUIR'
    };
    return labels[action] || 'AÇÃO';
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <ConfirmationNumber className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {name}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getActionLabel(action)}
          className={classes.actionChip}
          size="small"
        />
        
        {title && (
          <Typography className={classes.infoText}>
            <strong>Título:</strong> {title.length > 25 ? `${title.substring(0, 25)}...` : title}
          </Typography>
        )}
        
        {department && (
          <Typography className={classes.infoText}>
            <strong>Departamento:</strong> {department}
          </Typography>
        )}

        {!title && !department && (
          <Typography className={classes.infoText} style={{ fontStyle: 'italic' }}>
            Clique para configurar
          </Typography>
        )}
      </Box>

      {/* Handles */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTarget}`}
      />

      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </Paper>
  );
};

export default TicketNode;
