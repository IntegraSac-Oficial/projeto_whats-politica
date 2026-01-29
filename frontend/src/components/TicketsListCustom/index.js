import React, {
  useState,
  useEffect,
  useReducer,
  useContext,
  useMemo,
  useRef,
  useCallback,
} from "react";

import { makeStyles } from "@material-ui/core/styles";
import List from "@material-ui/core/List";
import Paper from "@material-ui/core/Paper";

import TicketListItemCustom from "../TicketListItemCustom";
import TicketsListSkeleton from "../TicketsListSkeleton";

import useTickets from "../../hooks/useTickets";
import { i18n } from "../../translate/i18n";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  ticketsListWrapper: {
    position: "relative",
    display: "flex",
    height: "100%",
    flexDirection: "column",
    overflow: "hidden",
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },

  ticketsList: {
    flex: 1,
    maxHeight: "100%",
    overflowY: "scroll",
    ...theme.scrollbarStyles,
    padding: "2px",
    "& .MuiList-root": {
      display: "flex",
      flexDirection: "column",
      gap: "2px",
      padding: 0,
    },
  },

  ticketsListHeader: {
    color: `${theme.palette.primary.main}20`,
    zIndex: 2,
    backgroundColor: "white",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },

  ticketsCount: {
    fontWeight: "normal",
    color: `${theme.palette.primary.main}20`,
    marginLeft: "8px",
    fontSize: "14px",
  },

  noTicketsText: {
    textAlign: "center",
    color: `${theme.palette.primary.main}20`,
    fontSize: "14px",
    lineHeight: "1.4",
  },

  noTicketsTitle: {
    textAlign: "center",
    fontSize: "16px",
    fontWeight: "600",
    margin: "0px",
  },

  noTicketsDiv: {
    display: "flex",
    margin: 40,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
  },
}));

const ticketSortAsc = (a, b) => {
  if (a.updatedAt < b.updatedAt) {
    return -1;
  }
  if (a.updatedAt > b.updatedAt) {
    return 1;
  }
  return 0;
};

const ticketSortDesc = (a, b) => {
  if (a.updatedAt > b.updatedAt) {
    return -1;
  }
  if (a.updatedAt < b.updatedAt) {
    return 1;
  }
  return 0;
};

