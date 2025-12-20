import React, {
  useState,
  useRef,
  useEffect,
  useContext,
  useCallback,
  useMemo,
} from "react";
import { useTheme } from "@material-ui/core/styles";
import { useHistory } from "react-router-dom";
import { format } from "date-fns";
import useSound from "use-sound";

import Popover from "@material-ui/core/Popover";
import List from "@material-ui/core/List";
import ListItem from "@material-ui/core/ListItem";
import ListItemText from "@material-ui/core/ListItemText";
import { makeStyles } from "@material-ui/core/styles";
import Typography from "@material-ui/core/Typography";

import TicketListItem from "../TicketListItem";
import useTickets from "../../hooks/useTickets";
import alertSound from "../../assets/sound.mp3";
import { AuthContext } from "../../context/Auth/AuthContext";
import { i18n } from "../../translate/i18n";
import { resolveContactAvatar } from "../../utils/avatar";
import toastError from "../../errors/toastError";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import Favicon from "react-favicon";
import defaultLogoFavicon from "../../assets/favicon.ico";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import IconButtonWithTooltip from "../ui/IconButtonWithTooltip";
import { Bell } from "lucide-react";

const useStyles = makeStyles((theme) => ({
  tabContainer: {
    overflowY: "auto",
    maxHeight: 350,
    scrollbarWidth: "none",
    "&::-webkit-scrollbar": {
      display: "none",
    },
    "-ms-overflow-style": "none",
    ...theme.scrollbarStyles,
    padding: theme.spacing(0, 0.25),
  },
  popoverPaper: {
    width: "100%",
    maxWidth: 350,
    marginLeft: theme.spacing(2),
    marginRight: theme.spacing(1),
    [theme.breakpoints.down("sm")]: {
      maxWidth: 270,
      marginLeft: theme.spacing(1),
      marginRight: theme.spacing(1),
    },
  },
  noShadow: {
    boxShadow: "none !important",
  },
  popoverHeader: {
    backgroundColor:
      theme.palette.type === "dark"
        ? theme.palette.tabHeaderDark
        : theme.palette.tabHeaderLight,
    color: theme.palette.type === "dark" ? "#fff" : "#000",
    padding: theme.spacing(0.5, 1.5),
    fontSize: "14px",
    fontWeight: "bold",
    borderBottom: `1px solid ${
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.15)"
        : "rgba(0,0,0,0.1)"
    }`,
  },
  emptyList: {
    padding: theme.spacing(1.5),
    textAlign: "center",
    color:
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.7)"
        : "rgba(0,0,0,0.6)",
    fontSize: "13px",
  },
  notificationContainer: {
    width: "100%",
  },
  notificationTicket: {
    width: "100%",
    cursor: "pointer",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  ticketItemContainer: {
    margin: theme.spacing(0.25, 0),
    borderRadius: theme.shape.borderRadius,
    [theme.breakpoints.down("sm")]: {
      margin: theme.spacing(0.25, 0),
    },
  },
}));

