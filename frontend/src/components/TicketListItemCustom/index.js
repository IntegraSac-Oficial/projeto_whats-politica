import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  useCallback,
} from "react";

import { useHistory, useParams } from "react-router-dom";
import { parseISO, format, isSameDay } from "date-fns";
import clsx from "clsx";

import { useTheme } from "@material-ui/core/styles";
import { makeStyles } from "@material-ui/core/styles";
import { i18n } from "../../translate/i18n";

import api from "../../services/api";
import { Tooltip } from "@material-ui/core";
import { AuthContext } from "../../context/Auth/AuthContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import toastError from "../../errors/toastError";
import { v4 as uuidv4 } from "uuid";

import GroupIcon from "@material-ui/icons/Group";
import KanbanTag from "../KanbanTag";
import ConnectionIcon from "../ConnectionIcon";
import AcceptTicketWithouSelectQueue from "../AcceptTicketWithoutQueueModal";
import TransferTicketModalCustom from "../TransferTicketModalCustom";
import ShowTicketOpen from "../ShowTicketOpenModal";
import { isNil } from "lodash";
import { useToast } from "../../hooks/useToast";
import { Done, HighlightOff, Replay, SwapHoriz } from "@material-ui/icons";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import CustomChip from "../ui/CustomChip";
import {
  Avatar,
  Badge,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Typography,
  ButtonGroup,
  Button,
  Box,
} from "@mui/material";
import { resolveContactAvatar } from "../../utils/avatar";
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
    height: "80px",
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
  },

  pendingTicket: {
    cursor: "unset",
  },

  newMessagesCount: {
    justifySelf: "flex-end",
    textAlign: "right",
    position: "relative",
    top: -25,
    left: -16,
    color: theme.palette.success.main,
    fontWeight: "bold",
    borderRadius: 0,
  },

  contactNameWrapper: {
    display: "flex",
    position: "relative",
    top: 7,
    justifyContent: "space-between",
    fontWeight: "bold",
    color: theme.palette.text.primary,
    maxWidth: "75%",
  },

  lastMessageTime: {
    justifySelf: "flex-end",
    textAlign: "right",
    position: "relative",
    top: 3,
    color: theme.palette.text.secondary,
  },

  lastMessageTimeUnread: {
    justifySelf: "flex-end",
    textAlign: "right",
    position: "relative",
    top: 3,
    color: theme.palette.success.main,
    fontWeight: "bold",
  },

  closedBadge: {
    alignSelf: "center",
    justifySelf: "flex-end",
    marginRight: 32,
    marginLeft: "auto",
  },

  contactLastMessageContainer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    maxWidth: "100%",
    position: "relative",
    top: 4,
  },

  contactLastMessage: {
    paddingRight: "0%",
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    maxWidth: "100%",
    position: "relative",
    top: 0,
    marginTop: 2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  contactLastMessageUnread: {
    paddingRight: "0%",
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    maxWidth: "100%",
    position: "relative",
    top: 0,
    marginTop: 2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },

  badgeStyle: {
    color: "#FFF",
    backgroundColor: theme.palette.success.main,
  },

  buttonsContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginRight: "-12px",
    marginTop: "-1px",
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

  secondaryContentSecond: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    flexDirection: "row",
  },

  secondaryContentSecond1: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    flexDirection: "row",
    gap: "4px",
    marginTop: "16px",
    marginLeft: "-62px",
  },

  Radiusdot: {
    "& .MuiBadge-badge": {
      borderRadius: 2,
      position: "inherit",
      height: 16,
      margin: 2,
      padding: 3,
    },
    "& .MuiBadge-anchorOriginTopRightRectangle": {
      transform: "scale(1) translate(0%, -40%)",
    },
  },

  connectionIcon: {
    marginRight: theme.spacing(1),
  },

  connectionChip: {
    position: "absolute",
    right: "15px",
    top: "30px",
    zIndex: 1,
  },

  secondaryActionContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    height: "100%",
    position: "absolute",
    right: "15px",
    top: "5px",
  },

  timeContainer: {
    marginBottom: "5px",
  },

  chipContainer: {
    marginBottom: "5px",
  },
}));

const ActionButtonWrapper = ({ children, onClick }) => {
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (onClick) onClick(e);
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
      style={{ display: "inline-block" }}
    >
      {children}
    </div>
  );
};

