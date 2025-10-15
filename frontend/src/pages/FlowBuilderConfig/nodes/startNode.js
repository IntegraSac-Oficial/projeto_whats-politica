import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { RocketLaunch } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 180,
    minHeight: 60,
    border: '2px solid #4CAF50',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(76, 175, 80, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(76, 175, 80, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#2E7D32',
      boxShadow: '0 0 0 3px rgba(76, 175, 80, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#4CAF50',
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
    minHeight: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  nodeLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontWeight: 500
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: '#4CAF50',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#2E7D32'
    }
  }
}));

const StartNode = ({ data, selected }) => {
  const classes = useStyles();

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <RocketLaunch className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          Início
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Ponto de entrada do fluxo'}
        </Typography>
      </Box>

      {/* Handle de saída (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handle}
        style={{ bottom: -6 }}
      />
    </Paper>
  );
};

export default StartNode;