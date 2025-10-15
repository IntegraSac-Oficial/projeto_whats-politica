import React, { useState, useRef, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Avatar,
  Button,
  Tooltip,
  Typography,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Paper,
  Box,
  Chip,
} from "@material-ui/core";
import CloseIcon from "@material-ui/icons/Close";
import AttachMoneyIcon from "@material-ui/icons/AttachMoney";
import MessageIcon from "@material-ui/icons/Message";
import { format, parseISO, isSameDay } from "date-fns";
import { useHistory } from "react-router-dom";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import api from "../../services/api";
import { alpha } from "@material-ui/core/styles";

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
  ticketNumber: {
    fontSize: "0.7rem",
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    backgroundColor: alpha(theme.palette.primary.main, 0.1),
    padding: theme.spacing(0.25, 0.75),
    borderRadius: 12,
    height: 20,
  },
  divider: {
    margin: theme.spacing(0.5, 0),
  },
  lastMessageTime: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    whiteSpace: "nowrap",
    marginTop: 3,
  },
  lastMessageTimeUnread: {
    fontSize: "0.7rem",
    color: theme.palette.success.main,
    fontWeight: "bold",
    whiteSpace: "nowrap",
    marginTop: 3,
  },
  cardDescription: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    flexGrow: 1,
    marginRight: theme.spacing(0.5),
    overflow: "hidden",
    textOverflow: "ellipsis",
    display: "-webkit-box",
    "-webkit-line-clamp": 2,
    "-webkit-box-orient": "vertical",
    wordBreak: "break-word",
    maxWidth: "100%",
  },
  valueRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(0.5),
  },
  descriptionRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: theme.spacing(0.5),
    maxWidth: "100%",
    overflow: "hidden",
  },
  descriptionContainer: {
    display: "flex",
    alignItems: "flex-start",
    overflow: "hidden",
    flexGrow: 1,
    marginRight: theme.spacing(0.5),
  },
  footer: {
    display: "flex",
    alignItems: "center",
    marginTop: "auto",
    paddingTop: theme.spacing(0.5),
    height: 24,
  },
  cardButton: {
    fontSize: "0.7rem",
    padding: theme.spacing(0, 0.75),
    color: theme.palette.common.white,
    backgroundColor: theme.palette.primary.main,
    borderRadius: 20,
    "&:hover": {
      backgroundColor: theme.palette.primary.dark,
    },
    textTransform: "none",
    minWidth: "auto",
    height: 20,
    lineHeight: 1,
  },
  connectionTag: {
    background: theme.palette.grey[800],
    color: theme.palette.common.white,
    padding: theme.spacing(0, 0.75),
    fontWeight: "bold",
    borderRadius: 20,
    fontSize: "0.65rem",
    marginLeft: "auto",
    textTransform: "uppercase",
    height: 20,
  },
  opportunityValue: {
    fontSize: "0.8rem",
    color: theme.palette.primary.main,
    fontWeight: "bold",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    "&:hover": {
      textDecoration: "underline",
    },
  },
  removeValueButton: {
    padding: 0,
    marginLeft: theme.spacing(0.5),
    color: theme.palette.error.main,
    width: 20,
    height: 20,
    "& .MuiSvgIcon-root": {
      fontSize: "0.9rem",
    },
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
    },
  },
  dialogPaper: {
    borderRadius: 12,
  },
  dialogTitle: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    "& .MuiTypography-root": {
      fontWeight: 500,
    },
  },
  dialogButton: {
    borderRadius: 20,
    textTransform: "none",
  },
  messageIcon: {
    fontSize: 14,
    marginTop: 5,
    marginRight: theme.spacing(0.5),
    color: theme.palette.text.secondary,
    flexShrink: 0,
  },
  moneyIcon: {
    height: 14,
    width: 14,
    color:
      theme.palette.type === "dark"
        ? theme.palette.grey[900]
        : theme.palette.common.white,
  },
  valueChip: {
    backgroundColor: alpha(theme.palette.success.main, 0.1),
    color: theme.palette.success.main,
    fontWeight: "bold",
    height: 20,
    fontSize: "0.7rem",
  },
  attributeValueButton: {
    height: 20,
    fontSize: "0.7rem",
    padding: theme.spacing(0, 0.75),
    backgroundColor:
      theme.palette.type === "dark"
        ? alpha(theme.palette.grey[300], 0.9)
        : alpha(theme.palette.grey[700], 0.9),
    color:
      theme.palette.type === "dark"
        ? theme.palette.grey[900]
        : theme.palette.common.white,
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? alpha(theme.palette.grey[400], 0.9)
          : alpha(theme.palette.grey[800], 0.9),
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

const KanbanCard = ({
  id,
  ticket,
  index,
  updateTicket,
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
          e.target.closest(".MuiChip-root") ||
          e.target.tagName === "INPUT"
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
  const history = useHistory();
  const cardRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [newValue, setNewValue] = useState("");
  const [showTopIndicator, setShowTopIndicator] = useState(false);
  const [showBottomIndicator, setShowBottomIndicator] = useState(false);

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

  const handleOpenTicket = (e) => {
    e.stopPropagation();
    history.push(`/tickets/${ticket.uuid}`);
  };

  const lastMessageTimeClass =
    Number(ticket.unreadMessages) > 0
      ? classes.lastMessageTimeUnread
      : classes.lastMessageTime;

  const customFields = ticket.contact.extraInfo || [];
  const valueFieldIndex = customFields.findIndex(
    (field) => field.name === "valor"
  );
  const valueField =
    valueFieldIndex !== -1 ? customFields[valueFieldIndex] : null;
  const opportunityValue = valueField ? parseFloat(valueField.value) : null;

  const handleOpenModal = (e) => {
    e.stopPropagation();
    setNewValue(valueField ? valueField.value.toString() : "");
    setOpen(true);
  };

  const handleCloseModal = () => {
    setOpen(false);
  };

  const updateContactValue = async (contactId, value) => {
    try {
      await api.put(`/contacts/${contactId}`, {
        extraInfo: [{ name: "valor", value: value.toString() }],
      });
    } catch (error) {
      console.error("Erro ao atualizar o valor:", error);
    }
  };

  const removeContactValue = async (e) => {
    e.stopPropagation();
    try {
      await api.put(`/contacts/${ticket.contact.id}`, {
        extraInfo: [],
      });

      if (valueFieldIndex !== -1) {
        customFields.splice(valueFieldIndex, 1);
      }

      updateTicket({ ...ticket });
    } catch (error) {
      console.error("Erro ao remover o valor:", error);
    }
  };

  const handleSaveValue = async () => {
    await updateContactValue(ticket.contact.id, newValue);

    if (valueField) {
      valueField.value = newValue;
    } else {
      if (!ticket.contact.extraInfo) {
        ticket.contact.extraInfo = [];
      }
      ticket.contact.extraInfo.push({ name: "valor", value: newValue });
    }

    updateTicket({ ...ticket });

    setOpen(false);
  };

  const truncateLastMessage = (message) => {
    if (!message) return "Sem mensagens";

    const withoutUrls = message.replace(/https?:\/\/[^\s]+/g, "[link]");

    return withoutUrls.length > 40
      ? `${withoutUrls.substring(0, 40)}...`
      : withoutUrls;
  };

  return (
    <>
      <Paper
        className={classes.card}
        ref={(node) => {
          setNodeRef(node);
          cardRef.current = node;
        }}
        style={style}
        {...attributes}
        {...listeners}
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
                src={require("../../utils/avatar").resolveContactAvatar(
                  ticket.contact
                )}
                className={classes.avatar}
              />
              <Tooltip title={ticket.contact.name || ""}>
                <Typography className={classes.cardTitle}>
                  {ticket.contact.name?.substring(0, 15) || " "}
                </Typography>
              </Tooltip>
            </div>
            <Chip
              label={`#${ticket.id}`}
              size="small"
              className={classes.ticketNumber}
            />
          </div>

          <div className={classes.valueRow}>
            {opportunityValue !== null ? (
              <Box display="flex" alignItems="center" width="100%">
                <Tooltip title="Editar valor">
                  <Box
                    className={classes.opportunityValue}
                    onClick={handleOpenModal}
                    display="flex"
                    alignItems="center"
                    flexGrow={1}
                  >
                    <AttachMoneyIcon className={classes.moneyIcon} />
                    <Chip
                      label={`R$ ${opportunityValue.toFixed(2)}`}
                      size="small"
                      className={classes.valueChip}
                    />
                  </Box>
                </Tooltip>
                <Tooltip title="Remover valor">
                  <IconButton
                    className={classes.removeValueButton}
                    onClick={removeContactValue}
                    size="small"
                  >
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>
            ) : (
              <Button
                size="small"
                startIcon={<AttachMoneyIcon className={classes.moneyIcon} />}
                onClick={handleOpenModal}
                color="primary"
                className={`${classes.cardButton} ${classes.attributeValueButton}`}
              >
                Atribuir Valor
              </Button>
            )}
          </div>

          <Divider className={classes.divider} />

          <div className={classes.descriptionRow}>
            <div className={classes.descriptionContainer}>
              <MessageIcon className={classes.messageIcon} />
              <Tooltip title={ticket.lastMessage || ""}>
                <Typography className={classes.cardDescription}>
                  {truncateLastMessage(ticket.lastMessage)}
                </Typography>
              </Tooltip>
            </div>
            <Typography className={lastMessageTimeClass}>
              {isSameDay(parseISO(ticket.updatedAt), new Date())
                ? format(parseISO(ticket.updatedAt), "HH:mm")
                : format(parseISO(ticket.updatedAt), "dd/MM")}
            </Typography>
          </div>

          <div className={classes.footer}>
            <Button
              size="small"
              className={classes.cardButton}
              onClick={handleOpenTicket}
            >
              Ver Ticket
            </Button>
            {ticket.user && (
              <Chip
                label={ticket.user.name.substring(0, 10).toUpperCase()}
                size="small"
                className={classes.connectionTag}
              />
            )}
          </div>
        </div>
      </Paper>

      <Dialog
        open={open}
        onClose={handleCloseModal}
        classes={{ paper: classes.dialogPaper }}
        onClick={(e) => e.stopPropagation()}
      >
        <DialogTitle className={classes.dialogTitle}>
          {valueField ? "Editar" : "Atribuir"} Valor da Oportunidade
        </DialogTitle>
        <DialogContent>
          <TextField
            label="Valor"
            type="number"
            fullWidth
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            variant="outlined"
            size="small"
            className={classes.textField}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCloseModal}
            color="secondary"
            variant="outlined"
            className={classes.dialogButton}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSaveValue}
            color="primary"
            variant="contained"
            className={classes.dialogButton}
          >
            Salvar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default KanbanCard;
