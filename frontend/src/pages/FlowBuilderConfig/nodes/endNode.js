import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { Stop } from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 180,
    minHeight: 60,
    border: '2px solid #F44336',
    borderRadius: 12,
    backgroundColor: '#ffffff',
    boxShadow: '0 4px 12px rgba(244, 67, 54, 0.15)',
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(244, 67, 54, 0.25)',
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: '#C62828',
      boxShadow: '0 0 0 3px rgba(244, 67, 54, 0.3)'
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: '#F44336',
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
    backgroundColor: '#F44336',
    border: '2px solid white',
    '&:hover': {
      backgroundColor: '#C62828'
    }
  }
}));

const EndNode = ({ data, selected }) => {
  const classes = useStyles();

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Stop className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          Fim
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          {data?.label || 'Final do fluxo'}
        </Typography>
      </Box>

      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handle}
        style={{ top: -6 }}
      />
    </Paper>
  );
};

export default EndNode;