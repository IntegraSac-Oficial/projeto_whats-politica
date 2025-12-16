import React, { useState, useEffect, useContext, useCallback } from "react";
import { useParams, useHistory } from "react-router-dom";

import { makeStyles, Paper, useMediaQuery } from "@material-ui/core";
import clsx from "clsx";

import ContactDrawer from "../ContactDrawer";
import MessageInput from "../MessageInput/";
import TicketInfo from "../TicketInfo";
import TicketActionButtons from "../TicketActionButtonsCustom";
import MessagesList from "../MessagesList";
import api from "../../services/api";
import { ReplyMessageProvider } from "../../context/ReplyingMessage/ReplyingMessageContext";
import { ForwardMessageProvider } from "../../context/ForwarMessage/ForwardMessageContext";

import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { isNil } from "lodash";
import { EditMessageProvider } from "../../context/EditingMessage/EditingMessageContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import whatsBackground from "../../assets/wa-background.png";
import whatsBackgroundDark from "../../assets/wa-background-dark.png";

const drawerWidth = 300;

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    position: "relative",
    height: "100%",
    overflow: "hidden",
    borderBottomRightRadius: "12px",
    borderTopRightRadius: "12px",
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.1)",
    [theme.breakpoints.down("sm")]: {
      margin: theme.spacing(0.5),
      height: "calc(100% - 8px)",
      overflowY: "hidden",
      borderRadius: 12,
    },
  },

  rootWithDrawerPinned: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRight: 0,
  },

  mainWrapper: {
    flex: 1,
    height: "100%",
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    borderBottomRightRadius: "12px",
    borderTopRightRadius: "12px",
    position: "relative",
    width: "100%",
    backgroundColor: theme.palette.background.paper,
    transition: theme.transitions.create(["width", "margin"], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
    [theme.breakpoints.down("sm")]: {
      borderRadius: 12,
    },
  },

  mainWrapperWithDrawer: {
    width: `calc(100% - ${drawerWidth}px)`,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRight: 0,
    transition: theme.transitions.create(["width", "margin"], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  },

  messagesContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    position: "relative",
    backgroundImage:
      theme.mode === "light"
        ? (() => {
            const rgb = theme.palette.primary.main
              .replace(/^#/, "")
              .match(/.{2}/g)
              .map((x) => parseInt(x, 16))
              .join(",");
            return `linear-gradient(rgba(${rgb}, 0.08), rgba(${rgb}, 0.08)), url(${whatsBackground})`;
          })()
        : `url(${whatsBackgroundDark})`,
    backgroundRepeat: "repeat",
    backgroundPosition: "center",
    backgroundColor: theme.mode === "light" ? "#efeae2" : "#0b0b0d",
  },
}));

