import React, {
  useState,
  useContext,
  useCallback,
  useMemo,
  useRef,
  useEffect,
} from "react";
import { useHistory } from "react-router-dom";
import { parseISO, format, isSameDay } from "date-fns";
import { makeStyles } from "@material-ui/core/styles";
import {
  Avatar,
  ListItemButton,
  Box,
  Typography,
  ButtonGroup,
  Button,
  Tooltip,
} from "@mui/material";
import { resolveContactAvatar } from "../../utils/avatar";
import { i18n } from "../../translate/i18n";
import { AuthContext } from "../../context/Auth/AuthContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { v4 as uuidv4 } from "uuid";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import CustomChip from "../ui/CustomChip";
import ConnectionIcon from "../ConnectionIcon";
import AcceptTicketWithouSelectQueue from "../AcceptTicketWithoutQueueModal";
import TransferTicketModalCustom from "../TransferTicketModalCustom";
import ShowTicketOpen from "../ShowTicketOpenModal";
import { Done, HighlightOff, SwapHoriz } from "@material-ui/icons";
import {
  MessageSquare as LucideMessageSquare,
  Contact as LucideContact,
} from "lucide-react";
import {
  parseMediaString,
  getMediaTypeInfo,
} from "../../helpers/mediaTypeHelper";

const useStyles = makeStyles((theme) => ({
  ticket: {
    position: "relative",
    height: "60px",
    padding: "8px 12px",
    borderRadius: `${theme.borderRadius.medium} !important`,
    border: `1px solid ${theme.palette.divider} !important`,
    backgroundColor: theme.palette.background.paper,
    "&:hover": {
      backgroundColor: `${theme.palette.primary.main}15 !important`,
    },
    "&.Mui-selected": {
      backgroundColor: `${theme.palette.primary.main}15 !important`,
      "&:hover": {
        backgroundColor: `${theme.palette.primary.main}15 !important`,
      },
    },
    ".MuiPopover-root &": {
      padding: theme.spacing(0.5, 0.75),
      borderRadius: theme.shape.borderRadius,
      height: "55px",
    },
    [theme.breakpoints.down("sm")]: {
      padding: "6px 8px",
      ".MuiPopover-root &": {
        padding: theme.spacing(0.5, 0.5),
      },
    },
  },

  contentContainer: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    marginLeft: "8px",
    [theme.breakpoints.down("sm")]: {
      marginLeft: "6px",
    },
  },

  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
  },

  contactName: {
    fontWeight: "bold",
    color: theme.palette.text.primary,
    fontSize: "0.9rem !important",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "70%",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.8rem",
      maxWidth: "60%",
    },
  },

  lastMessageTime: {
    fontSize: "0.9rem !important",
    color: theme.palette.text.secondary,
    marginLeft: "auto",
    minWidth: "40px",
    textAlign: "right",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.8rem !important",
      minWidth: "35px",
    },
  },

  lastMessageTimeUnread: {
    fontSize: "0.9rem !important",
    color: theme.palette.success.main,
    fontWeight: "bold",
    marginLeft: "auto",
    minWidth: "40px",
    textAlign: "right",
    [theme.breakpoints.down("sm")]: {
      fontSize: "0.8rem !important",
      minWidth: "35px",
    },
  },

  connectionRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "4px",
    width: "100%",
  },

  ticketInfo: {
    flex: 1,
    minWidth: 0,
    marginLeft: "8px",
  },

  ticketHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },

  connectionContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginTop: 4,
  },

  connectionName: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    flex: 1,
  },

  notificationItem: {
    borderRadius: theme.shape.borderRadius,
    paddingRight: theme.spacing(1),
    [theme.breakpoints.down("sm")]: {
      padding: theme.spacing(0.5, 1),
    },
  },

  button: {
    minWidth: "18px",
    height: "18px",
    color: theme.palette.action.active,
    "&:hover": {
      backgroundColor: "rgba(189, 189, 189, 0.5) !important",
    },
  },

  iconSize: {
    fontSize: "1rem",
    color: theme.palette.action.active,
  },

  buttonGroup: {
    "& .MuiButton-text": {
      borderColor: theme.palette.action.active,
      borderRadius: "10px",
      "&:hover": {
        borderColor: theme.palette.action.hover,
      },
    },
  },

  buttonsContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "3px",
  },
}));

