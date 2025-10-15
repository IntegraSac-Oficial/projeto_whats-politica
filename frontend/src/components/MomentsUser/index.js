import React, {
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
  useRef,
} from "react";
import { useHistory } from "react-router-dom";
import api from "../../services/api";
import toastError from "../../errors/toastError";

import { AuthContext } from "../../context/Auth/AuthContext";
import {
  Avatar,
  makeStyles,
  Grid,
  Tooltip,
  Badge,
  Chip,
  IconButton,
  Typography,
} from "@material-ui/core";
import { format, isSameDay, parseISO } from "date-fns";
import { getBackendUrl } from "../../config";
import {
  AlertTriangle,
  Eye,
  Wifi,
  GitBranch,
  User,
  Clock,
  MessageCircle,
  Users,
  FileImage,
  Video,
  FileAudio,
  FileText,
  File,
  Contact,
  MapPin,
  MessageSquare,
} from "lucide-react";

const backendUrl = getBackendUrl();

const useStyles = makeStyles((theme) => ({
  kanbanGridContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(1.5),
    padding: theme.spacing(1),
    width: "100%",
    boxSizing: "border-box",
  },
  kanbanColumn: {
    width: "300px",
    minWidth: "300px",
    backgroundColor: theme.palette.background.paper,
    borderRadius: "10px",
    border: `1px solid ${theme.palette.divider}`,
    display: "flex",
    flexDirection: "column",
    height: "400px",
    [theme.breakpoints.between("sm", "md")]: {
      width: "calc(50% - 12px)",
      minWidth: "280px",
    },
    [theme.breakpoints.between("md", "lg")]: {
      width: "calc(33.333% - 12px)",
      minWidth: "280px",
    },
    [theme.breakpoints.up("lg")]: {
      width: "300px",
    },
  },
  columnHeader: {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(1.5),
    borderRadius: "10px 10px 0 0",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  columnHeaderWrapper: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  userAvatar: {
    width: 28,
    height: 28,
  },
  userName: {
    fontWeight: 500,
    fontSize: "0.9rem",
  },
  ticketCount: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
  },
  countBadge: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(0.25, 1),
    borderRadius: "12px",
    fontSize: "0.75rem",
    fontWeight: 600,
    minWidth: "20px",
    textAlign: "center",
  },
  ticketsContainer: {
    flex: 1,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    padding: theme.spacing(0.5),
  },
  ticketCard: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: "8px",
    padding: theme.spacing(0.75),
    marginBottom: theme.spacing(0.25),
    border: `1px solid ${theme.palette.divider}`,
    cursor: "default",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
    "&:last-child": {
      marginBottom: 0,
    },
  },
  ticketHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: theme.spacing(0.25),
  },
  contactName: {
    fontSize: "0.85rem",
    fontWeight: 600,
    color: theme.palette.text.primary,
    maxWidth: "180px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  headerActions: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
    flexShrink: 0,
  },
  unreadBadge: {
    marginRight: theme.spacing(1),
    "& .MuiBadge-badge": {
      backgroundColor: theme.palette.success.main,
      color: "white",
      fontSize: "0.75rem",
      fontWeight: 600,
      height: "18px",
      minWidth: "18px",
      borderRadius: "9px",
    },
  },
  viewButton: {
    color: theme.palette.text.secondary,
    padding: theme.spacing(0.25),
    minWidth: "auto",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
      color: theme.palette.primary.main,
    },
  },
  lastMessage: {
    fontSize: "0.75rem",
    color: theme.palette.text.secondary,
    marginBottom: theme.spacing(0.5),
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    maxWidth: "100%",
  },
  ticketFooter: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "nowrap",
    gap: theme.spacing(0.5),
  },
  timeContainer: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.25),
    flexShrink: 0,
  },
  timeText: {
    fontSize: "0.7rem",
    color: theme.palette.text.secondary,
    fontWeight: 500,
  },
  timeTextUnread: {
    fontSize: "0.7rem",
    color: theme.palette.success.main,
    fontWeight: 600,
  },
  badgesContainer: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.25),
    flexShrink: 0,
  },
  queueChip: {
    height: "18px",
    fontSize: "0.6rem",
    fontWeight: 500,
    borderRadius: "4px",
    "& .MuiChip-icon": {
      fontSize: "10px",
      marginLeft: theme.spacing(0.25),
    },
  },
  connectionButton: {
    width: "18px",
    height: "18px",
    minWidth: "18px",
    padding: 0,
    borderRadius: "4px",
    backgroundColor: theme.palette.action.selected,
    color: theme.palette.text.secondary,
    "&:hover": {
      backgroundColor: theme.palette.success.main,
      color: "white",
    },
  },
  lucideIcon: {
    width: 12,
    height: 12,
  },
  emptyState: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "200px",
    color: theme.palette.text.secondary,
    gap: theme.spacing(1),
    textAlign: "center",
    padding: theme.spacing(2),
  },
  emptyIcon: {
    width: 40,
    height: 40,
    color: theme.palette.text.disabled,
  },
}));

