import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box } from '@material-ui/core';
import { RocketLaunch } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('start');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 180,
    minHeight: 60,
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
    minHeight: 30,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    textAlign: 'center',
    fontWeight: 500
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
  }
}));

const StartNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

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

export default StartNode;