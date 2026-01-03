import React, { useRef, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Avatar,
  Typography,
  Paper,
  Box,
  Chip,
  IconButton,
  Tooltip,
} from "@material-ui/core";
import DeleteIcon from "@material-ui/icons/Delete";
import AttachMoneyIcon from "@material-ui/icons/AttachMoney";
import ShoppingCartIcon from "@material-ui/icons/ShoppingCart";
import { format, parseISO } from "date-fns";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { alpha } from "@material-ui/core/styles";
import { resolveContactAvatar } from "../../utils/avatar";

const useStyles = makeStyles((theme) => ({
  card: (props) => ({
    padding: theme.spacing(1),
    background: props.isDragging
      ? alpha(theme.palette.background.paper, 0.8)
      : theme.palette.background.paper,
    borderRadius: 12,
    marginBottom: theme.spacing(1),
    cursor: "grab",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    transition: "all 0.2s ease",
    transform: props.isDragging ? "scale(1.05)" : "scale(1)",
    boxShadow: props.isDragging
      ? `0 8px 16px ${alpha(theme.palette.primary.main, 0.2)}`
      : "none",
    "&:hover": {
      transform: "translateY(-2px)",
      boxShadow: `0 4px 8px ${alpha(theme.palette.common.black, 0.1)}`,
    },
    "&:active": {
      cursor: "grabbing",
    },
    maxWidth: "100%",
    overflow: "hidden",
    touchAction: "pan-y",
  }),
  cardContent: {
    position: "relative",
    zIndex: 0,
  },
  header: {
    display: "flex",
    alignItems: "center",
    marginBottom: theme.spacing(0.5),
    justifyContent: "space-between",
  },
  leftHeader: {
    display: "flex",
    alignItems: "center",
    overflow: "hidden",
    flexGrow: 1,
    marginRight: theme.spacing(0.5),
  },
  avatar: {
    marginRight: theme.spacing(0.5),
    width: theme.spacing(3),
    height: theme.spacing(3),
    border: `1px solid ${theme.palette.primary.main}`,
  },
  cardTitle: {
    fontSize: "0.85rem",
    fontWeight: "bold",
    color: theme.palette.text.primary,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  opportunityId: {
    fontSize: "0.7rem",
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    backgroundColor: alpha(theme.palette.primary.main, 0.1),
    padding: theme.spacing(0.25, 0.75),
    borderRadius: 12,
    height: 20,
  },
  valueRow: {
    display: "flex",
    alignItems: "center",
    marginBottom: theme.spacing(0.5),
  },
  valueChip: {
    backgroundColor: alpha(theme.palette.success.main, 0.1),
    color: theme.palette.success.main,
    fontWeight: "bold",
    height: 20,
    fontSize: "0.7rem",
  },
  moneyIcon: {
    height: 14,
    width: 14,
    marginRight: theme.spacing(0.25),
    color: theme.palette.success.main,
  },
  description: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(0.5),
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    "-webkit-line-clamp": 2,
    "-webkit-box-orient": "vertical",
    wordBreak: "break-word",
  },
  footer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "auto",
    paddingTop: theme.spacing(0.5),
  },
  footerLeft: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
  },
  dateText: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
  },
  probabilityChip: {
    fontSize: "0.65rem",
    height: 18,
    backgroundColor: alpha(theme.palette.info.main, 0.1),
    color: theme.palette.info.main,
  },
  priorityChip: {
    fontSize: "0.65rem",
    height: 18,
  },
  priorityHigh: {
    backgroundColor: alpha(theme.palette.error.main, 0.1),
    color: theme.palette.error.main,
  },
  priorityMedium: {
    backgroundColor: alpha(theme.palette.warning.main, 0.1),
    color: theme.palette.warning.main,
  },
  priorityLow: {
    backgroundColor: alpha(theme.palette.info.main, 0.1),
    color: theme.palette.info.main,
  },
  deleteButton: {
    padding: theme.spacing(0.25),
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: alpha(theme.palette.error.main, 0.1),
    },
  },
  dropIndicator: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: theme.palette.primary.main,
    opacity: 0,
    zIndex: 10,
    transition: "opacity 0.2s ease",
    "&.top": {
      top: -1,
    },
    "&.bottom": {
      bottom: -1,
    },
    "&.active": {
      opacity: 1,
    },
  },
}));

