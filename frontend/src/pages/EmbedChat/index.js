import React, { useEffect, useState, useContext, useCallback } from "react";
import { useHistory, useLocation, useParams } from "react-router-dom";
import { makeStyles } from "@material-ui/core/styles";
import { CircularProgress, Typography } from "@material-ui/core";

import api from "../../services/api";
import { AuthContext } from "../../context/Auth/AuthContext";
import Ticket from "../../components/Ticket";
import toastError from "../../errors/toastError";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    width: "100vw",
    overflow: "hidden",
    backgroundColor: theme.palette.background.default,
  },
  centerContainer: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    gap: theme.spacing(2),
    padding: theme.spacing(3),
    textAlign: "center",
  },
  chatContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
}));

const EmbedChat = () => {
  const classes = useStyles();
  const history = useHistory();
  const location = useLocation();
  const { ticketId } = useParams();
  const { isAuth, loading: authLoading } = useContext(AuthContext);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tokenApplied, setTokenApplied] = useState(false);

  // Extract JWT token from URL query params and store for API authentication
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get("token");

    if (token) {
      localStorage.setItem("token", JSON.stringify(token));
      api.defaults.headers.Authorization = `Bearer ${token}`;
      setTokenApplied(true);
    } else {
      const existingToken = localStorage.getItem("token");
      if (existingToken) {
        setTokenApplied(true);
      } else {
        setError("Token de autenticação não fornecido");
        setLoading(false);
      }
    }
  }, [location.search]);

  // Wait for auth to resolve after token is applied
  useEffect(() => {
    if (tokenApplied && !authLoading) {
      if (isAuth) {
        setLoading(false);
      } else {
        const timeout = setTimeout(() => {
          setLoading(false);
          if (!isAuth) {
            setError("Token de autenticação inválido ou expirado");
          }
        }, 3000);
        return () => clearTimeout(timeout);
      }
    }
  }, [tokenApplied, authLoading, isAuth]);

  // Open a conversation by contactId — find the ticket and navigate to it
  const openConversationByContact = useCallback(
    async (contactId) => {
      try {
        // Search for open tickets for this contact
        const { data } = await api.get("/tickets", {
          params: {
            searchParam: "",
            pageNumber: 1,
            status: "open",
            showAll: "true",
          },
        });

        let ticket = data.tickets.find(
          (t) =>
            t.contactId === Number(contactId) ||
            t.contact?.id === Number(contactId)
        );

        if (!ticket) {
          // Try pending tickets
          const { data: pendingData } = await api.get("/tickets", {
            params: {
              searchParam: "",
              pageNumber: 1,
              status: "pending",
              showAll: "true",
            },
          });

          ticket = pendingData.tickets.find(
            (t) =>
              t.contactId === Number(contactId) ||
              t.contact?.id === Number(contactId)
          );
        }

        if (ticket) {
          // Navigate to the embed chat route with the ticket UUID
          const params = new URLSearchParams(location.search);
          const tokenParam = params.get("token");
          const queryString = tokenParam
            ? `?token=${encodeURIComponent(tokenParam)}`
            : "";
          history.push(`/embed/chat/${ticket.uuid}${queryString}`);
        } else {
          console.warn(
            `[EmbedChat] No open ticket found for contactId: ${contactId}`
          );
        }
      } catch (err) {
        console.error("[EmbedChat] Error opening conversation:", err);
        toastError(err);
      }
    },
    [history, location.search]
  );

  // Listen for postMessage events to receive contactId from parent iframe
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data && event.data.contactId) {
        openConversationByContact(event.data.contactId);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [openConversationByContact]);

  if (loading || authLoading) {
    return (
      <div className={classes.centerContainer}>
        <CircularProgress />
        <Typography variant="body2" color="textSecondary">
          Carregando chat...
        </Typography>
      </div>
    );
  }

  if (error) {
    return (
      <div className={classes.centerContainer}>
        <Typography variant="h6" color="error">
          {error}
        </Typography>
      </div>
    );
  }

  return (
    <div className={classes.root}>
      <div className={classes.chatContainer}>
        {ticketId ? (
          <Ticket />
        ) : (
          <div className={classes.centerContainer}>
            <Typography variant="body2" color="textSecondary">
              Aguardando seleção de contato...
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmbedChat;
