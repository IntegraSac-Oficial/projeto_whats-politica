import React, { useState, useEffect, useRef, useCallback } from "react";
import { makeStyles } from "@material-ui/core/styles";
import TextField from "@material-ui/core/TextField";
import Typography from "@material-ui/core/Typography";
import CircularProgress from "@material-ui/core/CircularProgress";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import ContactModal from "../ContactModal";
import toastError from "../../errors/toastError";
import { Grid, Checkbox, Avatar, InputAdornment, Box } from "@material-ui/core";
import { resolveContactAvatar } from "../../utils/avatar";
import StandardModal from "../ui/StandardModal";
import { Search as SearchIcon, Add as AddIcon } from "@material-ui/icons";

const useStyles = makeStyles((theme) => ({
  searchContainer: {
    padding: theme.spacing(2, 2, 1, 2),
    position: "sticky",
    top: 0,
    backgroundColor: theme.palette.background.paper,
    zIndex: 1,
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255,255,255,0.05)"
          : "rgba(0,0,0,0.04)",
      border: `1px solid ${theme.palette.divider}`,
      "&:hover": {
        borderColor: theme.palette.primary.main,
      },
      "&.Mui-focused": {
        borderColor: theme.palette.primary.main,
        boxShadow: `0 0 0 2px ${theme.palette.primary.main}20`,
      },
    },
    "& .MuiOutlinedInput-notchedOutline": {
      border: "none",
    },
  },
  optionCheckbox: {
    padding: theme.spacing(0.5),
    marginRight: theme.spacing(0.5),
  },
  contactList: {
    maxHeight: 350,
    overflowY: "auto",
    padding: theme.spacing(0, 2),
  },
  contactRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing(0.5),
    borderRadius: 8,
    marginBottom: theme.spacing(0.5),
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.04)",
  },
  contactInfo: {
    display: "flex",
    flex: 1,
    alignItems: "center",
  },
  contactAvatar: {
    width: 30,
    height: 30,
    marginRight: theme.spacing(1.5),
    backgroundColor: theme.palette.primary.main,
  },
  contactTextInfo: {
    display: "flex",
    flexDirection: "column",
  },
  contactName: {
    fontWeight: 500,
  },
  contactNumber: {
    fontSize: "0.8rem",
    color: theme.palette.text.secondary,
  },
  noContacts: {
    textAlign: "center",
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  selectedCount: {
    color: theme.palette.primary.main,
    fontWeight: 500,
    marginLeft: theme.spacing(1),
  },
  titleContainer: {
    display: "flex",
    alignItems: "center",
  },
  buttonContainer: {
    padding: theme.spacing(2),
    borderTop: `1px solid ${theme.palette.divider}`,
  },
  addNewContainer: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1.5),
    cursor: "pointer",
    borderRadius: 8,
    backgroundColor:
      theme.palette.type === "dark"
        ? "rgba(255,255,255,0.05)"
        : "rgba(0,0,0,0.04)",
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255,255,255,0.08)"
          : "rgba(0,0,0,0.08)",
    },
  },
  addIcon: {
    marginRight: theme.spacing(1),
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    borderRadius: "50%",
    padding: theme.spacing(0.5),
  },
  addText: {
    fontWeight: 500,
  },
  divider: {
    margin: theme.spacing(1, 0),
  },
}));

