import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { ConfirmationNumber } from '@material-ui/icons';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('ticket');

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
    padding: theme.spacing(1.5),
    minHeight: 40,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.05)' 
      : '#f5f5f5',
    borderRadius: '0 0 10px 10px',
    border: `1px solid ${theme.palette.divider}`,
    textAlign: 'center'
  },
  infoText: {
    fontSize: 14,
    color: theme.palette.text.primary,
    lineHeight: 1.4,
    marginBottom: theme.spacing(0.5)
  },
  secondaryText: {
    fontSize: 12,
    color: theme.palette.text.secondary,
    lineHeight: 1.4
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

const TicketNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

  console.log('=== TICKET NODE RENDER DEBUG ===');
  console.log('Full data object:', data);
  console.log('data.queue:', data.queue);
  console.log('data.user:', data.user);
  console.log('data.queueId:', data.queueId);
  console.log('data.userId:', data.userId);

  const { label, queueId, userId, queue, user } = data;

  return (
    <Paper className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}>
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
      
      <Box className={classes.nodeHeader}>
        <ConfirmationNumber className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label || 'Transferir Ticket'}
        </Typography>
      </Box>

      <Box className={classes.nodeBody}>
        {(queue || queueId) && (
          <Typography className={classes.infoText}>
            <strong>Fila:</strong> {queue?.name || queue || `ID: ${queueId}`}
          </Typography>
        )}

        {(user || userId) && (
          <Typography className={classes.secondaryText}>
            <strong>Usuário:</strong> {user?.name || user || `ID: ${userId}`}
          </Typography>
        )}

        {!queue && !queueId && !user && !userId && (
          <Typography className={classes.secondaryText}>
            Nenhuma configuração definida
          </Typography>
        )}
      </Box>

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

export default TicketNode;
