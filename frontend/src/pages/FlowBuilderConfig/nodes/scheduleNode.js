import React from 'react';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { Event, Schedule } from '@material-ui/icons';
import { Handle, Position } from 'reactflow';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #795548 0%, #5D4037 100%)',
    border: '2px solid #8D6E63',
    borderRadius: 12,
    padding: theme.spacing(2),
    minWidth: 200,
    minHeight: 80,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
    transition: 'all 0.3s ease',
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
      borderColor: '#A1887F',
    },
  },
  nodeIcon: {
    fontSize: 24,
    color: '#FFF',
    marginBottom: theme.spacing(1),
  },
  nodeTitle: {
    color: '#FFF',
    fontWeight: 600,
    fontSize: '14px',
    textAlign: 'center',
    marginBottom: theme.spacing(0.5),
  },
  nodeSubtitle: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: '12px',
    textAlign: 'center',
    marginBottom: theme.spacing(1),
  },
  scheduleInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.spacing(0.5),
  },
  scheduleChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#FFF',
    fontSize: '10px',
    height: 20,
    '& .MuiChip-label': {
      padding: '0 6px',
    },
  },
  handle: {
    width: 12,
    height: 12,
    border: '2px solid #8D6E63',
    backgroundColor: '#FFF',
  },
}));

const ScheduleNode = ({ data, selected }) => {
  const classes = useStyles();

  const getScheduleDisplay = () => {
    if (!data?.data) return 'Não configurado';

    const { scheduleAt, days, daysOfWeek } = data.data;
    
    if (days !== undefined) {
      return `A cada ${days} dia${days > 1 ? 's' : ''} às ${scheduleAt || '12:00'}`;
    }
    
    if (daysOfWeek && daysOfWeek.length > 0) {
      const dayNames = {
        0: 'Dom', 1: 'Seg', 2: 'Ter', 3: 'Qua', 
        4: 'Qui', 5: 'Sex', 6: 'Sáb'
      };
      const selectedDays = daysOfWeek.map(day => dayNames[day]).join(', ');
      return `${selectedDays} às ${scheduleAt || '12:00'}`;
    }

    return 'Configuração inválida';
  };

  return (
    <Box 
      className={classes.nodeContainer}
      style={{
        borderColor: selected ? '#A1887F' : '#8D6E63',
        transform: selected ? 'translateY(-2px)' : 'none',
        boxShadow: selected 
          ? '0 6px 20px rgba(0,0,0,0.25)' 
          : '0 4px 12px rgba(0,0,0,0.15)',
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handle}
        style={{ top: -6 }}
      />
      
      <Event className={classes.nodeIcon} />
      
      <Typography className={classes.nodeTitle}>
        {data?.name || 'Agendamento'}
      </Typography>
      
      <Typography className={classes.nodeSubtitle}>
        Agendamento de ações
      </Typography>

      <Box className={classes.scheduleInfo}>
        <Chip
          label={getScheduleDisplay()}
          className={classes.scheduleChip}
          size="small"
          icon={<Schedule style={{ color: '#FFF', fontSize: 14 }} />}
        />
      </Box>

      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handle}
        style={{ bottom: -6 }}
      />
    </Box>
  );
};

export default ScheduleNode;