const reducer = (state, action) => {
  const { sortDir } = action;
  if (action.type === "LOAD_TICKETS") {
    const newTickets = action.payload;

    const updatedState = [];
    newTickets.forEach((ticket) => {
      updatedState.push(ticket);
    });

    if (sortDir && ["ASC", "DESC"].includes(sortDir)) {
      sortDir === "ASC"
        ? updatedState.sort(ticketSortAsc)
        : updatedState.sort(ticketSortDesc);
    }
    return updatedState;
  }

  if (action.type === "RESET_UNREAD") {
    const ticketId = action.payload;
    const ticketIndex = state.findIndex((t) => t.id === ticketId);
    if (ticketIndex !== -1) {
      state[ticketIndex].unreadMessages = 0;
    }
    if (sortDir && ["ASC", "DESC"].includes(sortDir)) {
      state.sort(sortDir === "ASC" ? ticketSortAsc : ticketSortDesc);
    }
    return [...state];
  }

  if (action.type === "UPDATE_TICKET") {
    const ticket = action.payload;
    const ticketList = [...state];
    const ticketIndex = ticketList.findIndex((t) => t.id === ticket.id);

    if (ticketIndex !== -1) {
      // Preservar unreadMessages se não estiver no payload (para evitar sobrescrever com undefined)
      // Usar !== undefined E !== null para garantir que 0 seja tratado corretamente
      const unreadMessages = 
        ticket.unreadMessages !== undefined && ticket.unreadMessages !== null
          ? ticket.unreadMessages 
          : ticketList[ticketIndex].unreadMessages;
      
      ticketList[ticketIndex] = {
        ...ticketList[ticketIndex],
        ...ticket,
        unreadMessages, // Usar valor preservado ou do payload
        queue: ticket.queue || ticketList[ticketIndex].queue,
        user: ticket.user || ticketList[ticketIndex].user,
        contact: ticket.contact || ticketList[ticketIndex].contact,
        tags: ticket.tags || ticketList[ticketIndex].tags,
      };
    } else {
      ticketList.unshift(ticket);
    }
    if (sortDir && ["ASC", "DESC"].includes(sortDir)) {
      ticketList.sort(sortDir === "ASC" ? ticketSortAsc : ticketSortDesc);
    }
    return ticketList;
  }

  if (action.type === "UPDATE_TICKET_UNREAD_MESSAGES") {
    const ticket = action.payload;
    const ticketList = [...state];
    const listStatusForUnread = action.status;

    const ticketIndex = ticketList.findIndex((t) => t.id === ticket.id);
    if (ticketIndex !== -1) {
      // Usar o valor do ticket se existir, senão incrementar o valor atual
      // Usar !== undefined/null para não tratar 0 como falsy
      const newUnreadMessages = 
        ticket.unreadMessages !== undefined && ticket.unreadMessages !== null
          ? ticket.unreadMessages
          : (ticketList[ticketIndex].unreadMessages || 0) + 1;
      
      ticketList[ticketIndex] = {
        ...ticketList[ticketIndex],
        ...ticket,
        unreadMessages: newUnreadMessages,
      };
      ticketList.unshift(ticketList.splice(ticketIndex, 1)[0]);
    } else {
      if (ticket.status === listStatusForUnread) {
        ticketList.unshift(ticket);
      }
    }
    if (sortDir && ["ASC", "DESC"].includes(sortDir)) {
      ticketList.sort(sortDir === "ASC" ? ticketSortAsc : ticketSortDesc);
    }
    return ticketList;
  }

  if (action.type === "UPDATE_TICKET_CONTACT") {
    const contact = action.payload;
    const ticketList = [...state];
    const ticketIndex = ticketList.findIndex((t) => t.contactId === contact.id);
    if (ticketIndex !== -1) {
      ticketList[ticketIndex].contact = contact;
    }
    return ticketList;
  }

  if (action.type === "DELETE_TICKET") {
    const ticketId = action.payload;
    const updatedState = state.filter((t) => t.id !== ticketId);
    return updatedState;
  }

  if (action.type === "RESET") {
    return [];
  }

  return state;
};

