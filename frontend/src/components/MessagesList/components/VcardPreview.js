import React, { useEffect, useState, useContext, useCallback } from "react";
import { resolveContactAvatar } from "../../../utils/avatar";
import { useHistory } from "react-router-dom";
import toastError from "../../../errors/toastError";
import api from "../../../services/api";

import {
  Avatar,
  Typography,
  Button,
  makeStyles,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  Box,
} from "@material-ui/core";

import {
  Chat as ChatIcon,
  Person as PersonIcon,
  Phone as PhoneIcon,
  NavigateNext as NavigateNextIcon,
  NavigateBefore as NavigateBeforeIcon,
  Close as CloseIcon,
  ErrorOutline as ErrorOutlineIcon,
} from "@material-ui/icons";

import { AuthContext } from "../../../context/Auth/AuthContext";
import { isNil } from "lodash";
import NewTicketModal from "../../NewTicketModal";
import clsx from "clsx";

const useStyles = makeStyles((theme) => ({
  contactCard: {
    display: "flex",
    flexDirection: "column",
    padding: 0,
    width: "330px",
    margin: "0 auto",
    backgroundColor: "transparent",
    overflow: "hidden",
    transition: "all 0.2s ease",
    position: "relative",
  },
  contactHeader: {
    display: "flex",
    padding: "16px 16px 12px 16px",
    alignItems: "center",
    position: "relative",
    borderBottom: `1px solid ${
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.08)"
        : "rgba(255, 255, 255, 0.08)"
    }`,
  },
  avatarContainer: {
    marginRight: 12,
    position: "relative",
  },
  personIcon: {
    position: "absolute",
    bottom: -2,
    right: -2,
    backgroundColor: theme.palette.primary.main,
    color: "#fff",
    borderRadius: "50%",
    padding: 2,
    fontSize: "0.8rem",
  },
  contactInfo: {
    flex: 1,
    overflow: "hidden",
  },
  contactName: {
    fontSize: "1rem",
    fontWeight: 500,
    marginBottom: 2,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    color: theme.mode === "light" ? "#202124" : "#e9edef",
  },
  contactNumber: {
    fontSize: "0.8rem",
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.54)"
        : "rgba(255, 255, 255, 0.6)",
    display: "flex",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  phoneIcon: {
    fontSize: "0.9rem",
  },
  actionButton: {
    display: "flex",
    padding: "10px 16px",
    justifyContent: "center",
  },
  chatButton: {
    borderRadius: 8,
    textTransform: "none",
    fontWeight: 500,
    padding: "8px 16px",
    width: "100%",
    marginBottom: 10,
  },
  navigationContainer: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "4px 40px",
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.04)"
        : "rgba(255, 255, 255, 0.04)",
  },
  navigationText: {
    fontSize: "0.75rem",
    color:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.54)"
        : "rgba(255, 255, 255, 0.6)",
  },
  navigationButton: {
    padding: 4,
  },
  contactDialog: {
    "& .MuiDialog-paper": {
      borderRadius: 12,
      overflow: "hidden",
      boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
      width: "100%",
      maxWidth: "500px",
    },
  },
  modalTitle: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(2, 3),
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.default,
  },
  modalTitleText: {
    fontWeight: 600,
    fontSize: "1.1rem",
  },
  modalContent: {
    padding: theme.spacing(1, 0),
    backgroundColor: theme.palette.background.paper,
    overflowX: "hidden",
  },
  modalList: {
    width: "100%",
    padding: 0,
  },
  contactListItem: {
    borderRadius: 8,
    margin: theme.spacing(0.5, 1.5),
    transition: "all 0.2s ease",
    border: `1px solid transparent`,
    width: "auto",
    "&:hover": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.04)"
          : "rgba(255, 255, 255, 0.04)",
      transform: "translateY(-1px)",
    },
    "&.Mui-selected": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.08)"
          : "rgba(255, 255, 255, 0.08)",
      borderColor: theme.palette.primary.main,
      "&:hover": {
        backgroundColor:
          theme.mode === "light"
            ? "rgba(0, 0, 0, 0.12)"
            : "rgba(255, 255, 255, 0.12)",
      },
    },
  },
  listItemText: {
    wordBreak: "break-word",
    overflow: "hidden",
  },
  closeButton: {
    padding: 8,
    color: theme.palette.text.secondary,
    "&:hover": {
      backgroundColor:
        theme.mode === "light"
          ? "rgba(0, 0, 0, 0.08)"
          : "rgba(255, 255, 255, 0.08)",
      color: theme.palette.text.primary,
    },
  },
  listItemNumber: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
    display: "flex",
    alignItems: "center",
  },
  listItemAvatar: {
    marginRight: theme.spacing(1),
  },
  listItemAction: {
    right: theme.spacing(3),
  },
  chatIconButton: {
    padding: 6,
    backgroundColor:
      theme.mode === "light"
        ? "rgba(0, 0, 0, 0.04)"
        : "rgba(255, 255, 255, 0.04)",
    transition: "all 0.2s ease",
    "&:hover": {
      backgroundColor: theme.palette.primary.main,
      color: theme.palette.primary.contrastText,
      transform: "scale(1.05)",
    },
  },
  contactChip: {
    marginLeft: 8,
    height: 20,
    borderRadius: 10,
  },
  loadingContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(3),
    minHeight: 100,
  },
  invalidContactChip: {
    fontSize: "0.65rem",
    height: 20,
    marginLeft: 6,
    backgroundColor: theme.palette.error.light,
    color: theme.palette.error.contrastText,
  },
  invalidContactIcon: {
    fontSize: 14,
    marginRight: 2,
  },
  chatButtonDisabled: {
    backgroundColor: theme.palette.action.disabledBackground,
    color: theme.palette.action.disabled,
    "& .MuiButton-startIcon": {
      color: theme.palette.action.disabled,
    },
  },
  quotedContactContainer: {
    display: "flex",
    alignItems: "center",
    padding: "6px 8px",
  },
}));