const Ticket = ({
  onPinContactRequest,
  onUnpinContactRequest,
  isContactDrawerActiveAndPinned,
}) => {
  const { ticketId } = useParams();
  const history = useHistory();
  const classes = useStyles();

  const { user, socket } = useContext(AuthContext);
  const { setTabOpen } = useContext(TicketsContext);

  const [drawerOpen, setDrawerOpen] = useState(
    () => localStorage.getItem("contactDrawerOpen") === "true"
  );
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState({});
  const [ticket, setTicket] = useState({});
  const [dragDropFiles, setDragDropFiles] = useState([]);
  const [websiteUrl, setWebsiteUrl] = useState(null);

  const isLargeScreen = useMediaQuery("(min-width:1366px)");

  useEffect(() => {
    localStorage.setItem("contactDrawerOpen", drawerOpen);
  }, [drawerOpen]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchTicket = async () => {
        try {
          if (!isNil(ticketId) && ticketId !== "undefined") {
            const { data } = await api.get("/tickets/u/" + ticketId);

            setContact(data.contact);
            setTicket(data);
            if (["pending", "open", "group"].includes(data.status)) {
              setTabOpen(data.status);
            }
            
            // Se for canal website, buscar websiteUrl do whatsapp
            if (data.channel === "website" && data.whatsappId) {
              try {
                const { data: whatsappData } = await api.get(`/whatsapp/${data.whatsappId}`);
                setWebsiteUrl(whatsappData.websiteUrl || null);
              } catch (err) {
                console.error("Erro ao buscar websiteUrl:", err);
                setWebsiteUrl(null);
              }
            } else {
              setWebsiteUrl(null);
            }
            
            setLoading(false);
          }
        } catch (err) {
          history.push("/tickets");
          setLoading(false);
          toastError(err);
        }
      };
      fetchTicket();
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [ticketId, user, history, setTabOpen]);

  useEffect(() => {
    if (!ticket || !ticket.id || ticketId === "undefined") {
      return;
    }

    if (user.companyId) {
      const isComponentMounted = { current: true };

      const onConnectTicket = () => {
        if (ticket?.id) {
          socket.emit("joinChatBox", `${ticket.id}`);
        }
      };

      const onCompanyTicket = (data) => {
        if (!isComponentMounted.current) return;

        if (data.action === "update" && data.ticket?.id === ticket?.id) {
          try {
            const updatedTicket = {
              ...ticket,
              ...data.ticket,
              contact: data.ticket.contact || ticket.contact || {},
            };
            setTicket(updatedTicket);

            if (["pending", "open", "group"].includes(updatedTicket.status)) {
              setTabOpen(updatedTicket.status);
            }
          } catch (err) {
            console.error("Erro ao atualizar ticket:", err);
          }
        }

        if (data.action === "delete" && data.ticketId === ticket?.id) {
          history.push("/tickets");
        }
      };

      const onCompanyContactTicket = (data) => {
        if (!isComponentMounted.current) return;

        if (data.action === "update") {
          setContact((prevState) => {
            if (prevState?.id === data.contact?.id) {
              return { ...prevState, ...data.contact };
            }
            return prevState;
          });
        }
      };

      onConnectTicket();
      socket.on("connect", onConnectTicket);
      socket.on(`company-${user.companyId}-ticket`, onCompanyTicket);
      socket.on(`company-${user.companyId}-contact`, onCompanyContactTicket);

      return () => {
        isComponentMounted.current = false;

        if (ticket?.id) {
          socket.emit("joinChatBoxLeave", `${ticket.id}`);
        }

        socket.off("connect", onConnectTicket);
        socket.off(`company-${user.companyId}-ticket`, onCompanyTicket);
        socket.off(`company-${user.companyId}-contact`, onCompanyContactTicket);
      };
    }
  }, [ticketId, ticket, history, user.companyId, socket, setTabOpen]);

  const handleDrawerOpen = useCallback(() => {
    if (!isContactDrawerActiveAndPinned) {
      setDrawerOpen(true);
    }
  }, [isContactDrawerActiveAndPinned]);

  const handleDrawerClose = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const handlePinContact = useCallback(() => {
    if (onPinContactRequest) {
      onPinContactRequest(contact, ticket);
    }
  }, [onPinContactRequest, contact, ticket]);

  const handleUnpinContact = useCallback(() => {
    if (onUnpinContactRequest) {
      onUnpinContactRequest();
    }
  }, [onUnpinContactRequest]);

  const renderMessagesContainer = () => {
    return (
      <div className={classes.messagesContainer}>
        <MessagesList
          isGroup={ticket.isGroup}
          onDrop={setDragDropFiles}
          whatsappId={ticket.whatsappId}
          queueId={ticket.queueId}
          channel={ticket.channel}
          websiteUrl={websiteUrl}
        />
        <MessageInput
          ticketId={ticket.id}
          ticketStatus={ticket.status}
          ticketChannel={ticket.channel}
          droppedFiles={dragDropFiles}
          contactId={contact.id}
        />
      </div>
    );
  };

  const shouldTicketShrink = isContactDrawerActiveAndPinned && isLargeScreen;

  return (
    <div
      className={clsx(classes.root, {
        [classes.rootWithDrawerPinned]: shouldTicketShrink,
      })}
      id="drawer-container"
    >
      <Paper
        elevation={0}
        className={clsx(classes.mainWrapper, {
          [classes.mainWrapperWithDrawer]: shouldTicketShrink,
        })}
      >
        <TicketInfo
          contact={contact}
          ticket={ticket}
          onClick={handleDrawerOpen}
          isPinned={isContactDrawerActiveAndPinned}
          onPinContact={handlePinContact}
          onUnpinContact={handleUnpinContact}
        >
          <TicketActionButtons ticket={ticket} />
        </TicketInfo>

        <ReplyMessageProvider>
          <ForwardMessageProvider>
            <EditMessageProvider>
              {renderMessagesContainer()}
            </EditMessageProvider>
          </ForwardMessageProvider>
        </ReplyMessageProvider>
      </Paper>

      {!shouldTicketShrink && drawerOpen && (
        <ContactDrawer
          open={drawerOpen}
          handleDrawerClose={handleDrawerClose}
          contact={contact}
          loading={loading}
          ticket={ticket}
        />
      )}
    </div>
  );
};

export default Ticket;