const TicketListItem = ({
  ticket,
  setTabOpen,
  setModalOpen,
  hideLastMessage = false,
}) => {
  const classes = useStyles();

  const history = useHistory();
  const isMounted = useRef(true);
  const { user } = useContext(AuthContext);
  const { setCurrentTicket } = useContext(TicketsContext);
  const { get: getSetting } = useCompanySettings();
  const [loading, setLoading] = useState(false);
  const [
    acceptTicketWithouSelectQueueOpen,
    setAcceptTicketWithouSelectQueueOpen,
  ] = useState(false);
  const [transferTicketModalOpen, setTransferTicketModalOpen] = useState(false);
  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleSelectTicket = useCallback(
    (ticket) => {
      if (!isMounted.current) return;

      const code = uuidv4();
      const { id, uuid } = ticket;
      setCurrentTicket({ id, uuid, code });

      setTimeout(() => {
        if (isMounted.current) {
          history.push(`/tickets/${ticket.uuid}`);
        }
      }, 10);
    },
    [history, setCurrentTicket]
  );

  const handleOpenAcceptTicketWithouSelectQueue = useCallback(
    (e) => {
      if (e) {
        e.stopPropagation();
      }
      if (!isMounted.current) return;

      if (setModalOpen) setModalOpen(true);

      setAcceptTicketWithouSelectQueueOpen(true);
    },
    [setModalOpen]
  );

  const handleOpenTransferModal = (e) => {
    if (e) {
      e.stopPropagation();
    }
    if (!isMounted.current) return;
    setLoading(true);

    if (setModalOpen) setModalOpen(true);

    setTransferTicketModalOpen(true);
    if (isMounted.current) {
      setLoading(false);
    }
  };

  const handleCloseAlert = useCallback(() => {
    if (isMounted.current) {
      setOpenAlert(false);
      setLoading(false);
    }
  }, [setLoading]);

  const handleCloseIgnoreTicket = async (id) => {
    if (!isMounted.current) return;
    setLoading(true);
    try {
      await api.put(`/tickets/${id}`, {
        status: "closed",
        userId: user?.id || null,
        sendFarewellMessage: false,
        amountUsedBotQueues: 0,
      });
    } catch (err) {
      if (isMounted.current) {
        setLoading(false);
        toastError(err);
      }
    }
    if (isMounted.current) {
      setLoading(false);
    }
  };

  const handleSendMessage = async (id) => {
    if (!isMounted.current) return;
    let setting;

    try {
      setting = await getSetting({
        column: "greetingAcceptedMessage",
      });
    } catch (err) {
      if (isMounted.current) {
        toastError(err);
      }
    }

    const msg = `${setting.greetingAcceptedMessage}`;
    const message = {
      read: 1,
      fromMe: true,
      mediaUrl: "",
      body: `${msg.trim()}`,
    };
    try {
      await api.post(`/messages/${id}`, message);
    } catch (err) {
      if (isMounted.current) {
        toastError(err);
      }
    }
  };

  const handleAcepptTicket = async (id) => {
    if (!isMounted.current) return;

    setLoading(true);
    try {
      const otherTicket = await api.put(`/tickets/${id}`, {
        status:
          ticket.isGroup && ticket.channel === "whatsapp" ? "group" : "open",
        userId: user?.id,
      });

      if (!isMounted.current) return;

      if (otherTicket.data.id !== ticket.id) {
        if (otherTicket.data.userId !== user?.id) {
          setOpenAlert(true);
          setUserTicketOpen(otherTicket.data.user.name);
          setQueueTicketOpen(otherTicket.data.queue.name);
        } else {
          setLoading(false);

          setTimeout(() => {
            if (isMounted.current) {
              if (setTabOpen) {
                setTabOpen(ticket.isGroup ? "group" : "open");
              }
              history.push(`/tickets/${otherTicket.data.uuid}`);
            }
          }, 10);
        }
      } else {
        let setting;

        try {
          setting = await getSetting({
            column: "sendGreetingAccepted",
          });

          if (!isMounted.current) return;

          if (
            setting.sendGreetingAccepted === "enabled" &&
            (!ticket.isGroup || ticket.whatsapp?.groupAsTicket === "enabled")
          ) {
            await handleSendMessage(ticket.id);
          }
        } catch (err) {
          if (isMounted.current) {
            toastError(err);
          }
        }

        if (isMounted.current) {
          setLoading(false);

          setTimeout(() => {
            if (isMounted.current) {
              if (setTabOpen) {
                setTabOpen(ticket.isGroup ? "group" : "open");
              }
              history.push(`/tickets/${ticket.uuid}`);
            }
          }, 10);
        }
      }
    } catch (err) {
      if (isMounted.current) {
        setLoading(false);
        toastError(err);
      }
    }
  };

  const truncate = (str, len) => {
    if (str && str.length > len) {
      return str.substring(0, len) + "...";
    }
    return str;
  };

  // Função auxiliar para converter hex para rgba com opacidade
  const hexToRgba = (hex, opacity = 0.1) => {
    if (!hex) return null;
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return null;
    const r = parseInt(result[1], 16);
    const g = parseInt(result[2], 16);
    const b = parseInt(result[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const getConnectionProps = useMemo(() => {
    // Se tiver cor personalizada, usar ela
    const customColor = ticket.whatsapp?.tagColor;
    
    if (customColor) {
      return {
        label: truncate(ticket.whatsapp?.name || "Conexão", 20),
        backgroundColor: hexToRgba(customColor, 0.1) || "rgba(125, 125, 125, 0.1)",
        textColor: customColor,
        borderColor: customColor,
      };
    }

    // Cores padrão por canal
    if (ticket.channel === "whatsapp") {
      return {
        label: truncate(ticket.whatsapp?.name || "WhatsApp", 20),
        backgroundColor: "rgba(37, 211, 102, 0.1)",
        textColor: "#25D366",
        borderColor: "#25D366",
      };
    }
    if (ticket.channel === "instagram") {
      return {
        label: truncate(ticket.whatsapp?.name || "Instagram", 20),
        backgroundColor: "rgba(225, 48, 108, 0.1)",
        textColor: "#e1306c",
        borderColor: "#e1306c",
      };
    }
    if (ticket.channel === "facebook") {
      return {
        label: truncate(ticket.whatsapp?.name || "Facebook", 20),
        backgroundColor: "rgba(59, 89, 152, 0.1)",
        textColor: "#3b5998",
        borderColor: "#3b5998",
      };
    }
    return {
      label: truncate(
        ticket.whatsapp?.name || ticket.channel?.toUpperCase() || "Conexão",
        20
      ),
      backgroundColor: "rgba(125, 125, 125, 0.1)",
      textColor: "#7D7D7D",
      borderColor: "#7D7D7D",
    };
  }, [ticket.channel, ticket.whatsapp]);

  const stopPropagation = useCallback((e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  const renderLastMessage = (msg) => {
    if (!msg) return "";

    if (msg === "Contato" || msg.startsWith("Contato:")) {
      const contactName =
        msg === "Contato" ? "" : msg.replace("Contato:", "").trim();
      return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <LucideContact size={14} />
          <span>Contato{contactName ? `: ${contactName}` : ""}</span>
        </span>
      );
    }

    const mediaInfo = parseMediaString(msg);
    if (mediaInfo) {
      const { icon: Icon, label, caption } = mediaInfo;
      return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon size={14} />
          <span>
            {label}
            {caption ? `: ${caption}` : ""}
          </span>
        </span>
      );
    }

    if (msg.startsWith("media:")) {
      const payload = msg.slice(6);
      const [type, ...rest] = payload.split("|");
      const caption = rest.join("|") || "";

      const typeInfo = getMediaTypeInfo(type);
      const { icon: Icon, label } = typeInfo;

      return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon size={14} />
          <span>
            {label}
            {caption &&
            caption.trim() &&
            !caption.match(
              /^\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx)$/i
            )
              ? `: ${caption}`
              : ""}
          </span>
        </span>
      );
    }

    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <LucideMessageSquare size={14} />
        {msg}
      </span>
    );
  };

  const getLastMessagePlainText = (msg) => {
    if (!msg) return "";
    if (msg === "Contato" || msg.startsWith("Contato:")) {
      return "Contato";
    }
    const mediaInfo = parseMediaString(msg);
    if (mediaInfo) {
      const { label, caption } = mediaInfo;
      return `${label}${caption ? `: ${caption}` : ""}`;
    }
    if (msg.startsWith("media:")) {
      const payload = msg.slice(6);
      const [type, ...rest] = payload.split("|");
      const caption = rest.join("|") || "";
      const { label } = getMediaTypeInfo(type);
      if (
        caption &&
        caption.trim() &&
        !caption.match(
          /^\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx)$/i
        )
      ) {
        return `${label}: ${caption}`;
      }
      return label;
    }
    return msg;
  };

  return (
    <>
      {transferTicketModalOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            zIndex: 1500,
            backgroundColor: "transparent",
          }}
          onClick={stopPropagation}
        />
      )}
      {openAlert && (
        <ShowTicketOpen
          isOpen={openAlert}
          handleClose={handleCloseAlert}
          user={userTicketOpen}
          queue={queueTicketOpen}
        />
      )}
      {acceptTicketWithouSelectQueueOpen && (
        <AcceptTicketWithouSelectQueue
          modalOpen={acceptTicketWithouSelectQueueOpen}
          onClose={(e) => {
            if (e) e.stopPropagation();
            if (isMounted.current) {
              if (setModalOpen) setModalOpen(false);
              setAcceptTicketWithouSelectQueueOpen(false);
            }
          }}
          ticketId={ticket.id}
          ticket={ticket}
        />
      )}
      {transferTicketModalOpen && (
        <TransferTicketModalCustom
          modalOpen={transferTicketModalOpen}
          onClose={(e) => {
            if (e) e.stopPropagation();
            if (isMounted.current) {
              if (setModalOpen) setModalOpen(false);
              setTransferTicketModalOpen(false);
            }
          }}
          ticketid={ticket.id}
          ticket={ticket}
        />
      )}

      <ListItemButton
        dense
        onClick={() => handleSelectTicket(ticket)}
        className={classes.ticket}
        style={{ height: "60px" }}
      >
        <Avatar
          style={{
            width: 32,
            height: 32,
          }}
          src={resolveContactAvatar(ticket?.contact, ticket?.channel, ticket)}
          alt={ticket?.contact?.name}
        />

        <Box className={classes.ticketInfo}>
          <Box className={classes.ticketHeader}>
            <Typography className={classes.contactName} component="span">
              {truncate(ticket.contact?.name, 22)}
            </Typography>

            <Typography
              className={
                Number(ticket.unreadMessages) > 0
                  ? classes.lastMessageTimeUnread
                  : classes.lastMessageTime
              }
              component="span"
            >
              {ticket.updatedAt && !isNaN(parseISO(ticket.updatedAt).getTime())
                ? (isSameDay(parseISO(ticket.updatedAt), new Date())
                    ? format(parseISO(ticket.updatedAt), "HH:mm")
                    : format(parseISO(ticket.updatedAt), "dd/MM/yyyy"))
                : "--"}
            </Typography>
          </Box>

          <Box className={classes.connectionContainer}>
            {!hideLastMessage && (
              <Tooltip
                title={getLastMessagePlainText(ticket.lastMessage) || ""}
              >
                <Typography
                  variant="body2"
                  color="textSecondary"
                  noWrap
                  component="span"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  {ticket.lastMessage
                    ? renderLastMessage(truncate(ticket.lastMessage, 20))
                    : ""}
                </Typography>
              </Tooltip>
            )}
            <CustomChip
              label={getConnectionProps.label}
              size="small"
              icon={
                <ConnectionIcon
                  connectionType={ticket.channel}
                  style={{ fontSize: "0.65rem" }}
                  color={ticket.whatsapp?.tagColor || getConnectionProps.textColor}
                />
              }
              backgroundColor={getConnectionProps.backgroundColor}
              textColor={getConnectionProps.textColor}
              borderColor={getConnectionProps.borderColor}
              withTooltip
              tooltipTitle={ticket.whatsapp?.name || "Conexão"}
              customStyles={{
                height: "16px",
                padding: "1px 4px",
                fontSize: "0.65rem",
              }}
            />

            {ticket.status === "pending" && (
              <Box className={classes.buttonsContainer}>
                <ButtonGroup
                  className={classes.buttonGroup}
                  variant="text"
                  color="primary"
                  aria-label="text primary button group"
                >
                  {ticket.status === "pending" &&
                    (ticket.queueId === null ||
                      ticket.queueId === undefined) && (
                      <Tooltip
                        title={`${i18n.t("ticketsList.buttons.accept")}`}
                      >
                        <Button
                          className={classes.button}
                          aria-label="accept"
                          onClick={(e) =>
                            handleOpenAcceptTicketWithouSelectQueue(e)
                          }
                        >
                          <Done className={classes.iconSize} />
                        </Button>
                      </Tooltip>
                    )}
                  {ticket.status === "pending" && ticket.queueId !== null && (
                    <Tooltip title={`${i18n.t("ticketsList.buttons.accept")}`}>
                      <Button
                        className={classes.button}
                        aria-label="accept"
                        onClick={(e) => handleAcepptTicket(ticket.id)}
                      >
                        <Done className={classes.iconSize} />
                      </Button>
                    </Tooltip>
                  )}

                  {!ticket.isGroup &&
                    (ticket.status === "pending" ||
                      ticket.status === "open") && (
                      <Tooltip
                        title={`${i18n.t("ticketsList.buttons.transfer")}`}
                      >
                        <Button
                          className={classes.button}
                          aria-label="transfer"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleOpenTransferModal(e);
                          }}
                        >
                          <SwapHoriz className={classes.iconSize} />
                        </Button>
                      </Tooltip>
                    )}

                  {ticket.status === "pending" &&
                    (user.userClosePendingTicket === "enabled" ||
                      user.profile === "admin") && (
                      <Tooltip
                        title={`${i18n.t("ticketsList.buttons.ignore")}`}
                      >
                        <Button
                          className={classes.button}
                          aria-label="ignore"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseIgnoreTicket(ticket.id);
                          }}
                        >
                          <HighlightOff className={classes.iconSize} />
                        </Button>
                      </Tooltip>
                    )}
                </ButtonGroup>
              </Box>
            )}
          </Box>
        </Box>
      </ListItemButton>
    </>
  );
};

export default React.memo(TicketListItem, (prevProps, nextProps) => {
  return (
    prevProps.ticket.id === nextProps.ticket.id &&
    prevProps.ticket.status === nextProps.ticket.status &&
    prevProps.ticket.unreadMessages === nextProps.ticket.unreadMessages &&
    prevProps.ticket.lastMessage === nextProps.ticket.lastMessage &&
    prevProps.ticket.updatedAt === nextProps.ticket.updatedAt &&
    prevProps.hideLastMessage === nextProps.hideLastMessage
  );
});