const VcardPreview = ({
  contact,
  numbers,
  isQuoted = false,
  fromMe = false,
  isMultiple = false,
  queueId,
  whatsappId,
  channel,
}) => {
  const classes = useStyles();
  const history = useHistory();
  const { user } = useContext(AuthContext);
  const companyId = user.companyId;

  const [contacts, setContacts] = useState([]);
  const [validatedContacts, setValidatedContacts] = useState({});
  const [currentContactIndex, setCurrentContactIndex] = useState(0);
  const [openContactsModal, setOpenContactsModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState(null);

  const parseVcard = (vcard) => {
    try {
      const lines = vcard.split("\n").filter((line) => line.trim() !== "");

      const fnLine = lines.find((line) => line.startsWith("FN:"));
      let name = fnLine ? fnLine.substring(3).trim() : "";

      if (!name) {
        const nLine = lines.find((line) => line.startsWith("N:"));
        if (nLine) {
          const parts = nLine.substring(2).split(";");
          if (parts.length >= 2) {
            name = `${parts[1].trim()} ${parts[0].trim()}`.trim();
          }
        }
      }

      let number = "";
      const telLines = lines.filter(
        (line) =>
          line.startsWith("TEL") ||
          line.indexOf("TEL") !== -1 ||
          line.includes("waid=")
      );

      for (const telLine of telLines) {
        const waidMatch = telLine.match(/waid=([0-9]+)/);
        if (waidMatch && waidMatch[1]) {
          number = waidMatch[1];
          break;
        }

        const colonIndex = telLine.indexOf(":");
        if (colonIndex !== -1) {
          number = telLine.substring(colonIndex + 1).replace(/\D+/g, "");
          if (number) break;
        }

        const digitMatch = telLine.match(/([0-9]{8,})/);
        if (digitMatch && digitMatch[1]) {
          number = digitMatch[1];
          break;
        }
      }

      return {
        name: name || "Sem nome",
        number: number || "Sem número",
      };
    } catch (err) {
      console.error("Erro ao analisar vCard:", err);
      console.error("vCard com problema:", vcard);
      return { name: "Erro no contato", number: "" };
    }
  };

  const fetchSingleContact = useCallback(async () => {
    if (isNil(numbers)) return;
    setLoading(true);

    try {
      let number = "";
      if (typeof numbers === "string") {
        number = numbers.replace(/\D/g, "");
      } else {
        number = numbers;
      }

      try {
        const { data } = await api.get(`/contacts/profile/${number}`);

        if (data.contactId && data.contactId !== 0) {
          const contactObj = {
            id: data.contactId,
            name: contact,
            number: numbers,
            profilePicUrl: resolveContactAvatar({
              urlPicture: data.urlPicture,
              profilePicUrl: data.profilePicUrl,
            }),
            isValidated: false,
            isWhatsappValid: true,
          };
          setContacts([contactObj]);
        } else {
          const newContact = {
            name: contact,
            number: number,
            email: "",
            companyId: companyId,
          };

          try {
            const response = await api.post("/contacts", newContact);
            setContacts([
              {
                ...response.data,
                isValidated: false,
                isWhatsappValid: true,
              },
            ]);
          } catch (err) {
            console.error("Erro ao criar contato:", err);
            setContacts([
              {
                name: contact,
                number: number,
                id: 0,
                isValidated: false,
                isWhatsappValid: true,
              },
            ]);
          }
        }
      } catch (err) {
        console.error("Erro ao buscar contato:", err);
        setContacts([
          {
            name: contact,
            number: number,
            id: 0,
            isValidated: false,
            isWhatsappValid: true,
          },
        ]);
      }
    } catch (error) {
      console.error("Erro geral:", error);
      setContacts([
        {
          name: "Contato",
          number: numbers || "",
          id: 0,
          isValidated: false,
          isWhatsappValid: true,
        },
      ]);
    }

    setLoading(false);
  }, [numbers, contact, companyId]);

  useEffect(() => {
    const parseContacts = async () => {
      setLoading(true);
      try {
        const parsedContacts = [];

        if (typeof contact === "string") {
          if (
            contact.includes("BEGIN:VCARD") ||
            contact.includes("VERSION:3.0") ||
            isMultiple
          ) {
            const rawCards = contact
              .split("BEGIN:VCARD")
              .filter((card) => card.trim());
            const vCards = rawCards.map((card) => "BEGIN:VCARD" + card);
            for (const vCard of vCards) {
              const { name, number } = parseVcard(vCard);
              if (!number || number === "Sem número") continue;
              const cleanNumber = number.replace(/\D/g, "");
              try {
                const { data } = await api.get(
                  `/contacts/profile/${cleanNumber}`
                );
                parsedContacts.push({
                  id: data.contactId || 0,
                  name: name,
                  number: cleanNumber,
                  profilePicUrl:
                    resolveContactAvatar({
                      urlPicture: data.urlPicture,
                      profilePicUrl: data.profilePicUrl,
                    }) || "",
                  isWhatsappValid: true,
                });
              } catch (err) {
                console.error(`Erro ao buscar contato ${cleanNumber}:`, err);
                const isWhatsappValid = err.response?.status !== 400;
                parsedContacts.push({
                  id: 0,
                  name: name || "Sem nome",
                  number: cleanNumber,
                  profilePicUrl: "",
                  isWhatsappValid: fromMe ? true : isWhatsappValid,
                });
                if (!fromMe && isWhatsappValid) {
                  try {
                    const newContact = {
                      name: name || "Sem nome",
                      number: cleanNumber,
                      email: "",
                      companyId: companyId,
                    };
                    const response = await api.post("/contacts", newContact);
                    if (response?.data?.id) {
                      parsedContacts[parsedContacts.length - 1].id =
                        response.data.id;
                    }
                  } catch (createErr) {
                    console.error("Erro ao criar contato:", createErr);
                  }
                }
              }
            }
            if (parsedContacts.length === 0) {
              parsedContacts.push({
                id: 0,
                name: "Contato",
                number: "",
                profilePicUrl: null,
                isValidated: false,
                isWhatsappValid: true,
              });
            }
            setContacts(parsedContacts);
          } else if (
            contact.includes(":") &&
            (contact.includes("📞") || contact.includes("CELL"))
          ) {
            const lines = contact
              .split("\n")
              .filter((line) => line.trim() !== "");

            for (const line of lines) {
              const parts = line.split(":");
              if (parts.length >= 2) {
                const name = parts[0].trim();
                const rest = parts[1].trim();

                let number = "";
                const waidMatch = rest.match(/waid=(\d+)/);
                if (waidMatch && waidMatch[1]) {
                  number = waidMatch[1];
                } else {
                  number = rest.replace(/[^\d]/g, "");
                }

                if (name && number) {
                  try {
                    const { data } = await api.get(
                      `/contacts/profile/${number}`
                    );

                    parsedContacts.push({
                      id: data.contactId || 0,
                      name: name,
                      number: number,
                      profilePicUrl:
                        resolveContactAvatar({
                          urlPicture: data.urlPicture,
                          profilePicUrl: data.profilePicUrl,
                        }) || "",
                      isWhatsappValid: true,
                    });
                  } catch (err) {
                    console.error(`Erro ao buscar contato ${number}:`, err);

                    const isWhatsappValid = err.response?.status !== 400;

                    parsedContacts.push({
                      id: 0,
                      name: name,
                      number: number,
                      profilePicUrl: "",
                      isWhatsappValid: fromMe ? true : isWhatsappValid,
                    });

                    if (!fromMe && isWhatsappValid) {
                      try {
                        const newContact = {
                          name: name,
                          number: number,
                          email: "",
                          companyId: companyId,
                        };
                        const response = await api.post(
                          "/contacts",
                          newContact
                        );

                        if (response?.data?.id) {
                          parsedContacts[parsedContacts.length - 1].id =
                            response.data.id;
                        }
                      } catch (createErr) {
                        console.error("Erro ao criar contato:", createErr);
                      }
                    }
                  }
                }
              }
            }
          }
        }

        if (parsedContacts.length === 0) {
          await fetchSingleContact();
        } else {
          setContacts(parsedContacts);
        }

        setLoading(false);
      } catch (err) {
        console.error("Erro ao processar contatos:", err);
        await fetchSingleContact();
        setLoading(false);
      }
    };

    parseContacts();
  }, [contact, numbers, isMultiple, fromMe, companyId, fetchSingleContact]);

  const handleCloseNewTicketModal = (ticket) => {
    setNewTicketModalOpen(false);
    setSelectedContactId(null);

    if (ticket?.uuid) {
      history.push(`/tickets/${ticket.uuid}`);
    }
  };

  const handleNewChat = async (contactId) => {
    const currentContact = contacts[currentContactIndex];

    if (!currentContact || !currentContact.number) {
      toastError("Número de contato indisponível ou inválido");
      return;
    }

    if (validatedContacts[currentContactIndex] === false) {
      toastError("Este número não está cadastrado no WhatsApp");
      return;
    }

    if (!validatedContacts.hasOwnProperty(currentContactIndex)) {
      try {
        console.log(`Validando contato: ${currentContact.number}`);
        await api.get(`/contacts/profile/${currentContact.number}`);

        console.log(`Contato ${currentContact.number} validado com sucesso`);
        setValidatedContacts((prev) => ({
          ...prev,
          [currentContactIndex]: true,
        }));
      } catch (err) {
        console.error(`Erro ao validar contato ${currentContact.number}:`, err);

        if (err.response?.status === 400) {
          toastError("Este número não está cadastrado no WhatsApp");

          setValidatedContacts((prev) => ({
            ...prev,
            [currentContactIndex]: false,
          }));

          const updatedContacts = [...contacts];
          updatedContacts[currentContactIndex] = {
            ...updatedContacts[currentContactIndex],
            isWhatsappValid: false,
          };
          setContacts(updatedContacts);

          return;
        }
      }
    }

    let contactIdToUse = contactId;

    if (contactId === 0) {
      try {
        const newContact = {
          name: currentContact.name || "Contato",
          number: currentContact.number,
          email: "",
          companyId: companyId,
        };

        const response = await api.post("/contacts", newContact);
        contactIdToUse = response.data.id;
      } catch (err) {
        console.error("Erro ao criar contato antes de abrir chat:", err);

        if (err.response?.status === 400) {
          toastError("Este número não está cadastrado no WhatsApp");

          setValidatedContacts((prev) => ({
            ...prev,
            [currentContactIndex]: false,
          }));

          const updatedContacts = [...contacts];
          updatedContacts[currentContactIndex] = {
            ...updatedContacts[currentContactIndex],
            isWhatsappValid: false,
          };
          setContacts(updatedContacts);

          return;
        } else {
          toastError("Não foi possível criar o contato");
          return;
        }
      }
    }

    setSelectedContactId(contactIdToUse);
    setNewTicketModalOpen(true);
  };

  const handleNextContact = () => {
    if (currentContactIndex < contacts.length - 1) {
      setCurrentContactIndex(currentContactIndex + 1);
    }
  };

  const handlePreviousContact = () => {
    if (currentContactIndex > 0) {
      setCurrentContactIndex(currentContactIndex - 1);
    }
  };

  const handleOpenContactsModal = () => {
    setOpenContactsModal(true);
  };

  const handleCloseContactsModal = () => {
    setOpenContactsModal(false);
  };

  const handleSelectContact = (index) => {
    setCurrentContactIndex(index);
    setOpenContactsModal(false);
  };

  const handleNewChatFromList = async (contactId, contactIndex) => {
    const selectedContact = contacts[contactIndex];

    if (!selectedContact || !selectedContact.number) {
      toastError("Número de contato indisponível ou inválido");
      return;
    }

    if (validatedContacts[contactIndex] === false) {
      toastError("Este número não está cadastrado no WhatsApp");
      return;
    }

    if (!validatedContacts.hasOwnProperty(contactIndex)) {
      try {
        console.log(`Validando contato da lista: ${selectedContact.number}`);
        await api.get(`/contacts/profile/${selectedContact.number}`);

        console.log(
          `Contato da lista ${selectedContact.number} validado com sucesso`
        );
        setValidatedContacts((prev) => ({
          ...prev,
          [contactIndex]: true,
        }));
      } catch (err) {
        console.error(
          `Erro ao validar contato da lista ${selectedContact.number}:`,
          err
        );

        if (err.response?.status === 400) {
          toastError("Este número não está cadastrado no WhatsApp");

          setValidatedContacts((prev) => ({
            ...prev,
            [contactIndex]: false,
          }));

          const updatedContacts = [...contacts];
          updatedContacts[contactIndex] = {
            ...updatedContacts[contactIndex],
            isWhatsappValid: false,
          };
          setContacts(updatedContacts);

          return;
        }
      }
    }

    let contactIdToUse = contactId;

    if (contactId === 0) {
      try {
        const newContact = {
          name: selectedContact.name || "Contato",
          number: selectedContact.number,
          email: "",
          companyId: companyId,
        };

        const response = await api.post("/contacts", newContact);
        contactIdToUse = response.data.id;
      } catch (err) {
        console.error("Erro ao criar contato antes de abrir chat:", err);

        if (err.response?.status === 400) {
          toastError("Este número não está cadastrado no WhatsApp");

          setValidatedContacts((prev) => ({
            ...prev,
            [contactIndex]: false,
          }));

          const updatedContacts = [...contacts];
          updatedContacts[contactIndex] = {
            ...updatedContacts[contactIndex],
            isWhatsappValid: false,
          };
          setContacts(updatedContacts);

          return;
        } else {
          toastError("Não foi possível criar o contato");
          return;
        }
      }
    }

    setSelectedContactId(contactIdToUse);
    setNewTicketModalOpen(true);
  };

  if (isQuoted) {
    return (
      <div className={classes.quotedContactContainer}>
        <PersonIcon
          style={{ marginRight: 8, color: "#9e9e9e", fontSize: "1.1rem" }}
        />
        <div>
          <Typography
            variant="body2"
            style={{ fontWeight: 500, fontSize: "0.85rem" }}
          >
            Contato
          </Typography>
          {contacts.length > 0 && (
            <Typography
              variant="caption"
              style={{ color: "rgba(0, 0, 0, 0.6)", fontSize: "0.75rem" }}
            >
              {contacts.length > 1
                ? `${contacts.length} contatos`
                : contacts[0].name}
            </Typography>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={classes.contactCard}>
        <div className={classes.loadingContainer}>
          <Typography variant="body2" color="textSecondary">
            Carregando contato...
          </Typography>
        </div>
      </div>
    );
  }

  if (contacts.length === 0) {
    return (
      <div className={classes.contactCard}>
        <div className={classes.contactHeader}>
          <div className={classes.avatarContainer}>
            <Avatar>
              <PersonIcon />
            </Avatar>
          </div>
          <div className={classes.contactInfo}>
            <Typography className={classes.contactName}>
              Contato não encontrado
            </Typography>
          </div>
        </div>
      </div>
    );
  }

  const currentContact = contacts[currentContactIndex];

  return (
    <>
      <NewTicketModal
        modalOpen={newTicketModalOpen}
        onClose={handleCloseNewTicketModal}
        initialContact={contacts.find((c) => c.id === selectedContactId)}
      />

      <div className={classes.contactCard}>
        {contacts.length > 1 && (
          <div className={classes.navigationContainer}>
            <IconButton
              className={classes.navigationButton}
              size="small"
              disabled={currentContactIndex === 0}
              onClick={handlePreviousContact}
            >
              <NavigateBeforeIcon fontSize="small" />
            </IconButton>

            <Typography
              className={classes.navigationText}
              style={{ cursor: "pointer" }}
              onClick={handleOpenContactsModal}
            >
              {currentContactIndex + 1} de {contacts.length} contatos
            </Typography>

            <IconButton
              className={classes.navigationButton}
              size="small"
              disabled={currentContactIndex === contacts.length - 1}
              onClick={handleNextContact}
            >
              <NavigateNextIcon fontSize="small" />
            </IconButton>
          </div>
        )}

        <div className={classes.contactHeader}>
          <div className={classes.avatarContainer}>
            <Avatar src={resolveContactAvatar(currentContact)}>
              {currentContact.name
                ? currentContact.name.charAt(0).toUpperCase()
                : "?"}
            </Avatar>
            <PersonIcon className={classes.personIcon} />
          </div>

          <div className={classes.contactInfo}>
            <Tooltip title={currentContact.name}>
              <Typography className={classes.contactName}>
                {currentContact.name || "Nome não disponível"}
              </Typography>
            </Tooltip>

            <Box className={classes.contactNumber}>
              <PhoneIcon className={classes.phoneIcon} />
              <span>{currentContact.number || "Número não disponível"}</span>

              {validatedContacts[currentContactIndex] === false && (
                <Tooltip title="Este número não está cadastrado no WhatsApp">
                  <Chip
                    icon={
                      <ErrorOutlineIcon
                        className={classes.invalidContactIcon}
                      />
                    }
                    label="Inválido"
                    size="small"
                    className={classes.invalidContactChip}
                  />
                </Tooltip>
              )}
            </Box>
          </div>
        </div>

        <div className={classes.actionButton}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<ChatIcon />}
            className={clsx(classes.chatButton, {
              [classes.chatButtonDisabled]:
                validatedContacts[currentContactIndex] === false,
            })}
            onClick={() => handleNewChat(currentContact.id)}
            disabled={
              !currentContact.number ||
              validatedContacts[currentContactIndex] === false
            }
          >
            {validatedContacts[currentContactIndex] === false
              ? "Número inválido"
              : "Conversar"}
          </Button>
        </div>
      </div>

      <Dialog
        open={openContactsModal}
        onClose={handleCloseContactsModal}
        maxWidth="sm"
        fullWidth
        className={classes.contactDialog}
      >
        <DialogTitle disableTypography className={classes.modalTitle}>
          <Typography variant="h6" className={classes.modalTitleText}>
            Lista de Contatos
          </Typography>
          <IconButton
            className={classes.closeButton}
            onClick={handleCloseContactsModal}
            size="small"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent className={classes.modalContent} dividers={false}>
          <List disablePadding className={classes.modalList}>
            {contacts.map((contact, index) => (
              <ListItem
                key={index}
                button
                onClick={() => handleSelectContact(index)}
                className={classes.contactListItem}
                selected={index === currentContactIndex}
                disableGutters={false}
              >
                <ListItemAvatar className={classes.listItemAvatar}>
                  <Avatar src={resolveContactAvatar(contact)}>
                    {contact.name ? contact.name.charAt(0).toUpperCase() : "?"}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  className={classes.listItemText}
                  primary={
                    <Box
                      display="flex"
                      alignItems="center"
                      flexWrap="wrap"
                      className={classes.contactName}
                    >
                      <Typography
                        variant="body1"
                        component="span"
                        noWrap={false}
                      >
                        {contact.name || "Nome não disponível"}
                      </Typography>
                      {validatedContacts[index] === false && (
                        <Tooltip title="Este número não está cadastrado no WhatsApp">
                          <Chip
                            icon={
                              <ErrorOutlineIcon
                                className={classes.invalidContactIcon}
                              />
                            }
                            label="Inválido"
                            size="small"
                            className={clsx(
                              classes.invalidContactChip,
                              classes.contactChip
                            )}
                          />
                        </Tooltip>
                      )}
                    </Box>
                  }
                  secondary={
                    <span className={classes.listItemNumber}>
                      <PhoneIcon
                        style={{
                          fontSize: 14,
                          marginRight: 4,
                          verticalAlign: "middle",
                        }}
                      />
                      <Typography
                        component="span"
                        noWrap={false}
                        style={{ fontSize: "0.8rem" }}
                      >
                        {contact.number || "Número não disponível"}
                      </Typography>
                    </span>
                  }
                />
                <ListItemSecondaryAction className={classes.listItemAction}>
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={() => handleNewChatFromList(contact.id, index)}
                    disabled={validatedContacts[index] === false}
                    className={classes.chatIconButton}
                  >
                    <ChatIcon fontSize="small" />
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            ))}
          </List>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default VcardPreview;