const MomentsUser = () => {
  const classes = useStyles();
  const history = useHistory();
  const { user, socket } = useContext(AuthContext);

  const [tickets, setTickets] = useState([]);
  const fetchDebounceRef = useRef(null);
  const companyId = user.companyId;

  const fetchUsersMoments = useCallback(async () => {
    try {
      const { data } = await api.get("/usersMoments");
      setTickets(data);
    } catch (err) {
      if (err.response?.status !== 500) {
        toastError(err);
      }
    }
  }, []);

  useEffect(() => {
    fetchUsersMoments();
  }, [fetchUsersMoments]);

  useEffect(() => {
    if (!socket || !companyId) return;
    const scheduleFetch = () => {
      if (fetchDebounceRef.current) clearTimeout(fetchDebounceRef.current);
      fetchDebounceRef.current = setTimeout(() => {
        fetchDebounceRef.current = null;
        fetchUsersMoments();
      }, 500);
    };
    const onAppMessage = (data) => {
      if (
        data.action === "create" ||
        data.action === "update" ||
        data.action === "delete"
      ) {
        scheduleFetch();
      }
    };

    const onTicketUpdate = (data) => {
      if (data.action === "update") {
        setTickets((prevTickets) =>
          prevTickets.map((ticket) =>
            ticket.id === data.ticket.id
              ? { ...ticket, ...data.ticket }
              : ticket
          )
        );
      }
    };

    socket.on(`company-${companyId}-appMessage`, onAppMessage);
    socket.on(`company-${companyId}-ticket`, onTicketUpdate);

    return () => {
      socket.off(`company-${companyId}-appMessage`, onAppMessage);
      socket.off(`company-${companyId}-ticket`, onTicketUpdate);
      if (fetchDebounceRef.current) {
        clearTimeout(fetchDebounceRef.current);
        fetchDebounceRef.current = null;
      }
    };
  }, [socket, companyId, fetchUsersMoments]);

  const handleViewTicket = useCallback(
    (uuid) => {
      history.push(`/tickets/${uuid}`);
    },
    [history]
  );

  const getMediaTypeInfo = useCallback((type) => {
    const typeMap = {
      image: { icon: FileImage, label: "Imagem" },
      video: { icon: Video, label: "Vídeo" },
      audio: { icon: FileAudio, label: "Áudio" },
      voice: { icon: FileAudio, label: "Gravação de Voz" },
      document: { icon: FileText, label: "Documento" },
      pdf: { icon: FileText, label: "PDF" },
      contact: { icon: Contact, label: "Contato" },
      location: { icon: MapPin, label: "Localização" },
      sticker: { icon: FileImage, label: "Figurinha" },
      gif: { icon: FileImage, label: "GIF" },
    };

    return typeMap[type] || { icon: File, label: "Arquivo" };
  }, []);

  const parseMediaString = useCallback(
    (msg) => {
      if (!msg) return null;

      if (msg.startsWith("media:")) {
        const payload = msg.slice(6);
        const parts = payload.split("|");
        const type = parts[0];
        const filenameOrPlaceholder = parts[1] || "";
        const rawCaption = parts.length > 2 ? parts.slice(2).join("|") : "";
        const trimmedCaption = rawCaption.replace(/^\|+|\|+$/g, "").trim();

        const typeInfo = getMediaTypeInfo(type);
        return {
          ...typeInfo,
          caption:
            trimmedCaption &&
            !trimmedCaption.match(
              /^\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx)$/i
            )
              ? trimmedCaption
              : "",
          filename: filenameOrPlaceholder,
        };
      }

      return null;
    },
    [getMediaTypeInfo]
  );

  const getLastMessagePlainText = useCallback(
    (msg) => {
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
        const parts = payload.split("|");
        const type = parts[0];
        const rawCaption = parts.length > 2 ? parts.slice(2).join("|") : "";
        const caption = rawCaption.replace(/^\|+|\|+$/g, "").trim();
        const { label } = getMediaTypeInfo(type);

        if (
          caption &&
          !caption.match(
            /^(?:\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx))$/i
          )
        ) {
          return `${label}: ${caption}`;
        }
        return label;
      }

      return msg;
    },
    [parseMediaString, getMediaTypeInfo]
  );

  const renderLastMessage = useCallback(
    (msg) => {
      if (!msg) return "";

      if (msg === "Contato" || msg.startsWith("Contato:")) {
        const contactName =
          msg === "Contato" ? "" : msg.replace("Contato:", "").trim();
        return (
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            <Contact size={12} />
            <span>Contato{contactName ? `: ${contactName}` : ""}</span>
          </span>
        );
      }

      const mediaInfo = parseMediaString(msg);
      if (mediaInfo) {
        const { icon: Icon, label, caption } = mediaInfo;
        return (
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            <Icon size={12} />
            <span>
              {label}
              {caption ? `: ${caption}` : ""}
            </span>
          </span>
        );
      }

      if (msg.startsWith("media:")) {
        const payload = msg.slice(6);
        const parts = payload.split("|");
        const type = parts[0];
        const rawCaption = parts.length > 2 ? parts.slice(2).join("|") : "";
        const caption = rawCaption.replace(/^\|+|\|+$/g, "").trim();

        const typeInfo = getMediaTypeInfo(type);
        const { icon: Icon, label } = typeInfo;

        return (
          <span
            style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
          >
            <Icon size={12} />
            <span>
              {label}
              {caption &&
              !caption.match(
                /^(?:\d+\.(mp3|ogg|wav|m4a|opus|webm|jpg|png|mp4|pdf|doc|docx))$/i
              )
                ? `: ${caption}`
                : ""}
            </span>
          </span>
        );
      }

      const cleanMessage = msg.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      const truncatedMessage =
        cleanMessage.length > 30
          ? cleanMessage.substring(0, 30) + "..."
          : cleanMessage;

      return (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <MessageSquare size={12} />
          <span>{truncatedMessage}</span>
        </span>
      );
    },
    [parseMediaString, getMediaTypeInfo]
  );

  const formatTime = useCallback((date) => {
    if (!date) return "";

    const parsedDate = parseISO(date);
    if (isSameDay(parsedDate, new Date())) {
      return format(parsedDate, "HH:mm");
    }
    return format(parsedDate, "dd/MM");
  }, []);

  const AllMoments = useMemo(() => {
    if (tickets && tickets.length > 0) {
      const ticketsByUser = tickets.reduce((acc, ticket) => {
        const usr = ticket.user;
        if (usr) {
          const index = acc.findIndex((group) => group.user.id === usr.id);
          if (index === -1) {
            acc.push({ user: usr, userTickets: [ticket] });
          } else {
            acc[index].userTickets.push(ticket);
          }
        }
        return acc;
      }, []);
      const pendingTickets = tickets.filter((ticket) => !ticket.user);
      if (pendingTickets.length > 0) {
        ticketsByUser.push({
          user: { name: "Pendentes", id: "pending" },
          userTickets: pendingTickets,
          isPending: true,
        });
      }

      return (
        <div className={classes.kanbanGridContainer}>
          {ticketsByUser.map((group, idx) => (
            <div key={idx} className={classes.kanbanColumn}>
              <div className={classes.columnHeader}>
                <div className={classes.columnHeaderWrapper}>
                  {group.isPending ? (
                    <Avatar className={classes.userAvatar}>
                      <Users className={classes.lucideIcon} />
                    </Avatar>
                  ) : (
                    <Avatar
                      className={classes.userAvatar}
                      alt={group.user.name}
                      src={
                        group.user.profileImage
                          ? `${backendUrl}/public/company${companyId}/user/${group.user.profileImage}`
                          : null
                      }
                    >
                      <User className={classes.lucideIcon} />
                    </Avatar>
                  )}
                  <Tooltip title={group.user.name} arrow>
                    <span className={classes.userName}>
                      {group.user.name.length > 18
                        ? group.user.name.substring(0, 18) + "..."
                        : group.user.name}
                    </span>
                  </Tooltip>
                </div>
                <div className={classes.ticketCount}>
                  {group.isPending && (
                    <AlertTriangle
                      className={classes.lucideIcon}
                      style={{ color: "#FFA726" }}
                    />
                  )}
                  <span className={classes.countBadge}>
                    {group.userTickets.length}
                  </span>
                </div>
              </div>
              <div className={classes.ticketsContainer}>
                {group.userTickets.length === 0 ? (
                  <div className={classes.emptyState}>
                    <MessageCircle className={classes.emptyIcon} />
                    <Typography variant="caption" color="textSecondary">
                      Nenhum ticket
                    </Typography>
                  </div>
                ) : (
                  group.userTickets.map((ticket) => (
                    <div key={ticket.id} className={classes.ticketCard}>
                      <div className={classes.ticketHeader}>
                        <Tooltip title={ticket.contact.name} arrow>
                          <span className={classes.contactName}>
                            {ticket.contact.name}
                          </span>
                        </Tooltip>
                        <div className={classes.headerActions}>
                          {Number(ticket.unreadMessages) > 0 && (
                            <Badge
                              className={classes.unreadBadge}
                              badgeContent={ticket.unreadMessages}
                            />
                          )}
                          <Tooltip title="Visualizar ticket" arrow>
                            <IconButton
                              className={classes.viewButton}
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewTicket(ticket.uuid);
                              }}
                            >
                              <Eye className={classes.lucideIcon} />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </div>

                      {ticket.lastMessage && (
                        <Tooltip
                          title={getLastMessagePlainText(ticket.lastMessage)}
                          arrow
                        >
                          <div className={classes.lastMessage}>
                            {renderLastMessage(ticket.lastMessage)}
                          </div>
                        </Tooltip>
                      )}

                      <div className={classes.ticketFooter}>
                        <div className={classes.timeContainer}>
                          <Clock className={classes.lucideIcon} />
                          <span
                            className={
                              Number(ticket.unreadMessages) > 0
                                ? classes.timeTextUnread
                                : classes.timeText
                            }
                          >
                            {formatTime(ticket.updatedAt)}
                          </span>
                        </div>

                        <div className={classes.badgesContainer}>
                          <Tooltip
                            title={`Fila: ${ticket.queue?.name || "SEM FILA"}`}
                            arrow
                          >
                            <Chip
                              className={classes.queueChip}
                              size="small"
                              icon={
                                <GitBranch className={classes.lucideIcon} />
                              }
                              label={
                                ticket.queue?.name?.length > 5
                                  ? ticket.queue.name.substring(0, 5) + "..."
                                  : ticket.queue?.name || "SEM"
                              }
                              style={{
                                backgroundColor:
                                  ticket.queue?.color || "#78909C",
                                color: "#fff",
                              }}
                            />
                          </Tooltip>

                          <Tooltip
                            title={`Conexão: ${
                              ticket?.whatsapp?.name || "SEM CONEXÃO"
                            }`}
                            arrow
                          >
                            <IconButton
                              className={classes.connectionButton}
                              size="small"
                            >
                              <Wifi className={classes.lucideIcon} />
                            </IconButton>
                          </Tooltip>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className={classes.emptyState}>
        <Users className={classes.emptyIcon} />
        <Typography variant="h6" color="textSecondary">
          Nenhum ticket encontrado
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Os tickets aparecerão aqui quando estiverem disponíveis
        </Typography>
      </div>
    );
  }, [
    tickets,
    classes,
    companyId,
    handleViewTicket,
    renderLastMessage,
    formatTime,
    getLastMessagePlainText,
  ]);

  return (
    <Fragment>
      <Grid container spacing={2}>
        <Grid item xs={12}>
          {AllMoments}
        </Grid>
      </Grid>
    </Fragment>
  );
};

export default MomentsUser;
