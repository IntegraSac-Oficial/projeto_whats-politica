import React from 'react';
import { makeStyles } from '@material-ui/core/styles';
import {
  DndContext,
  DragOverlay,
  pointerWithin,
  rectIntersection,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  defaultDropAnimationSideEffects,
  MeasuringStrategy
} from '@dnd-kit/core';
import {
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import PipelineColumn from './PipelineColumn';
import PipelineCard from './PipelineCard';
import { restrictToWindowEdges } from '@dnd-kit/modifiers';
import { alpha } from '@material-ui/core/styles';

const useStyles = makeStyles(theme => ({
  board: {
    display: 'flex',
    overflowX: 'auto',
    overflowY: 'hidden',
    ...theme.scrollbarStyles,
    padding: theme.spacing(1),
    gap: theme.spacing(1.5),
    height: '100%',
    alignItems: 'flex-start',
    width: '100%',
  },
  dragOverlay: {
    boxShadow: '0 5px 15px rgba(0, 0, 0, 0.25)',
    background: alpha(theme.palette.background.paper, 0.9),
    cursor: 'grabbing',
    zIndex: 1000,
    borderRadius: 12,
    opacity: 0.9,
  },
}));

const dropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: '0.5',
      },
    },
  }),
};

const PipelineBoard = ({ 
  lanes, 
  onCardMove, 
  onOpenNewOpportunityModal,
  onOpenOpportunityModal,
  onDeleteOpportunity 
}) => {
  const classes = useStyles();
  const [activeId, setActiveId] = React.useState(null);
  const [activeOpportunity, setActiveOpportunity] = React.useState(null);
  const [clonedLanes, setClonedLanes] = React.useState(lanes);
  const [currentLaneId, setCurrentLaneId] = React.useState(null);

  React.useEffect(() => {
    setClonedLanes(lanes);
  }, [lanes]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
        delay: 50,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const findLaneOfCard = React.useCallback((cardId) => {
    return clonedLanes.find(lane =>
      lane.cards.some(card => card.id.toString() === cardId)
    );
  }, [clonedLanes]);

  const collisionDetectionStrategy = React.useCallback((args) => {
    const pointerIntersections = pointerWithin(args);

    if (pointerIntersections.length > 0) {
      const laneId = pointerIntersections[0].id;

      const intersections = rectIntersection({
        ...args,
        droppableContainers: args.droppableContainers.filter(
          container => container.id === laneId ||
            container.data.current?.sortable?.containerId === laneId
        )
      });

      if (intersections.length === 0) {
        const lane = clonedLanes.find(l => l.id === laneId);
        if (lane && lane.cards.length > 0) {
          const firstCardId = lane.cards[0].id.toString();
          const lastCardId = lane.cards[lane.cards.length - 1].id.toString();

          const firstCardContainer = args.droppableContainers.find(c => c.id === firstCardId);
          const lastCardContainer = args.droppableContainers.find(c => c.id === lastCardId);

          if (firstCardContainer && lastCardContainer) {
            const { top: firstTop } = firstCardContainer.rect.current || {};
            const { bottom: lastBottom } = lastCardContainer.rect.current || {};
            const { y: pointerY } = args.pointerCoordinates || {};

            if (firstTop !== undefined && lastBottom !== undefined && pointerY !== undefined) {
              if (Math.abs(pointerY - firstTop) < Math.abs(pointerY - lastBottom)) {
                return [{ id: firstCardId }];
              } else {
                return [{ id: lastCardId }];
              }
            }
          }
        }
      }

      return intersections;
    }

    return rectIntersection(args);
  }, [clonedLanes]);

  const handleDragStart = React.useCallback((event) => {
    const { active } = event;
    setActiveId(active.id);

    const lane = findLaneOfCard(active.id);
    if (lane) {
      const opportunity = lane.cards.find(c => c.id.toString() === active.id);
      setActiveOpportunity(opportunity);
      setCurrentLaneId(lane.id);
    }
  }, [findLaneOfCard]);

  const handleDragOver = React.useCallback((event) => {
    const { active, over } = event;

    if (!over) return;

    const activeContainer = findLaneOfCard(active.id)?.id;
    const overContainer = over.data?.current?.sortable?.containerId || over.id;

    if (activeContainer !== overContainer) {
      setCurrentLaneId(overContainer);
    }
  }, [findLaneOfCard]);

  const handleDragEnd = React.useCallback((event) => {
    const { active, over } = event;

    if (!over) {
      setActiveId(null);
      setActiveOpportunity(null);
      setCurrentLaneId(null);
      return;
    }

    if (active.id !== over.id) {
      const activeContainer = findLaneOfCard(active.id)?.id;
      const overContainer = over.data?.current?.sortable?.containerId || over.id;

      if (activeContainer !== overContainer) {
        // Passar a oportunidade completa para o handler
        const opportunity = activeOpportunity || clonedLanes
          .flatMap(lane => lane.cards)
          .find(card => card.id.toString() === active.id);
        onCardMove(active.id, overContainer, opportunity);
      }
    }

    setActiveId(null);
    setActiveOpportunity(null);
    setCurrentLaneId(null);
  }, [findLaneOfCard, onCardMove, activeOpportunity, clonedLanes]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetectionStrategy}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      modifiers={[restrictToWindowEdges]}
      measuring={{
        droppable: {
          strategy: MeasuringStrategy.Always,
        },
      }}
    >
      <div className={classes.board}>
        {clonedLanes.map(lane => (
          <PipelineColumn
            key={lane.id}
            id={lane.id}
            title={lane.title}
            opportunities={lane.cards}
            color={lane.color}
            totalValue={lane.totalValue}
            leadCount={lane.leadCount}
            onOpenNewOpportunityModal={onOpenNewOpportunityModal}
            onOpenOpportunityModal={onOpenOpportunityModal}
            onDeleteOpportunity={onDeleteOpportunity}
            isActive={currentLaneId === lane.id}
          />
        ))}
      </div>
      <DragOverlay
        className={classes.dragOverlay}
        dropAnimation={dropAnimation}
      >
        {activeId && activeOpportunity ? (
          <PipelineCard
            opportunity={activeOpportunity}
            id={activeId}
            isDragging={true}
            onOpenOpportunityModal={onOpenOpportunityModal}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
};

export default React.memo(PipelineBoard);

