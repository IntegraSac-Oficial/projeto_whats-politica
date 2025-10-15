import React, { useState, useEffect, useContext } from "react";
import { useHistory } from "react-router-dom";

import TextField from "@material-ui/core/TextField";
import Autocomplete, {
  createFilterOptions,
} from "@material-ui/lab/Autocomplete";
import CircularProgress from "@material-ui/core/CircularProgress";
import { Avatar, Box, Chip, FormControl, InputLabel, makeStyles, MenuItem, Select, Typography } from "@material-ui/core";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import ContactModal from "../ContactModal";
import toastError from "../../errors/toastError";
import { Reply as ReplyIcon } from "@material-ui/icons";
import StandardModal from "../ui/StandardModal";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  chip: {
    marginBottom: theme.spacing(2.5),
    height: 30,
    fontWeight: 600,
    fontSize: "0.8rem",
    backgroundColor: theme.palette.background.dark,
    color: theme.palette.text.primary,
    "& .MuiChip-avatar": {
      backgroundColor: "#FAFAFA",
      color: "#212121",
      fontWeight: "bold",
      height: 22,
      width: 22,
      fontSize: "0.75rem",
    },
  },
  inputSearch: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
  },
  loadingStatus: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginTop: theme.spacing(1),
    "& .MuiCircularProgress-root": {
      marginRight: theme.spacing(1),
    },
    "& .MuiTypography-root": {
      color: theme.palette.text.secondary,
      fontSize: "0.8rem",
    },
  },
  forwardIcon: {
    transform: "scaleY(-1) rotate(180deg)",
  },
  formControl: {
    margin: theme.spacing(1, 0),
    width: "100%",
  },
  selectMenu: {
    height: 40,
    minHeight: 40,
    borderRadius: 10,
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: 10,
    },
    "&.MuiOutlinedInput-root": {
      fontSize: "0.9rem",
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
  },
  menuItem: {
    fontSize: "0.9rem",
    height: 36,
    minHeight: 36,
    paddingTop: 4,
    paddingBottom: 4,
  },
  inputLabel: {
    fontSize: "0.9rem",
    transform: "translate(14px, 12px) scale(1)",
    "&.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  queueColor: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    marginRight: 5,
    display: "inline-block",
  },
  warningText: {
    color: theme.palette.error.main,
    fontWeight: 500,
    marginTop: 8,
  },
}));