const TicketsListCustom = (props) => {
  const {
    setTabOpen,
    status,
    searchParam,
    searchOnMessages,
    tags,
    users,
    showAll,
    selectedQueueIds,
    updateCount,
    style,
    whatsappIds,
    forceSearch,
    statusFilter,
    userFilter,
    sortTickets,
    onTicketStatusChange,
  } = props;

  const classes = useStyles();
  const [pageNumber, setPageNumber] = useState(1);
  let [ticketsList, dispatch] = useReducer(reducer, []);
  const { user, socket } = useContext(AuthContext);
  const observerRef = useRef(null);
  const loaderRef = useRef(null);
  const ticketsContainerRef = useRef(null);
  const [prevTicketsLength, setPrevTicketsLength] = useState(0);
  const [scrollPosition, setScrollPosition] = useState(0);

  const showTicketWithoutQueue = user.allTicket === "enabled";
  const companyId = user.companyId;

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [
    status,
    searchParam,
    dispatch,
    showAll,
    tags,
    users,
    forceSearch,
    selectedQueueIds,
    whatsappIds,
    statusFilter,
    sortTickets,
    searchOnMessages,
    user?.profile,
    user?.allHistoric,
    user?.allUserChat,
    user?.allTicket,
  ]);

  const { tickets, hasMore, loading, matchingMessages } = useTickets({
    pageNumber,
    searchParam,
    status,
    userId: user.id,
    userProfile: user?.profile,
    userAllHistory: user?.allHistoric,
    userAllChat: user?.allUserChat,
    userAllticket: user?.allTicket,
    showAll,
    searchOnMessages: searchOnMessages ? "true" : "false",
    tags: JSON.stringify(tags),
    users: JSON.stringify(users),
    queueIds: JSON.stringify(selectedQueueIds),
    whatsappIds: JSON.stringify(whatsappIds),
    statusFilter: JSON.stringify(statusFilter),
    userFilter,
    sortTickets,
  });

  useEffect(() => {
    if (companyId) {
      dispatch({
        type: "LOAD_TICKETS",
        payload: tickets,
        userId: user.id,
        userProfile: user?.profile,
        userAllHistory: user?.allHistoric,
        userAllChat: user?.allUserChat,
        userAllticket: user?.allTicket,
        status,
        sortDir: sortTickets,
      });
    }
  }, [
    tickets,
    companyId,
    user.id,
    user?.profile,
    user?.allHistoric,
    user?.allUserChat,
    user?.allTicket,
    status,
    sortTickets,
  ]);

  useEffect(() => {
    const shouldUpdateTicket = (ticket) => {
      return (
        (!ticket?.userId || ticket?.userId === user?.id || showAll) &&
        ((!ticket?.queueId && showTicketWithoutQueue) ||
          selectedQueueIds.indexOf(ticket?.queueId) > -1)
      );
    };

    const notBelongsToUserQueues = (ticket) =>
      ticket.queueId && selectedQueueIds.indexOf(ticket.queueId) === -1;

    const onCompanyTicketTicketsList = (data) => {
      if (data.action === "updateUnread") {
        dispatch({
          type: "RESET_UNREAD",
          payload: data.ticketId,
          userId: user.id,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          status: status,
          sortDir: sortTickets,
        });
      }
      if (
        data.action === "update" &&
        shouldUpdateTicket(data.ticket) &&
        data.ticket.status === status
      ) {
        dispatch({
          type: "UPDATE_TICKET",
          payload: data.ticket,
          userId: user.id,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          status: status,
          sortDir: sortTickets,
        });
        if (typeof onTicketStatusChange === "function") {
          onTicketStatusChange();
        }
      }

      if (data.action === "update" && notBelongsToUserQueues(data.ticket)) {
        dispatch({
          type: "DELETE_TICKET",
          payload: data.ticket?.id,
          status: status,
          sortDir: sortTickets,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          userId: user.id,
        });
        if (typeof onTicketStatusChange === "function") {
          onTicketStatusChange();
        }
      }

      if (data.action === "delete") {
        dispatch({
          type: "DELETE_TICKET",
          payload: data?.ticketId,
          status: status,
          sortDir: sortTickets,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          userId: user.id,
        });
        if (typeof onTicketStatusChange === "function") {
          onTicketStatusChange();
        }
      }
    };

    const onCompanyAppMessageTicketsList = (data) => {
      if (
        data.action === "create" &&
        shouldUpdateTicket(data.ticket) &&
        data.ticket.status === status
      ) {
        // Não processar unreadMessages aqui - o evento 'ticket' com action 'update'
        // já atualiza o contador corretamente. Este evento só deve atualizar a última mensagem.
        // Remover unreadMessages do payload para que o reducer preserve o valor atual
        const { unreadMessages, ...ticketWithoutUnread } = data.ticket;
        
        dispatch({
          type: "UPDATE_TICKET",
          payload: ticketWithoutUnread, // Sem unreadMessages, o reducer preserva o valor atual
          status: status,
          userId: user.id,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          sortDir: sortTickets,
        });
      }
    };

    const onCompanyContactTicketsList = (data) => {
      if (data.action === "update" && data.contact) {
        dispatch({
          type: "UPDATE_TICKET_CONTACT",
          payload: data.contact,
          userId: user.id,
          userProfile: user?.profile,
          userAllHistory: user?.allHistoric,
          userAllChat: user?.allUserChat,
          userAllticket: user?.allTicket,
          status: status,
          sortDir: sortTickets,
        });
      }
    };

    const onConnectTicketsList = () => {
      if (status) {
        socket.emit("joinTickets", status);
      } else {
        socket.emit("joinNotification");
      }
    };

    socket.on("connect", onConnectTicketsList);
    socket.on(`company-${companyId}-ticket`, onCompanyTicketTicketsList);
    socket.on(
      `company-${companyId}-appMessage`,
      onCompanyAppMessageTicketsList
    );
    socket.on(`company-${companyId}-contact`, onCompanyContactTicketsList);

    return () => {
      if (status) {
        socket.emit("leaveTickets", status);
      } else {
        socket.emit("leaveNotification");
      }
      socket.off("connect", onConnectTicketsList);
      socket.off(`company-${companyId}-ticket`, onCompanyTicketTicketsList);
      socket.off(
        `company-${companyId}-appMessage`,
        onCompanyAppMessageTicketsList
      );
      socket.off(`company-${companyId}-contact`, onCompanyContactTicketsList);
    };
  }, [
    status,
    showAll,
    user?.id,
    selectedQueueIds,
    sortTickets,
    showTicketWithoutQueue,
    onTicketStatusChange,
    socket,
    companyId,
    user?.profile,
    user?.allHistoric,
    user?.allUserChat,
    user?.allTicket,
  ]);

  useEffect(() => {
    if (typeof updateCount === "function") {
      updateCount(ticketsList.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketsList]);

  const loadMore = useCallback(() => {
    if (hasMore && !loading && tickets.length > 0) {
      setPageNumber((prevState) => prevState + 1);
    }
  }, [hasMore, loading, tickets]);

  useEffect(() => {
    let observer;

    try {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }

      const observerCallback = (entries) => {
        const [entry] = entries;
        if (entry && entry.isIntersecting && hasMore && !loading) {
          loadMore();
        }
      };

      observer = new IntersectionObserver(observerCallback, {
        root: null,
        rootMargin: "100px",
        threshold: 0.1,
      });

      observerRef.current = observer;

      if (loaderRef.current && hasMore) {
        observer.observe(loaderRef.current);
      }
    } catch (err) {}

    return () => {
      try {
        if (observer) {
          observer.disconnect();
        }
      } catch (err) {}
    };
  }, [hasMore, loading, loadMore]);

  useEffect(() => {
    if (
      ticketsContainerRef.current &&
      ticketsList.length > prevTicketsLength &&
      prevTicketsLength > 0
    ) {
      setTimeout(() => {
        if (ticketsContainerRef.current) {
          ticketsContainerRef.current.scrollTop = scrollPosition;
        }
      }, 100);
    }

    setPrevTicketsLength(ticketsList.length);
  }, [ticketsList, prevTicketsLength, scrollPosition]);

  const handleContainerScroll = useCallback((e) => {
    if (e && e.currentTarget) {
      setScrollPosition(e.currentTarget.scrollTop);
    }
  }, []);

  const filteredTicketsByStatus = useMemo(() => {
    if (status && status !== "search") {
      return ticketsList.filter((ticket) => ticket.status === status);
    }
    return ticketsList;
  }, [ticketsList, status]);

  const renderedTicketItems = useMemo(() => {
    return filteredTicketsByStatus.map((ticket, index) => {
      if (!ticket) return null;
      const key = ticket.id || `temp-${index}`;
      // Passar mensagens encontradas para navegação ao clicar
      const ticketMatchingMessages = matchingMessages?.[ticket.id] || [];
      const searchTermToPass = searchOnMessages && searchParam ? searchParam : null;
      return (
        <TicketListItemCustom
          ticket={ticket}
          key={key}
          setTabOpen={setTabOpen}
          matchingMessages={ticketMatchingMessages}
          searchTerm={searchTermToPass}
        />
      );
    });
  }, [filteredTicketsByStatus, setTabOpen, matchingMessages, searchOnMessages, searchParam]);

  useEffect(() => {
    if (typeof onTicketStatusChange !== "function") return;
    const t = setTimeout(() => onTicketStatusChange(), 200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredTicketsByStatus.length]);

  return (
    <Paper className={classes.ticketsListWrapper} style={style}>
      <Paper
        square
        name="closed"
        elevation={0}
        className={classes.ticketsList}
        ref={ticketsContainerRef}
        onScroll={handleContainerScroll}
      >
        <List style={{ paddingTop: 0 }}>
          {filteredTicketsByStatus.length === 0 && !loading ? (
            <div className={classes.noTicketsDiv}>
              <span className={classes.noTicketsTitle}>
                {i18n.t("ticketsList.noTicketsTitle")}
              </span>
              <p className={classes.noTicketsText}>
                {i18n.t("ticketsList.noTicketsMessage")}
              </p>
            </div>
          ) : (
            <>{renderedTicketItems}</>
          )}
          {loading && <TicketsListSkeleton />}
          {hasMore && (
            <div
              ref={loaderRef}
              style={{
                height: "40px",
                width: "100%",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: "10px 0",
              }}
            >
              {!loading && (
                <span style={{ color: "#999", fontSize: "0.8rem" }}>
                  Rolando para carregar mais...
                </span>
              )}
            </div>
          )}
        </List>
      </Paper>
    </Paper>
  );
};

export default TicketsListCustom;