const NotificationsPopOver = React.memo(({ volume }) => {
  const classes = useStyles();
  const theme = useTheme();
  const history = useHistory();
  const { user, socket } = useContext(AuthContext);
  const { profile, queues } = user;

  const ticketIdUrl = +history.location.pathname.split("/")[2];
  const ticketIdRef = useRef(ticketIdUrl);
  const anchorEl = useRef();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const { get: getSetting } = useCompanySettings();
  const { setTabOpen } = useContext(TicketsContext);

  const [showTicketWithoutQueue, setShowTicketWithoutQueue] = useState(false);
  const [showNotificationPending, setShowNotificationPending] = useState(true);
  const [showGroupNotification, setShowGroupNotification] = useState(false);
  const showGroupNotificationRef = useRef(false); // Ref para manter valor atualizado

  const [desktopNotifications, setDesktopNotifications] = useState([]);

  const { tickets } = useTickets({
    status: "pending",
  });

  const normalizedVolume = useMemo(() => {
    const vol = typeof volume === "number" ? volume : Number(volume) || 1;
    return Math.max(0, Math.min(1, vol));
  }, [volume]);

  const soundAlertRef = useRef();
  const handleNotificationsRef = useRef(null);

  const [play] = useSound(alertSound, {
    volume: normalizedVolume,
    interrupt: true,
  });

  useEffect(() => {
    soundAlertRef.current = () => play();
  }, [play, normalizedVolume]);

  const historyRef = useRef(history);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    const unlisten = history.listen((location) => {
      const currentId = +String(location.pathname || "").split("/")[2];
      ticketIdRef.current = currentId;
    });
    return () => {
      if (typeof unlisten === "function") unlisten();
    };
  }, [history]);

  useEffect(() => {
    if (!("Notification" in window)) {
    } else {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!Array.isArray(tickets)) return;

    const filteredTickets = tickets.filter((ticket) => {
      if (ticket.isGroup) {
        return (
          showGroupNotification &&
          ticket.whatsapp?.groupAsTicket === "enabled" &&
          ticket.status === "pending"
        );
      }
      return ticket.status === "pending";
    });

    setNotifications(filteredTickets);
  }, [tickets, showGroupNotification]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const setting = await getSetting({
          column: "showNotificationPending",
        });

        if (setting.showNotificationPending === true) {
          setShowNotificationPending(true);
        }

        if (user.allTicket === "enabled") {
          setShowTicketWithoutQueue(true);
        }
        // Usar showGroupNotifications se disponível, caso contrário usar allowGroup (retrocompatibilidade)
        if (user.showGroupNotifications !== undefined) {
          // Campo existe: usar o valor diretamente
          const shouldShow = user.showGroupNotifications === true;
          setShowGroupNotification(shouldShow);
          showGroupNotificationRef.current = shouldShow; // Atualizar ref também
        } else {
          // Retrocompatibilidade: se showGroupNotifications não existe, usar allowGroup
          const shouldShow = user.allowGroup === true;
          setShowGroupNotification(shouldShow);
          showGroupNotificationRef.current = shouldShow; // Atualizar ref também
        }
      } catch (err) {
        toastError(err);
      }
    };

    fetchSettings();
  }, [getSetting, user, user?.showGroupNotifications, user?.allowGroup]);

  const handleNotifications = useCallback(
    (data) => {
      const { message, contact, ticket } = data;

      // Verificar se é grupo e se notificações de grupos estão desabilitadas
      if (ticket?.isGroup) {
        const userShowGroupNotifications = user?.showGroupNotifications !== undefined 
          ? user.showGroupNotifications === true 
          : (user?.allowGroup === true); // Retrocompatibilidade
        
        if (!userShowGroupNotifications || showGroupNotification === false) {
          // Não notificar grupos se showGroupNotifications estiver desabilitado
          return;
        }
      }

      const options = {
        body: `${message.body} - ${format(new Date(), "HH:mm")}`,
        icon: resolveContactAvatar(contact),
        tag: ticket.id,
        renotify: true,
      };
      const notification = new Notification(
        `${i18n.t("tickets.notification.message")} ${contact.name}`,
        options
      );

      notification.onclick = (e) => {
        e.preventDefault();
        window.focus();
        setTabOpen(ticket.status);
        historyRef.current.push(`/tickets/${ticket.uuid}`);
      };

      setDesktopNotifications((prevState) => {
        const notificationIndex = prevState.findIndex(
          (n) => n.tag === notification.tag
        );
        if (notificationIndex !== -1) {
          prevState[notificationIndex] = notification;
          return [...prevState];
        }
        return [notification, ...prevState];
      });

      if (soundAlertRef.current) {
        soundAlertRef.current();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setTabOpen, historyRef, normalizedVolume, user, showGroupNotification]
  );

  useEffect(() => {
    handleNotificationsRef.current = handleNotifications;
  }, [handleNotifications]);

  useEffect(() => {
    const companyId = user.companyId;
    if (user.id) {
      const onConnectNotificationsPopover = () => {
        socket.emit("joinNotification");
      };

      const onCompanyTicketNotificationsPopover = (data) => {
        if (data.action === "update" && data.ticket) {
          if (data.ticket.status !== "pending") {
            setNotifications((prevState) =>
              prevState.filter((t) => t.id !== data.ticket.id)
            );

            setDesktopNotifications((prevState) => {
              const notificationIndex = prevState.findIndex(
                (n) => n.tag === String(data.ticket.id)
              );
              if (notificationIndex !== -1) {
                prevState[notificationIndex].close();
                prevState.splice(notificationIndex, 1);
                return [...prevState];
              }
              return prevState;
            });
          } else {
            setNotifications((prevState) => {
              const ticketIndex = prevState.findIndex(
                (t) => t.id === data.ticket.id
              );
              if (ticketIndex !== -1) {
                const updatedTickets = [...prevState];
                updatedTickets[ticketIndex] = data.ticket;
                return updatedTickets;
              }
              return [...prevState, data.ticket];
            });
          }
        }

        if (data.action === "delete") {
          setNotifications((prevState) => {
            const ticketIndex = prevState.findIndex(
              (t) => t.id === data.ticketId
            );
            if (ticketIndex !== -1) {
              const updated = [...prevState];
              updated.splice(ticketIndex, 1);
              return updated;
            }
            return prevState;
          });

          setDesktopNotifications((prevState) => {
            const notificationIndex = prevState.findIndex(
              (n) => n.tag === String(data.ticketId)
            );
            if (notificationIndex !== -1) {
              prevState[notificationIndex].close();
              const updated = [...prevState];
              updated.splice(notificationIndex, 1);
              return updated;
            }
            return prevState;
          });
        }
      };

      const onCompanyAppMessageNotificationsPopover = (data) => {
        // BLOQUEIO PRINCIPAL: Verificar grupos ANTES de qualquer processamento
        if (data.ticket?.isGroup) {
          // Verificar showGroupNotifications diretamente do user (sempre usar valor mais atualizado)
          const userShowGroupNotifications = user?.showGroupNotifications !== undefined 
            ? user.showGroupNotifications === true 
            : (user?.allowGroup === true); // Retrocompatibilidade
          
          // Usar ref para garantir valor atualizado (não depende de closure)
          const currentShowGroupNotification = showGroupNotificationRef.current;
          
          // Se notificações de grupos estiverem desabilitadas, bloquear COMPLETAMENTE
          // Verificar AMBOS: ref (valor atualizado) E valor do user (para garantir)
          if (currentShowGroupNotification === false || !userShowGroupNotifications) {
            // Bloquear completamente - não processar nada, não tocar som, não mostrar notificação
            return;
          }
        }

        let pendingBeepPlayed = false;

        // Para grupos, aceitar status "group" ou "pending"
        // Para não-grupos, aceitar apenas "pending"
        const isGroup = data.ticket?.isGroup === true;
        const validStatus = isGroup 
          ? (data.ticket?.status === "pending" || data.ticket?.status === "group")
          : (data.ticket?.status === "pending");

        if (
          data.action === "create" &&
          validStatus &&
          !data.message.fromMe &&
          (data.ticket?.userId === user?.id || !data.ticket?.userId) &&
          (user?.queues?.some((queue) => queue.id === data.ticket.queueId) ||
            (!data.ticket.queueId && showTicketWithoutQueue === true)) &&
          !["lgpd", "nps"].includes(data.ticket?.status) &&
          (isGroup ? showGroupNotificationRef.current : showNotificationPending === true)
        ) {

          setNotifications((prevState) => {
            const ticketIndex = prevState.findIndex(
              (t) => t.id === data.ticket.id
            );
            if (ticketIndex !== -1) {
              const updatedTickets = [...prevState];
              updatedTickets[ticketIndex] = data.ticket;
              return updatedTickets;
            }
            return [data.ticket, ...prevState];
          });

          const shouldNotNotificate =
            (data.message.ticketId === ticketIdRef.current &&
              document.visibilityState === "visible") ||
            (data.ticket.userId && data.ticket.userId !== user?.id);

          if (shouldNotNotificate !== true && handleNotificationsRef.current) {
            handleNotificationsRef.current(data);
            pendingBeepPlayed = true;
          }
        }

        if (
          data.action === "create" &&
          !data.message.fromMe &&
          !data.ticket?.isGroup &&
          !["lgpd", "nps"].includes(data.ticket?.status) &&
          (data.ticket?.userId === user?.id || !data.ticket?.userId) &&
          (user?.queues?.some((queue) => queue.id === data.ticket.queueId) ||
            (!data.ticket.queueId && showTicketWithoutQueue === true))
        ) {
          const isSameVisibleTicket =
            data.message.ticketId === ticketIdRef.current &&
            document.visibilityState === "visible";

          if (!isSameVisibleTicket && !pendingBeepPlayed) {
            if (soundAlertRef.current) {
              soundAlertRef.current();
            }
          }
        }
      };

      socket.on("connect", onConnectNotificationsPopover);
      socket.on(
        `company-${companyId}-ticket`,
        onCompanyTicketNotificationsPopover
      );
      socket.on(
        `company-${companyId}-appMessage`,
        onCompanyAppMessageNotificationsPopover
      );

      return () => {
        socket.off("connect", onConnectNotificationsPopover);
        socket.off(
          `company-${companyId}-ticket`,
          onCompanyTicketNotificationsPopover
        );
        socket.off(
          `company-${companyId}-appMessage`,
          onCompanyAppMessageNotificationsPopover
        );
      };
    }
  }, [
    user,
    profile,
    queues,
    showTicketWithoutQueue,
    socket,
    showNotificationPending,
    showGroupNotification,
  ]);

  const handleClick = useCallback(() => {
    setIsOpen((prevState) => !prevState);
  }, []);

  const handleClickAway = useCallback(() => {
    if (!modalOpen) {
      setIsOpen(false);
    }
  }, [modalOpen]);

  const handleNotificationClick = useCallback(
    (ticket) => {
      setIsOpen(false);

      setTimeout(() => {
        if (setTabOpen) {
          setTabOpen(ticket.status);
        }
      }, 10);
    },
    [setTabOpen]
  );

  const NotificationTicket = useCallback(
    ({ children, ticket }) => {
      return (
        <div
          className={classes.notificationTicket}
          onClick={() => handleNotificationClick(ticket)}
        >
          <div className={classes.ticketItemContainer}>{children}</div>
        </div>
      );
    },
    [
      handleNotificationClick,
      classes.notificationTicket,
      classes.ticketItemContainer,
    ]
  );

  const browserNotification = useMemo(() => {
    const numbers = "⓿➊➋➌➍➎➏➐➑➒➓⓫⓬⓭⓮⓯⓰⓱⓲⓳⓴";
    if (notifications.length > 0) {
      if (notifications.length < 21) {
        document.title =
          numbers.substring(notifications.length, notifications.length + 1) +
          " - " +
          (theme.appName || "...");
      } else {
        document.title =
          "(" + notifications.length + ")" + (theme.appName || "...");
      }
    } else {
      document.title = theme.appName || "...";
    }
    return (
      <>
        <Favicon
          animated={true}
          url={
            theme?.appLogoFavicon ? theme.appLogoFavicon : defaultLogoFavicon
          }
          alertCount={notifications.length}
          iconSize={195}
        />
      </>
    );
  }, [notifications.length, theme.appName, theme.appLogoFavicon]);

  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const badgeProps = useMemo(
    () => ({
      color: "secondary",
      variant: "dot",
      invisible: unreadNotifications === 0,
    }),
    [unreadNotifications]
  );

  const renderNotifications = useMemo(() => {
    if (notifications.length === 0) {
      return (
        <ListItem>
          <ListItemText>
            <Typography className={classes.emptyList}>
              {i18n.t("notifications.noTickets") ||
                "Nenhuma notificação disponível"}
            </Typography>
          </ListItemText>
        </ListItem>
      );
    }

    return notifications.map((ticket) => (
      <NotificationTicket key={ticket.id} ticket={ticket}>
        <TicketListItem
          ticket={ticket}
          setTabOpen={setTabOpen}
          setModalOpen={setModalOpen}
          hideLastMessage
        />
      </NotificationTicket>
    ));
  }, [notifications, classes.emptyList, setTabOpen, setModalOpen]);

  return (
    <>
      {browserNotification}

      <div ref={anchorEl}>
        <IconButtonWithTooltip
          icon={Bell}
          tooltip={`${i18n.t("notifications.title")}${
            desktopNotifications.length > 0
              ? ` (${desktopNotifications.length})`
              : ""
          }`}
          onClick={handleClick}
          aria-label={i18n.t("notifications.title")}
          badgeProps={badgeProps}
        />
      </div>
      <Popover
        disableScrollLock
        open={isOpen}
        anchorEl={anchorEl.current}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
        classes={{ paper: classes.popoverPaper }}
        onClose={handleClickAway}
      >
        <div
          className={classes.popoverHeader}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="subtitle2">
            {i18n.t("notifications.title") || "Notificações Pendentes"}
          </Typography>
        </div>
        <div className={classes.notificationContainer}>
          <List dense disablePadding className={classes.tabContainer}>
            {renderNotifications}
          </List>
        </div>
      </Popover>
    </>
  );
});

export default NotificationsPopOver;
