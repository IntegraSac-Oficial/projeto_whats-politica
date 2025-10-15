import React, { useRef, useState, useEffect } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { Typography, Paper, Box, Chip, useTheme } from '@material-ui/core';
import { useDroppable } from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import KanbanCard from './KanbanCard';
import { alpha } from '@material-ui/core/styles';

const useStyles = makeStyles(theme => ({
  column: props => ({
    backgroundColor: props.isDraggingOver
      ? alpha(props.color || theme.palette.background.paper, 0.1)
      : alpha(props.color || theme.palette.background.paper, 0.05),
    borderRadius: 12,
    width: 280,
    minWidth: 280,
    maxWidth: 280,
    height: '100%',
    padding: theme.spacing(1.5),
    marginRight: theme.spacing(1),
    display: 'flex',
    flexDirection: 'column',
    flexShrink: 0,
    transition: 'all 0.2s ease',
    border: `1px solid ${alpha(props.color || theme.palette.divider, 0.2)}`,
    boxShadow: props.isDraggingOver
      ? `0 0 10px ${alpha(props.color || theme.palette.primary.main, 0.3)}`
      : 'none',
    overflow: 'hidden',
    transform: props.isActive ? 'scale(1.01)' : 'scale(1)',
  }),
  columnHeader: {
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(0.75),
    borderRadius: 8,
    backgroundColor: props => alpha(props.color || theme.palette.background.default, 0.2),
  },
  columnTitle: {
    fontWeight: 'bold',
    fontSize: '1rem',
    color: props => props.color || theme.palette.text.primary,
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
    marginRight: theme.spacing(1),
  },
  titleContainer: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: theme.spacing(0.5),
  },
  cardList: {
    flexGrow: 1,
    overflowY: 'auto',
    overflowX: 'hidden',
    ...theme.scrollbarStyles,
    padding: theme.spacing(0.5, 0),
    marginRight: -theme.spacing(0.5),
    paddingRight: theme.spacing(0.5),
    position: 'relative',
    maxHeight: 'calc(100% - 80px)',
  },
  totalValue: {
    fontSize: '0.8rem',
    color: theme.palette.text.secondary,
    fontWeight: 500,
  },
  valueChip: {
    backgroundColor: props => alpha(props.color || theme.palette.primary.main, 0.15),
    color: props => props.color || theme.palette.primary.main,
    fontWeight: 'bold',
    marginLeft: theme.spacing(1),
    height: 24,
  },
  ticketCount: {
    fontSize: '0.7rem',
    color: theme.palette.text.secondary,
    backgroundColor: alpha(theme.palette.background.default, 0.6),
    padding: theme.spacing(0.25, 0.75),
    borderRadius: 12,
    marginLeft: theme.spacing(0.5),
    height: 20,
  },
  emptyColumn: {
    padding: theme.spacing(1),
    textAlign: "center",
    color: theme.palette.text.disabled,
    backgroundColor: alpha(theme.palette.background.paper, 0.4),
    borderRadius: 8,
    fontSize: '0.8rem',
  },
  dropIndicator: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: theme.palette.primary.main,
    opacity: 0.8,
    zIndex: 10,
    transition: 'transform 0.2s ease',
  },
  emptyColumnIndicator: {
    position: 'absolute',
    left: theme.spacing(1),
    right: theme.spacing(1),
    height: 3,
    backgroundColor: theme.palette.primary.main,
    opacity: 0,
    zIndex: 10,
    transition: 'opacity 0.2s ease',
    '&.active': {
      opacity: 1,
    }
  },
}));

const KanbanColumn = ({ id, title, tickets, color, updateTicket, isActive }) => {
  const theme = useTheme();
  const { setNodeRef, isOver, over } = useDroppable({
    id: id,
  });

  const classes = useStyles({
    color,
    isDraggingOver: isOver,
    isActive
  });

  const listRef = useRef(null);
  const [showEmptyIndicator, setShowEmptyIndicator] = useState(false);

  useEffect(() => {
    if (!isOver || tickets.length > 0 || !listRef.current) {
      setShowEmptyIndicator(false);
      return;
    }

    setShowEmptyIndicator(true);

    return () => {
      setShowEmptyIndicator(false);
    };
  }, [isOver, tickets.length]);

  const totalValue = React.useMemo(() => {
    return tickets.reduce((acc, ticket) => {
      const customFields = ticket.contact.extraInfo || [];
      const valueField = customFields.find(field => field.name === 'valor');
      const opportunityValue = valueField ? parseFloat(valueField.value) : 0;
      return acc + opportunityValue;
    }, 0);
  }, [tickets]);

  const ticketIds = React.useMemo(() => {
    return tickets.map(ticket => ticket.id.toString());
  }, [tickets]);

  return (
    <Paper
      className={classes.column}
      ref={setNodeRef}
      elevation={isOver ? 4 : 1}
    >
      <Box className={classes.columnHeader}>
        <Box className={classes.titleContainer}>
          <Typography className={classes.columnTitle}>
            {title}
          </Typography>
          <Chip
            size="small"
            label={tickets.length}
            className={classes.ticketCount}
          />
        </Box>
        <Box display="flex" alignItems="center">
          <Typography className={classes.totalValue}>
            Total:
          </Typography>
          <Chip
            size="small"
            label={`R$ ${totalValue.toFixed(2)}`}
            className={classes.valueChip}
          />
        </Box>
      </Box>

      <SortableContext
        id={id}
        items={ticketIds}
        strategy={verticalListSortingStrategy}
      >
        <div className={classes.cardList} ref={listRef}>
          {/* Indicador para coluna vazia */}
          {tickets.length === 0 && (
            <div
              className={`${classes.emptyColumnIndicator} ${showEmptyIndicator ? 'active' : ''}`}
              style={{ top: '50%' }}
            />
          )}

          {tickets.map((ticket, index) => (
            <KanbanCard
              key={ticket.id}
              id={ticket.id.toString()}
              ticket={ticket}
              index={index}
              updateTicket={updateTicket}
              containerId={id}
            />
          ))}
          {tickets.length === 0 && (
            <Typography className={classes.emptyColumn}>
              Arraste tickets para esta coluna
            </Typography>
          )}
        </div>
      </SortableContext>
    </Paper>
  );
};

export default React.memo(KanbanColumn);
