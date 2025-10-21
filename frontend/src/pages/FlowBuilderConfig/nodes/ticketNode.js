import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { ConfirmationNumber } from '@material-ui/icons';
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
    padding: theme.spacing(1.5),
    minHeight: 40,
    backgroundColor: '#f5f5f5',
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
        className={`${classes.handle} ${classes.handleTarget}`}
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
        className={`${classes.handle} ${classes.handleSource}`}
      />
    </Paper>
  );
};

export default TicketNode;
