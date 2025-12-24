import { useState, useEffect, useMemo, useContext } from "react";
import toastError from "../../errors/toastError";
import { format, sub } from "date-fns";
import api from "../../services/api";
import useDebounce from "../useDebounce";
import { socketManager } from "../../context/Socket/SocketContext";
import { AuthContext } from "../../context/Auth/AuthContext";

const useTickets = ({
  searchParam,
  tags,
  users,
  pageNumber,
  status,
  date,
  updatedAt,
  showAll,
  queueIds,
  withUnreadMessages,
  whatsappIds,
  statusFilter,
  forceSearch,
  userFilter,
  sortTickets,
  searchOnMessages,
}) => {
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [count, setCount] = useState(0);
  const [matchingMessages, setMatchingMessages] = useState({}); // Mensagens encontradas por ticketId
  const { user } = useContext(AuthContext);

  const debouncedSearchParam = useDebounce(searchParam, 500);

  const parsedQueueIds = useMemo(() => {
    if (Array.isArray(queueIds)) return queueIds.filter(Boolean);
    try {
      const arr = JSON.parse(queueIds || "[]");
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch (_) {
      return [];
    }
  }, [queueIds]);

  useEffect(() => {
    setTickets([]);
  }, [
    debouncedSearchParam,
    tags,
    users,
    status,
    date,
    updatedAt,
    showAll,
    queueIds,
    withUnreadMessages,
    whatsappIds,
    statusFilter,
    forceSearch,
    sortTickets,
    searchOnMessages,
    user?.allowGroup,
    user?.allHistoric,
    user?.allTicket,
    user?.allUserChat,
    user?.profile,
  ]);

  useEffect(() => {
    setLoading(true);
    const fetchTickets = async () => {
      if (userFilter === undefined || userFilter === null) {
        try {
          const requestShowAll =
            showAll || (status === "closed" && user?.allowGroup === true);
          const { data } = await api.get("/tickets", {
            params: {
              searchParam: debouncedSearchParam,
              pageNumber,
              tags,
              users,
              status,
              date,
              updatedAt,
              showAll: requestShowAll ? "true" : "false",
              queueIds,
              withUnreadMessages,
              whatsapps: whatsappIds,
              statusFilter,
              sortTickets,
              searchOnMessages,
            },
          });

          if (!data || !Array.isArray(data.tickets)) {
            setLoading(false);
            return;
          }

          const postProcess = (arr) => {
            if (status === "closed" && user?.allowGroup === true && !showAll) {
              return arr.filter(
                (t) => t && (t.isGroup === true || t.userId === user?.id)
              );
            }
            return arr;
          };

          // Armazenar mensagens encontradas para navegação ANTES de setar os tickets
          // para garantir que estejam disponíveis quando os tickets forem renderizados
          if (data.matchingMessages) {
            setMatchingMessages((prev) => ({
              ...prev,
              ...data.matchingMessages,
            }));
          }

          setTickets((prevTickets) => {
            if (pageNumber === 1) {
              return postProcess(data.tickets);
            }
            const prevIds = new Set(prevTickets.map((t) => t && t.id));
            const toAppend = data.tickets.filter(
              (t) => t && t.id && !prevIds.has(t.id)
            );
            return postProcess([...prevTickets, ...toAppend]);
          });

          setHasMore(data.hasMore);
          setCount(data.count);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      } else {
        try {
          const { data } = await api.get("/dashboard/moments", {
            params: {
              status,
              showAll,
              queueIds,
              dateStart: format(sub(new Date(), { days: 30 }), "yyyy-MM-dd"),
              dateEnd: format(new Date(), "yyyy-MM-dd"),
              userId: userFilter,
            },
          });

          let filteredTickets = data.filter(
            (item) => item.userId === userFilter
          );
          setTickets(filteredTickets);
          setHasMore(null);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      }
    };
    fetchTickets();
  }, [
    debouncedSearchParam,
    tags,
    users,
    pageNumber,
    status,
    date,
    updatedAt,
    showAll,
    queueIds,
    withUnreadMessages,
    whatsappIds,
    statusFilter,
    forceSearch,
    sortTickets,
    searchOnMessages,
    userFilter,
    user?.allowGroup,
    user?.id,
    user?.allHistoric,
    user?.allTicket,
    user?.allUserChat,
    user?.profile,
  ]);

  useEffect(() => {
    if (!user?.companyId) return;

    const socket = socketManager.GetSocket();
    const companyId = user.companyId;

    const handleTicketUpdate = (data) => {
      if (data.action === "update") {
        setTickets((prevTickets) => {
          const ticketIndex = prevTickets.findIndex(
            (t) => t.id === data.ticket.id
          );
          if (ticketIndex !== -1) {
            const updatedTickets = [...prevTickets];
            updatedTickets[ticketIndex] = data.ticket;
            if (sortTickets === "updatedAt") {
              updatedTickets.sort(
                (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
              );
            }
            return updatedTickets;
          }
          return prevTickets;
        });
      }
      if (data.action === "create") {
        setTickets((prevTickets) => {
          const matchesCurrentStatus = status
            ? data.ticket.status === status
            : true;
          const matchesQueueIds =
            parsedQueueIds.length > 0
              ? parsedQueueIds.includes(data.ticket.queueId)
              : true;

          if (matchesCurrentStatus && matchesQueueIds) {
            const newTicketArray = [data.ticket, ...prevTickets];
            if (sortTickets === "updatedAt") {
              newTicketArray.sort(
                (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
              );
            }
            return newTicketArray;
          }
          return prevTickets;
        });
      }
      if (data.action === "delete") {
        setTickets((prevTickets) =>
          prevTickets.filter((ticket) => ticket.id !== data.ticketId)
        );
      }
    };

    const eventName = `company-${companyId}-ticket`;
    socket.on(eventName, handleTicketUpdate);

    return () => {
      socket.off(eventName, handleTicketUpdate);
    };
  }, [user?.companyId, sortTickets, status, parsedQueueIds]);

  const processedTickets = useMemo(() => {
    return tickets;
  }, [tickets]);

  return { tickets: processedTickets, loading, hasMore, count, matchingMessages };
};

export default useTickets;