const TicketListItemCustom = ({ setTabOpen, ticket, matchingMessages = [], searchTerm = null }) => {
  const classes = useStyles();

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

  const toast = useToast();
  const theme = useTheme();
  const history = useHistory();
  const [loading, setLoading] = useState(false);
  const [
    acceptTicketWithouSelectQueueOpen,
    setAcceptTicketWithouSelectQueueOpen,
  ] = useState(false);
  const [transferTicketModalOpen, setTransferTicketModalOpen] = useState(false);

  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");

  const { ticketId } = useParams();
  const isMounted = useRef(true);
  const { setCurrentTicket } = useContext(TicketsContext);
  const { user } = useContext(AuthContext);

  const { get: getSetting } = useCompanySettings();

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleOpenAcceptTicketWithouSelectQueue = useCallback(() => {
    if (!isMounted.current) return;
    setAcceptTicketWithouSelectQueueOpen(true);
  }, []);

  const handleCloseTicket = useCallback(
    async (id, e) => {
      if (e) {
        e.stopPropagation();
      }
      if (!isMounted.current) return;

      const setting = await getSetting({
        column: "requiredTag",
      });

      if (setting.requiredTag === "enabled") {
        try {
          const contactTags = await api.get(
            `/contactTags/${ticket.contact.id}`
          );
          if (!contactTags.data.tags) {
            toast.warning(i18n.t("messagesList.header.buttons.requiredTag"));
          } else {
            await api.put(`/tickets/${id}`, {
              status: "closed",
              userId: user?.id || null,
            });

            if (isMounted.current) {
              setLoading(false);
              history.push(`/tickets/`);
            }
          }
        } catch (err) {
          if (isMounted.current) {
            setLoading(false);
            toastError(err);
          }
        }
      } else {
        if (!isMounted.current) return;
        setLoading(true);
        try {
          await api.put(`/tickets/${id}`, {
            status: "closed",
            userId: user?.id || null,
          });

          if (isMounted.current) {
            setLoading(false);
            history.push(`/tickets/`);
          }
        } catch (err) {
          if (isMounted.current) {
            setLoading(false);
            toastError(err);
          }
        }
      }
    },
    [getSetting, ticket, user, history, toast, setLoading]
  );

  const handleCloseIgnoreTicket = useCallback(
    async (id, e) => {
      if (e) {
        e.stopPropagation();
      }
      if (!isMounted.current) return;

      setLoading(true);
      try {
        await api.put(`/tickets/${id}`, {
          status: "closed",
          userId: user?.id || null,
          sendFarewellMessage: false,
          amountUsedBotQueues: 0,
        });

        if (isMounted.current) {
          setLoading(false);
          history.push(`/tickets/`);
        }
      } catch (err) {
        if (isMounted.current) {
          setLoading(false);
          toastError(err);
        }
      }
    },
    [user, history, setLoading]
  );

  const truncate = (str, len) => {
    if (!isNil(str)) {
      if (str.length > len) {
        return str.substring(0, len) + "...";
      }
      return str;
    }
  };

  const handleOpenTransferModal = useCallback(
    (e) => {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      if (!isMounted.current) return;

      setLoading(true);
      setTransferTicketModalOpen(true);

      if (isMounted.current) {
        setLoading(false);
      }
    },
    [setLoading]
  );

  const handleSendMessage = useCallback(
    async (id) => {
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
        return;
      }

      if (
        !setting ||
        !setting.greetingAcceptedMessage ||
        setting.greetingAcceptedMessage.trim() === ""
      ) {
        if (isMounted.current) {
          toastError("Mensagem de saudação não configurada");
        }
        return;
      }

      const msg = `${setting.greetingAcceptedMessage}`;

      if (msg.trim() === "") {
        return;
      }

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
    },
    [getSetting]
  );

  const handleAcepptTicket = useCallback(
    async (id) => {
      if (!isMounted.current) return;

      setLoading(true);
      try {
        const otherTicket = await api.put(`/tickets/${id}`, {
          status:
            ticket.isGroup && ticket.channel === "whatsapp" ? "group" : "open",
          userId: user?.id,
        });

        if (otherTicket.data.id !== ticket.id) {
          if (otherTicket.data.userId !== user?.id) {
            if (isMounted.current) {
              setOpenAlert(true);
              setUserTicketOpen(otherTicket.data.user.name);
              setQueueTicketOpen(otherTicket.data.queue.name);
            }
          } else {
            if (isMounted.current) {
              setLoading(false);
            }
            setTabOpen(ticket.isGroup ? "group" : "open");
            history.push(`/tickets/${otherTicket.data.uuid}`);
          }
        } else {
          let setting;

          try {
            setting = await getSetting({
              column: "sendGreetingAccepted",
            });
          } catch (err) {
            if (isMounted.current) {
              toastError(err);
            }
          }

          if (
            setting?.sendGreetingAccepted === "enabled" &&
            (!ticket.isGroup || ticket.whatsapp?.groupAsTicket === "enabled") &&
            ticket.status === "pending"
          ) {
            await handleSendMessage(ticket.id);
          }

          if (isMounted.current) {
            setLoading(false);
          }

          setTabOpen(ticket.isGroup ? "group" : "open");
          
          // Se há mensagens encontradas na busca, navegar com o messageId mais recente
          console.log(`[Search] Navegando para ticket ${ticket.id}. matchingMessages:`, matchingMessages, 'searchTerm:', searchTerm);
          if (matchingMessages && matchingMessages.length > 0 && searchTerm) {
            const mostRecentMessage = matchingMessages[0]; // Já ordenado por mais recente
            const url = `/tickets/${ticket.uuid}?highlightMessage=${mostRecentMessage.id}&searchTerm=${encodeURIComponent(searchTerm)}&totalMatches=${matchingMessages.length}`;
            console.log(`[Search] Navegando para: ${url}`);
            history.push(url);
          } else {
            history.push(`/tickets/${ticket.uuid}`);
          }
        }
      } catch (err) {
        if (isMounted.current) {
          setLoading(false);
          toastError(err);
        }
      }
    },
    [
      ticket,
      user,
      getSetting,
      handleSendMessage,
      history,
      setTabOpen,
      setLoading,
      matchingMessages,
      searchTerm,
    ]
  );

  const handleCloseAlert = useCallback(() => {
    if (isMounted.current) {
      setOpenAlert(false);
      setLoading(false);
    }
  }, [setLoading]);

  const handleSelectTicket = useCallback(
    (ticket) => {
      if (!isMounted.current) return;

      const code = uuidv4();
      const { id, uuid } = ticket;
      
      // Se há mensagens encontradas na busca, navegar diretamente com o messageId
      if (matchingMessages && matchingMessages.length > 0 && searchTerm) {
        const mostRecentMessage = matchingMessages[0]; // Já ordenado por mais recente
        const url = `/tickets/${uuid}?highlightMessage=${mostRecentMessage.id}&searchTerm=${encodeURIComponent(searchTerm)}&totalMatches=${matchingMessages.length}`;
        setCurrentTicket({ id, uuid, code });
        history.push(url);
      } else {
        setCurrentTicket({ id, uuid, code });
      }
    },
    [setCurrentTicket, matchingMessages, searchTerm, history]
  );

  const stopPropagation = useCallback((e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  return (
    <React.Fragment key={ticket.id}>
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
          onClose={(e) => setAcceptTicketWithouSelectQueueOpen(false)}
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
              setTransferTicketModalOpen(false);
            }
          }}
          ticketid={ticket.id}
          ticket={ticket}
        />
      )}

      <ListItemButton
        dense
        onClick={(e) => {
          if (e.target.closest("button")) return;
          handleSelectTicket(ticket);
        }}
        selected={ticketId && ticketId === ticket.uuid}
        className={clsx(classes.ticket, {
          [classes.pendingTicket]: ticket.status === "pending",
        })}
      >
        <ListItemAvatar
          sx={{ marginRight: "5px", marginBottom: "15px", marginLeft: "-10px" }}
        >
          <Avatar
            sx={{
              width: "50px",
              height: "50px",
              borderRadius: "50%",
            }}
            src={resolveContactAvatar(ticket?.contact, ticket?.channel, ticket)}
            alt={ticket?.contact?.name}
          />
        </ListItemAvatar>
        <Badge
          className={classes.newMessagesCount}
          badgeContent={ticket.unreadMessages}
          classes={{
            badge: classes.badgeStyle,
          }}
        />
        <ListItemText
          disableTypography
          primary={
            <span className={classes.contactNameWrapper}>
              <Tooltip title={ticket.contact?.name || ""}>
                <Typography noWrap component="span" variant="body2">
                  {ticket.isGroup && ticket.channel === "whatsapp" && (
                    <GroupIcon
                      fontSize="small"
                      style={{
                        color:
                          theme.mode === "light"
                            ? theme.palette.primary.main
                            : "#FFF",
                        marginBottom: "-6px",
                      }}
                    />
                  )}{" "}
                  &nbsp;
                  {truncate(ticket.contact?.name, 30)}
                </Typography>
              </Tooltip>
            </span>
          }
          secondary={
            <>
              <span className={classes.contactNameWrapper}>
                <div className={classes.contactLastMessageContainer}>
                  {/* Tooltip deve refletir o mesmo texto exibido no preview */}
                  <Tooltip
                    title={getLastMessagePlainText(ticket.lastMessage) || ""}
                  >
                    <Typography
                      className={
                        Number(ticket.unreadMessages) > 0
                          ? classes.contactLastMessageUnread
                          : classes.contactLastMessage
                      }
                      noWrap
                      component="span"
                      variant="body2"
                    >
                      {ticket.lastMessage ? (
                        renderLastMessage(truncate(ticket.lastMessage, 20))
                      ) : (
                        <br />
                      )}
                    </Typography>
                  </Tooltip>
                </div>
              </span>

              <div className={classes.secondaryContentSecond1}>
                {ticket.user && (
                  <CustomChip
                    label={ticket.user?.name || i18n.t("ticket.noUser")}
                    size="small"
                    backgroundColor={theme.palette.background.default}
                    textColor={theme.palette.text.primary}
                    borderColor={theme.palette.border.light}
                    withTooltip
                    tooltipTitle={i18n.t("messageVariablesPicker.vars.user")}
                  />
                )}
                {ticket.status === "group" ? (
                  <CustomChip
                    label="GRUPO"
                    size="small"
                    backgroundColor="#7c7c7c"
                    textColor="#FFF"
                    borderColor={theme.palette.border.light}
                    withTooltip
                    tooltipTitle="Grupo de WhatsApp"
                  />
                ) : (
                  <CustomChip
                    label={
                      ticket.queueId && ticket.queue
                        ? ticket.queue?.name
                        : "SEM FILA"
                    }
                    size="small"
                    backgroundColor={
                      ticket.queueId && ticket.queue
                        ? ticket.queue?.color || "#7c7c7c"
                        : "#7c7c7c"
                    }
                    textColor="#FFF"
                    borderColor={theme.palette.border.light}
                    withTooltip
                    tooltipTitle={i18n.t("messageVariablesPicker.vars.queue")}
                  />
                )}
                {ticket.tags &&
                  ticket.tags.length > 0 &&
                  ticket.tags?.map((tag) => (
                    <KanbanTag
                      tag={tag}
                      key={`ticket-contact-tag-${ticket.id}-${tag.id}`}
                    />
                  ))}
              </div>
            </>
          }
        />

        <Box className={classes.secondaryActionContainer}>
          <div className={classes.timeContainer}>
            {ticket.lastMessage && (
              <Typography
                className={
                  Number(ticket.unreadMessages) > 0
                    ? classes.lastMessageTimeUnread
                    : classes.lastMessageTime
                }
                component="span"
                variant="body2"
              >
                {ticket.updatedAt && !isNaN(parseISO(ticket.updatedAt).getTime())
                  ? (isSameDay(parseISO(ticket.updatedAt), new Date())
                      ? format(parseISO(ticket.updatedAt), "HH:mm")
                      : format(parseISO(ticket.updatedAt), "dd/MM/yyyy"))
                  : "--"}
              </Typography>
            )}
          </div>

          {ticket.channel && ticket.whatsapp?.name && (() => {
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

            // Se tiver cor personalizada, usar ela
            const customColor = ticket.whatsapp?.tagColor;
            let backgroundColor, textColor, borderColor;

            if (customColor) {
              backgroundColor = hexToRgba(customColor, 0.1) || "rgba(125, 125, 125, 0.1)";
              textColor = customColor;
              borderColor = customColor;
            } else {
              // Cores padrão por canal
              if (ticket.channel === "whatsapp") {
                backgroundColor = "rgba(37, 211, 102, 0.1)";
                textColor = "#25D366";
                borderColor = "#25D366";
              } else if (ticket.channel === "instagram") {
                backgroundColor = "rgba(225, 48, 108, 0.1)";
                textColor = "#e1306c";
                borderColor = "#e1306c";
              } else if (ticket.channel === "website") {
                backgroundColor = "rgba(91, 155, 213, 0.1)";
                textColor = "#5B9BD5";
                borderColor = "#5B9BD5";
              } else {
                backgroundColor = "rgba(59, 89, 152, 0.1)";
                textColor = "#3b5998";
                borderColor = "#3b5998";
              }
            }

            return (
              <div className={classes.chipContainer}>
                <CustomChip
                  label={ticket.whatsapp?.name.toUpperCase()}
                  size="small"
                  icon={
                    <ConnectionIcon
                      connectionType={ticket.channel}
                      style={{ fontSize: "0.7rem" }}
                      color={customColor || textColor}
                    />
                  }
                  backgroundColor={backgroundColor}
                  textColor={textColor}
                  borderColor={borderColor}
                  withTooltip
                  tooltipTitle={i18n.t("messageVariablesPicker.vars.connection")}
                  customStyles={{ height: "16px", padding: "0 4px" }}
                />
              </div>
            );
          })()}

          <div className={classes.buttonsContainer}>
            <ButtonGroup
              className={clsx(classes.buttonGroup)}
              variant="text"
              color="primary"
              aria-label="text primary button group"
            >
              {ticket.status === "pending" &&
                (ticket.queueId === null || ticket.queueId === undefined) && (
                  <Tooltip title={`${i18n.t("ticketsList.buttons.accept")}`}>
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleOpenAcceptTicketWithouSelectQueue();
                      }}
                    >
                      <Button className={classes.button} aria-label="accept">
                        <Done className={classes.iconSize} />
                      </Button>
                    </div>
                  </Tooltip>
                )}
              {ticket.status === "pending" && ticket.queueId !== null && (
                <Tooltip title={`${i18n.t("ticketsList.buttons.accept")}`}>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleAcepptTicket(ticket.id);
                    }}
                  >
                    <Button className={classes.button} aria-label="accept">
                      <Done className={classes.iconSize} />
                    </Button>
                  </div>
                </Tooltip>
              )}
              {!ticket.isGroup &&
                (ticket.status === "pending" || ticket.status === "open") && (
                  <Tooltip title={`${i18n.t("ticketsList.buttons.transfer")}`}>
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleOpenTransferModal(e);
                      }}
                    >
                      <Button className={classes.button} aria-label="transfer">
                        <SwapHoriz className={classes.iconSize} />
                      </Button>
                    </div>
                  </Tooltip>
                )}
              {(ticket.status === "open" || ticket.status === "group") && (
                <ActionButtonWrapper
                  onClick={(e) => handleCloseTicket(ticket.id, e)}
                >
                  <Button className={classes.button} aria-label="closed">
                    <HighlightOff className={classes.iconSize} />
                  </Button>
                </ActionButtonWrapper>
              )}
              {(ticket.status === "pending" || ticket.status === "lgpd") &&
                (user.userClosePendingTicket === "enabled" ||
                  user.profile === "admin") && (
                  <ActionButtonWrapper
                    onClick={(e) => handleCloseIgnoreTicket(ticket.id, e)}
                  >
                    <Button className={classes.button} aria-label="ignore">
                      <HighlightOff className={classes.iconSize} />
                    </Button>
                  </ActionButtonWrapper>
                )}
              {ticket.status === "closed" && (
                <Tooltip title={`${i18n.t("ticketsList.buttons.reopen")}`}>
                  <Button
                    className={classes.button}
                    aria-label="reopen"
                    onClick={
                      ticket.queueId === null || ticket.queueId === undefined
                        ? (e) => handleOpenAcceptTicketWithouSelectQueue()
                        : (e) => handleAcepptTicket(ticket.id)
                    }
                  >
                    <Replay className={classes.iconSize} />
                  </Button>
                </Tooltip>
              )}
            </ButtonGroup>
          </div>
        </Box>
      </ListItemButton>
    </React.Fragment>
  );
};

export default React.memo(TicketListItemCustom, (prevProps, nextProps) => {
  return (
    prevProps.ticket.id === nextProps.ticket.id &&
    prevProps.ticket.status === nextProps.ticket.status &&
    prevProps.ticket.unreadMessages === nextProps.ticket.unreadMessages &&
    prevProps.ticket.lastMessage === nextProps.ticket.lastMessage &&
    prevProps.ticket.updatedAt === nextProps.ticket.updatedAt
  );
});