const ContactSendModal = ({ modalOpen, onClose }) => {
  const classes = useStyles();
  const [options, setOptions] = useState([]);
  const searchInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [newContact, setNewContact] = useState({});
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => {
    if (modalOpen) {
      loadInitialContacts();

      setTimeout(() => {
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }, 100);
    }
  }, [modalOpen]);

  const loadInitialContacts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("contacts", {
        params: { pageSize: 20, channel: "whatsapp", isGroup: "false" },
      });
      setOptions(data.contacts);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const searchContacts = useCallback(async () => {
    try {
      const { data } = await api.get("contacts", {
        params: { searchParam, channel: "whatsapp", isGroup: "false" },
      });
      setOptions(data.contacts);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [searchParam]);

  useEffect(() => {
    if (!modalOpen) {
      setLoading(false);
      return;
    }

    if (searchParam.length >= 3) {
      setLoading(true);
      const delayDebounceFn = setTimeout(() => {
        searchContacts();
      }, 500);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [searchParam, modalOpen, searchContacts]);

  const handleClose = () => {
    onClose();
    setSearchParam("");
    setSelectedContacts([]);
  };

  const handleSendVcard = async () => {
    if (selectedContacts.length === 0) return;

    try {
      onClose(selectedContacts);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleContact = (contact) => {
    const contactIndex = selectedContacts.findIndex(
      (c) => c.number === contact.number
    );

    if (contactIndex !== -1) {
      setSelectedContacts((prevContacts) =>
        prevContacts.filter((c) => c.number !== contact.number)
      );
    } else {
      setSelectedContacts((prevContacts) => [...prevContacts, contact]);
    }
  };

  const handleOpenNewContactModal = () => {
    setNewContact({ name: searchParam });
    setContactModalOpen(true);
  };

  const handleCloseContactModal = () => {
    setContactModalOpen(false);
  };

  const handleAddNewContactTicket = (contact) => {
    const exists = selectedContacts.some((c) => c.number === contact.number);
    if (!exists) {
      setSelectedContacts([...selectedContacts, contact]);
    }
    setContactModalOpen(false);

    loadInitialContacts();
  };

  const isContactSelected = (contact) => {
    return selectedContacts.some((c) => c.number === contact.number);
  };

  const modalTitle = (
    <Box className={classes.titleContainer}>
      {i18n.t("SendContactModal.title")}
      {selectedContacts.length > 0 && (
        <Typography variant="subtitle1" className={classes.selectedCount}>
          ({selectedContacts.length}{" "}
          {selectedContacts.length === 1 ? "contato" : "contatos"} selecionado
          {selectedContacts.length !== 1 ? "s" : ""})
        </Typography>
      )}
    </Box>
  );

  return (
    <>
      <ContactModal
        open={contactModalOpen}
        initialValues={newContact}
        onClose={handleCloseContactModal}
        onSave={handleAddNewContactTicket}
      />

      <StandardModal
        open={modalOpen}
        onClose={handleClose}
        title={modalTitle}
        maxWidth="sm"
        cancelText={i18n.t("SendContactModal.buttons.cancel")}
        confirmationText={
          selectedContacts.length > 0
            ? `Enviar ${selectedContacts.length} ${
                selectedContacts.length === 1 ? "Contato" : "Contatos"
              }`
            : "Enviar Contatos"
        }
        onConfirm={handleSendVcard}
        disableConfirmButton={selectedContacts.length === 0}
        loading={loading}
        useButtonSpinner={true}
      >
        <Grid container>
          <Grid item xs={12} className={classes.searchContainer}>
            <TextField
              fullWidth
              variant="outlined"
              size="small"
              placeholder={i18n.t("SendContactModal.fieldLabel")}
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              className={classes.textField}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
                endAdornment: loading ? (
                  <InputAdornment position="end">
                    <CircularProgress color="inherit" size={20} />
                  </InputAdornment>
                ) : null,
              }}
              inputRef={searchInputRef}
            />
          </Grid>

          <Grid item xs={12} className={classes.contactList}>
            {options.length === 0 && !loading && (
              <div
                className={classes.addNewContainer}
                onClick={handleOpenNewContactModal}
              >
                <AddIcon className={classes.addIcon} />
                <Typography className={classes.addText}>
                  Adicionar novo contato "{searchParam}"
                </Typography>
              </div>
            )}

            {options.map((contact) => (
              <div key={contact.id} className={classes.contactRow}>
                <div className={classes.contactInfo}>
                  <Checkbox
                    size="small"
                    className={classes.optionCheckbox}
                    checked={isContactSelected(contact)}
                    onChange={() => handleToggleContact(contact)}
                    color="primary"
                  />
                  <Avatar
                    className={classes.contactAvatar}
                    src={resolveContactAvatar(contact)}
                  >
                    {!resolveContactAvatar(contact) &&
                      (contact.name ? contact.name[0].toUpperCase() : "?")}
                  </Avatar>
                  <div className={classes.contactTextInfo}>
                    <Typography className={classes.contactName}>
                      {contact.name}
                    </Typography>
                    <Typography className={classes.contactNumber}>
                      {contact.number}
                    </Typography>
                  </div>
                </div>
              </div>
            ))}

            {options.length === 0 && !loading && searchParam.length < 3 && (
              <Typography className={classes.noContacts}>
                Digite pelo menos 3 caracteres para pesquisar
              </Typography>
            )}

            {options.length === 0 && !loading && searchParam.length >= 3 && (
              <Typography className={classes.noContacts}>
                Nenhum contato encontrado
              </Typography>
            )}

            {loading && options.length === 0 && (
              <Typography className={classes.noContacts}>
                Carregando contatos...
              </Typography>
            )}
          </Grid>
        </Grid>
      </StandardModal>
    </>
  );
};

export default ContactSendModal;