const ForwardMessageModal = ({ messages, onClose, modalOpen }) => {
  const classes = useStyles();
  const [optionsContacts, setOptionsContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [newContact, setNewContact] = useState({});
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [messageSending, setMessageSending] = useState("");
  const [selectedQueue, setSelectedQueue] = useState("");
  const [hasOpenTicket, setHasOpenTicket] = useState(false);
  const [ticketOwnedByAnotherUser, setTicketOwnedByAnotherUser] = useState(false);
  const [ticketOwnerName, setTicketOwnerName] = useState("");
  const [ticketQueueName, setTicketQueueName] = useState("");
  const [openAlert, setOpenAlert] = useState(false);
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (!modalOpen || searchParam.length < 3) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchContacts = async () => {
        try {
          const { data } = await api.get("contacts", {
            params: { searchParam },
          });
          setOptionsContacts(data.contacts);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      };

      fetchContacts();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, modalOpen]);

  useEffect(() => {
    if (selectedContact) {
      const checkOpenTicket = async () => {
        try {
          const { data: tickets } = await api.get(`/tickets/contact/${selectedContact.id}`);
          const openTicket = tickets.find(t => t.status === 'open' || t.status === 'pending');

          setHasOpenTicket(!!openTicket);

          if (openTicket) {
            const isOwner = openTicket.userId === user.id;
            setTicketOwnedByAnotherUser(!isOwner && openTicket.userId !== null);

            if (!isOwner && openTicket.userId !== null && openTicket.user) {
              setTicketOwnerName(openTicket.user.name || "");
              setTicketQueueName(openTicket.queue?.name || "");
            }
          } else {
            setTicketOwnedByAnotherUser(false);
            setTicketOwnerName("");
            setTicketQueueName("");
          }
        } catch (err) {
          toastError(err);
        }
      };
      checkOpenTicket();
    } else {
      setHasOpenTicket(false);
      setTicketOwnedByAnotherUser(false);
      setTicketOwnerName("");
      setTicketQueueName("");
    }
  }, [selectedContact, user.id]);

  useEffect(() => {
    if (user && user.queues && user.queues.length === 1) {
      setSelectedQueue(user.queues[0].id);
    }
  }, [user]);

  const history = useHistory();

  const handleForwardMessage = async (contactL) => {
    setSending(true);
    setMessageSending("para " + contactL.name);

    try {
      let originalQueueId = null;
      let originalUserId = null;
      let existingTicketId = null;
      let ticketUUID = null;
      let shouldNavigateToTicket = false;

      if (hasOpenTicket) {
        const { data: tickets } = await api.get(`/tickets/contact/${contactL.id}`);
        const openTicket = tickets.find(t => t.status === 'open' || t.status === 'pending');

        if (openTicket) {
          originalQueueId = openTicket.queueId;
          originalUserId = openTicket.userId;
          existingTicketId = openTicket.id;
          ticketUUID = openTicket.uuid;
          
          shouldNavigateToTicket = openTicket.userId === user.id;
        }
      }

      const sortedMessages = [...messages].sort((a, b) =>
        new Date(a.createdAt) - new Date(b.createdAt)
      );

      const messageIds = sortedMessages.map(message => message.id);

      const requestData = {
        messageIds,
        contactId: contactL.id,
        signMessage: false
      };

      if (!hasOpenTicket) {
        requestData.queueId = selectedQueue;
      }

      const response = await api.post("/message/forward", requestData);
      
      if (!existingTicketId && response.data && response.data.ticket) {
        ticketUUID = response.data.ticket.uuid;
        shouldNavigateToTicket = true;
      }

      if (hasOpenTicket && existingTicketId) {
        const { data: tickets } = await api.get(`/tickets/contact/${contactL.id}`);
        const currentTicket = tickets.find(t => t.status === 'open' || t.status === 'pending');

        if (currentTicket) {
          const needsUpdate =
            (currentTicket.queueId !== originalQueueId) ||
            (currentTicket.userId !== originalUserId);

          if (needsUpdate) {
            await api.put(`/tickets/${currentTicket.id}`, {
              queueId: originalQueueId,
              userId: originalUserId
            });
          }
        }
      }

      setSending(false);
      handleClose();
      
      if (shouldNavigateToTicket && ticketUUID) {
        history.push(`/tickets/${ticketUUID}`);
      } else {
        history.push("/tickets");
      }
    } catch (error) {
      toastError(error);
      setSending(false);
    }
  };

  const handleSelectOption = (e, newValue) => {
    if (newValue?.number) {
      setSelectedContact(newValue);
    } else if (newValue?.name) {
      setNewContact({ name: newValue.name });
      setContactModalOpen(true);
    }
  };

  const handleClose = () => {
    onClose();
    setSearchParam("");
    setSelectedContact(null);
    setSending(false);
    setSelectedQueue("");
    setHasOpenTicket(false);
    setTicketOwnedByAnotherUser(false);
    setTicketOwnerName("");
    setTicketQueueName("");
    setOpenAlert(false);
  };

  const handleCloseContactModal = () => {
    setContactModalOpen(false);
  };

  const handleCloseAlert = () => {
    setOpenAlert(false);
  };

  const renderOption = (optionL) => {
    if (optionL.number) {
      return `${optionL.name} - ${optionL.number}`;
    } else {
      return `Nenhum contato encontrado com o nome ${optionL.name}`;
    }
  };

  const renderOptionLabel = (optionL) => {
    if (optionL.number) {
      return `${optionL.name} - ${optionL.number}`;
    } else {
      return `${optionL.name}`;
    }
  };

  const filter = createFilterOptions({
    trim: true,
  });

  const createAddContactOption = (filterOptions, params) => {
    const filtered = filter(filterOptions, params);

    if (params.inputValue !== "" && !loading && searchParam.length >= 3) {
      filtered.push({
        name: `${params.inputValue}`,
      });
    }

    return filtered;
  };

  const isButtonDisabled =
    !selectedContact ||
    (!hasOpenTicket && selectedQueue === "") ||
    (ticketOwnedByAnotherUser && user.profile !== "admin");

  const modalContent = (
    <>
      <Chip
        className={classes.chip}
        size="small"
        avatar={<Avatar>{messages.length}</Avatar>}
        label={
          messages.length > 1
            ? "mensagens selecionadas"
            : "mensagem selecionada"
        }
      />

      <Autocomplete
        options={optionsContacts}
        loading={loading}
        clearOnBlur
        fullWidth
        autoHighlight
        freeSolo
        clearOnEscape
        size="small"
        id="forward-contact-search"
        getOptionLabel={renderOptionLabel}
        renderOption={renderOption}
        filterOptions={createAddContactOption}
        onChange={(e, newValue) => handleSelectOption(e, newValue)}
        className={classes.inputSearch}
        renderInput={(params) => (
          <TextField
            {...params}
            label={i18n.t("newTicketModal.fieldLabel")}
            variant="outlined"
            size="small"
            autoFocus
            onChange={(e) => setSearchParam(e.target.value)}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <React.Fragment>
                  {loading ? (
                    <CircularProgress color="inherit" size={16} />
                  ) : null}
                  {params.InputProps.endAdornment}
                </React.Fragment>
              ),
            }}
          />
        )}
      />

      {selectedContact && !hasOpenTicket && (
        <FormControl
          variant="outlined"
          fullWidth
          className={classes.formControl}
        >
          <InputLabel className={classes.inputLabel}>
            {i18n.t("ticketsQueueSelect.placeholder")}
          </InputLabel>
          <Select
            value={selectedQueue}
            onChange={(e) => setSelectedQueue(e.target.value)}
            label={i18n.t("ticketsQueueSelect.placeholder")}
            className={classes.selectMenu}
            MenuProps={{
              anchorOrigin: {
                vertical: "bottom",
                horizontal: "left",
              },
              transformOrigin: {
                vertical: "top",
                horizontal: "left",
              },
              getContentAnchorEl: null,
            }}
            renderValue={(selected) => {
              const queue = user.queues.find((q) => q.id === selected);
              return (
                <Box display="flex" alignItems="center">
                  <span
                    className={classes.queueColor}
                    style={{ backgroundColor: queue?.color || "#eee" }}
                  />
                  {queue ? queue.name : "Selecione uma fila"}
                </Box>
              );
            }}
          >
            {user.queues?.length > 0 &&
              user.queues.map((queue) => (
                <MenuItem
                  key={queue.id}
                  value={queue.id}
                  className={classes.menuItem}
                >
                  <Box display="flex" alignItems="center">
                    <span
                      className={classes.queueColor}
                      style={{ backgroundColor: queue.color || "#eee" }}
                    />
                    {queue.name}
                  </Box>
                </MenuItem>
              ))}
          </Select>
        </FormControl>
      )}

      {hasOpenTicket && selectedContact && !ticketOwnedByAnotherUser && (
        <Typography variant="caption" color="textSecondary" style={{ marginTop: 8 }}>
          Este contato já possui um ticket aberto.
        </Typography>
      )}

      {ticketOwnedByAnotherUser && (
        <Typography variant="body2"
          className={classes.warningText}
          style={{
            backgroundColor: "#FFE0E0",
            padding: "10px 16px",
            borderRadius: "8px",
            marginTop: 16,
            border: "1px solid #FFC0C0"
          }}
        >
          <strong>Este contato já está em atendimento:</strong><br />
          Atendente: <b>{ticketOwnerName}</b><br />
          {ticketQueueName && <>Fila: <b>{ticketQueueName}</b></>}
          {user.profile !== "admin" && (
            <><br /><br /><b>Apenas administradores podem encaminhar mensagens neste caso.</b></>
          )}
        </Typography>
      )}

      {sending && (
        <div className={classes.loadingStatus}>
          <CircularProgress size={16} />
          <Typography variant="caption">
            Enviando mensagem {messageSending}...
          </Typography>
        </div>
      )}
    </>
  );

  return (
    <>
      <ContactModal
        open={contactModalOpen}
        initialValues={newContact}
        onClose={handleCloseContactModal}
      ></ContactModal>

      <StandardModal
        open={modalOpen}
        onClose={handleClose}
        title={`Encaminhar ${messages.length > 1 ? "mensagens" : "mensagem"}`}
        maxWidth="xs"
        titleIcon={<ReplyIcon className={classes.forwardIcon} />}
        confirmationText="Encaminhar"
        onConfirm={() =>
          selectedContact && handleForwardMessage(selectedContact)
        }
        disableConfirmButton={isButtonDisabled || sending}
        loading={sending}
        useButtonSpinner={true}
        closeOnConfirm={false}
      >
        {modalContent}
      </StandardModal>
    </>
  );
};

export default ForwardMessageModal;