const PipelineCard = ({
  id,
  opportunity,
  index,
  onOpenOpportunityModal,
  onDeleteOpportunity,
  isDragging = false,
  containerId,
}) => {
  const {
    attributes,
    listeners: originalListeners,
    setNodeRef,
    transform,
    transition,
    over,
  } = useSortable({
    id,
    data: {
      index,
      containerId,
    },
  });

  const listeners = React.useMemo(() => {
    const wrappedListeners = {};

    for (const eventName in originalListeners) {
      const originalHandler = originalListeners[eventName];
      wrappedListeners[eventName] = (e) => {
        if (
          e.target.closest("button") ||
          e.target.closest(".MuiIconButton-root") ||
          e.target.closest(".MuiChip-root")
        ) {
          return;
        }
        return originalHandler(e);
      };
    }

    return wrappedListeners;
  }, [originalListeners]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const classes = useStyles({ isDragging });
  const cardRef = useRef(null);
  const [showTopIndicator, setShowTopIndicator] = React.useState(false);
  const [showBottomIndicator, setShowBottomIndicator] = React.useState(false);

  useEffect(() => {
    if (!over || !cardRef.current) {
      setShowTopIndicator(false);
      setShowBottomIndicator(false);
      return;
    }

    const { id: overId } = over;

    if (overId === id) {
      if (over.rect && over.rect.current) {
        const rect = cardRef.current.getBoundingClientRect();
        const mouseY = over.rect.current.top;
        const threshold = rect.height * 0.3;
        const isTopHalf = mouseY < rect.top + threshold;
        const isBottomHalf = mouseY > rect.bottom - threshold;

        setShowTopIndicator(isTopHalf);
        setShowBottomIndicator(isBottomHalf && !isTopHalf);
      } else {
        setShowTopIndicator(false);
        setShowBottomIndicator(false);
      }
    } else {
      setShowTopIndicator(false);
      setShowBottomIndicator(false);
    }
  }, [over, id]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value || 0);
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'high':
        return classes.priorityHigh;
      case 'medium':
        return classes.priorityMedium;
      case 'low':
        return classes.priorityLow;
      default:
        return classes.priorityMedium;
    }
  };

  const handleClick = (e) => {
    e.stopPropagation();
    if (onOpenOpportunityModal) {
      onOpenOpportunityModal(opportunity);
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (onDeleteOpportunity && window.confirm("Tem certeza que deseja excluir esta oportunidade?")) {
      onDeleteOpportunity(opportunity.id);
    }
  };

  const contactName = opportunity.contact?.name || "Sem contato";
  const contactAvatar = resolveContactAvatar(opportunity.contact);

  return (
    <Paper
      className={classes.card}
      ref={(node) => {
        setNodeRef(node);
        cardRef.current = node;
      }}
      style={style}
      {...attributes}
      {...listeners}
      onClick={handleClick}
    >
      <div
        className={`${classes.dropIndicator} top ${
          showTopIndicator ? "active" : ""
        }`}
      />
      <div
        className={`${classes.dropIndicator} bottom ${
          showBottomIndicator ? "active" : ""
        }`}
      />

      <div className={classes.cardContent}>
        <div className={classes.header}>
          <div className={classes.leftHeader}>
            <Avatar
              src={contactAvatar}
              className={classes.avatar}
            >
              {contactName.charAt(0).toUpperCase()}
            </Avatar>
            <Tooltip title={contactName}>
              <Typography className={classes.cardTitle}>
                {contactName.substring(0, 15)}
              </Typography>
            </Tooltip>
          </div>
          <Chip
            label={`#${opportunity.id}`}
            size="small"
            className={classes.opportunityId}
          />
        </div>

        <Box display="flex" alignItems="center" gap={1} mb={1}>
          <Typography variant="body2" className={classes.cardTitle} style={{ flex: 1 }}>
            {opportunity.title}
          </Typography>
          <Box display="flex" gap={0.5}>
            {opportunity.source === "ticket" && (
              <Tooltip title="Criado a partir de um ticket">
                <Chip
                  label="Ticket"
                  size="small"
                  style={{
                    backgroundColor: alpha("#2196F3", 0.1),
                    color: "#2196F3",
                    fontSize: "0.65rem",
                    height: 20,
                  }}
                />
              </Tooltip>
            )}
            {opportunity.source === "catalog" && (
              <Tooltip title="Criado a partir do catálogo">
                <Chip
                  label="Catálogo"
                  size="small"
                  style={{
                    backgroundColor: alpha("#9C27B0", 0.1),
                    color: "#9C27B0",
                    fontSize: "0.65rem",
                    height: 20,
                  }}
                />
              </Tooltip>
            )}
            {opportunity.orderId && (
              <Tooltip title={`Pedido #${opportunity.order?.orderNumber || opportunity.orderId}`}>
                <Chip
                  icon={<ShoppingCartIcon style={{ fontSize: 14 }} />}
                  label="Pedido"
                  size="small"
                  style={{
                    backgroundColor: alpha("#4CAF50", 0.1),
                    color: "#4CAF50",
                    fontSize: "0.65rem",
                    height: 20,
                  }}
                />
              </Tooltip>
            )}
          </Box>
        </Box>

        {opportunity.value > 0 && (
          <div className={classes.valueRow}>
            <AttachMoneyIcon className={classes.moneyIcon} />
            <Chip
              label={formatCurrency(opportunity.value)}
              size="small"
              className={classes.valueChip}
            />
          </div>
        )}

        {opportunity.description && (
          <Typography className={classes.description}>
            {opportunity.description}
          </Typography>
        )}

        <div className={classes.footer}>
          <div className={classes.footerLeft}>
            {opportunity.expectedCloseDate && (
              <Typography className={classes.dateText}>
                {format(parseISO(opportunity.expectedCloseDate), "dd/MM/yyyy")}
              </Typography>
            )}
            {opportunity.probabilityRate && (
              <Chip
                label={`${opportunity.probabilityRate}%`}
                size="small"
                className={classes.probabilityChip}
              />
            )}
            {opportunity.priority && (
              <Chip
                label={opportunity.priority === 'high' ? 'Alta' : opportunity.priority === 'medium' ? 'Média' : 'Baixa'}
                size="small"
                className={`${classes.priorityChip} ${getPriorityClass(opportunity.priority)}`}
              />
            )}
          </div>
          <Tooltip title="Excluir">
            <IconButton
              size="small"
              className={classes.deleteButton}
              onClick={handleDelete}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>
      </div>
    </Paper>
  );
};

export default PipelineCard;

