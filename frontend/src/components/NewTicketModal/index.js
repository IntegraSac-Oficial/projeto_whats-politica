import React, { useState, useEffect, useContext } from "react";
import {
  makeStyles,
  Typography,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  IconButton,
  Tooltip,
} from "@material-ui/core";
import Autocomplete, {
  createFilterOptions,
} from "@material-ui/lab/Autocomplete";
import TextField from "@material-ui/core/TextField";
import CircularProgress from "@material-ui/core/CircularProgress";
import { PersonAdd, Add as AddIcon } from "@material-ui/icons";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import ContactModal from "../ContactModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import { useToast } from "../../hooks/useToast";
import ShowTicketOpen from "../ShowTicketOpenModal";
import StandardModal from "../ui/StandardModal";
import ConnectionIcon from "../ConnectionIcon";

const useStyles = makeStyles((theme) => ({
  modalContent: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    width: "100%",
  },
  formContainer: {
    width: "100%",
    margin: "0 auto",
  },
  formControl: {
    margin: theme.spacing(1, 0),
    minWidth: "100%",
  },
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
  chip: {
    margin: 0,
    height: 20,
    fontSize: "0.7rem",
    "& .MuiChip-label": {
      padding: "0 6px",
    },
  },
  selectMenu: {
    height: 40,
    minHeight: 40,
    borderRadius: 12,
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: 12,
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
  autoComplete: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      height: 40,
      minHeight: 40,
      display: "flex",
      alignItems: "center",
    },
    "& .MuiAutocomplete-input": {
      padding: "0 0 !important",
      height: "auto",
    },
  },
  online: {
    fontSize: 11,
    color: "#25d366",
  },
  offline: {
    fontSize: 11,
    color: "#e1306c",
  },
  connectionIcon: {
    display: "inline-flex",
    alignItems: "center",
    marginRight: 2,
    "& svg": {
      width: "16px",
      height: "16px",
    },
  },
  queueColor: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    marginRight: 5,
    display: "inline-block",
  },
  contactNameInput: {
    height: 40,
    minHeight: 40,
    marginBottom: theme.spacing(1.5),
    "& .MuiAutocomplete-inputRoot": {
      borderRadius: 12,
      padding: "0 14px",
      alignItems: "center",
    },
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: 12,
    },
    "& .MuiOutlinedInput-input": {
      padding: "10.5px 0",
      height: "100%",
      display: "flex",
      alignItems: "center",
    },
    "& .MuiInputLabel-formControl": {
      top: -5,
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 14px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  textFieldRoot: {
    display: "flex",
    alignItems: "center",
  },
  gridContainer: {
    marginTop: theme.spacing(1),
  },
  addContactButton: {
    borderRadius: 12,
    border: `1px solid ${theme.palette.divider}`,
    width: 40,
    height: 40,
    minWidth: 40,
    color: theme.palette.primary.main,
    "&:hover": {
      backgroundColor: theme.palette.primary.main + "10",
      borderColor: theme.palette.primary.main,
    },
  },
  contactSearchRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: theme.spacing(1),
  },
}));

const filter = createFilterOptions({
  trim: true,
});

const NewTicketModal = ({ modalOpen, onClose, initialContact }) => {
  const classes = useStyles();
  const toast = useToast();
  const [options, setOptions] = useState([]);
  const [channelFilter, setChannelFilter] = useState(null);

  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [selectedQueue, setSelectedQueue] = useState("");
  const [selectedWhatsapp, setSelectedWhatsapp] = useState("");
  const [newContact, setNewContact] = useState({});
  const [whatsapps, setWhatsapps] = useState([]);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [newContactModalOpen, setNewContactModalOpen] = useState(false);
  const { user } = useContext(AuthContext);
  const { companyId, whatsappId } = user;

  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");

  const isFormValid = selectedContact && selectedQueue !== "";

  useEffect(() => {
    if (initialContact?.id !== undefined) {
      setOptions([initialContact]);
      setSelectedContact(initialContact);
    }
  }, [initialContact]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchConnections = async () => {
        try {
          const { data } = await api.get(`/whatsapp`, {
            params: { companyId, session: 0 },
          });
          const connected = Array.isArray(data)
            ? data.filter((w) => w?.status === "CONNECTED")
            : [];
          setWhatsapps(connected);

          if (whatsappId !== null && whatsappId !== undefined) {
            const exists = connected.some((w) => w.id === whatsappId);
            setSelectedWhatsapp(exists ? whatsappId : connected[0]?.id || "");
          } else {
            setSelectedWhatsapp((prev) =>
              connected.some((w) => w.id === prev)
                ? prev
                : connected[0]?.id || ""
            );
          }
        } catch (err) {
          // Ignore
        } finally {
          setLoading(false);
        }
      };

      if (user.queues.length === 1) {
        setSelectedQueue(user.queues[0].id);
      }

      fetchConnections();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [selectedContact, channelFilter, whatsappId, companyId, user.queues]);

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
          setOptions(data.contacts);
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

  const handleCustomClose = () => {
    onClose();
    setSearchParam("");
    setOpenAlert(false);
    setUserTicketOpen("");
    setQueueTicketOpen("");
    setSelectedContact(null);
  };

  const handleCloseAlert = () => {
    setOpenAlert(false);
    setLoading(false);
    setOpenAlert(false);
    setUserTicketOpen("");
    setQueueTicketOpen("");
  };

  const handleSaveTicket = async () => {
    if (!selectedContact?.id) return;
    if (selectedQueue === "") {
      toast.error("Selecione uma fila");
      return;
    }

    setLoading(true);
    try {
      const queueId = selectedQueue !== "" ? selectedQueue : null;
      const whatsappId = selectedWhatsapp !== "" ? selectedWhatsapp : null;
      const { data: ticket } = await api.post("/tickets", {
        contactId: selectedContact.id,
        queueId,
        whatsappId,
        userId: user.id,
        status: "open",
      });

      onClose(ticket);
    } catch (err) {
      const ticket = JSON.parse(err.response.data.error);

      if (ticket.userId !== user?.id) {
        setOpenAlert(true);
        setUserTicketOpen(ticket?.user?.name);
        setQueueTicketOpen(ticket?.queue?.name);
      } else {
        setOpenAlert(false);
        setUserTicketOpen("");
        setQueueTicketOpen("");
        setLoading(false);
        onClose(ticket);
      }
    }
    setLoading(false);
  };

  const handleSelectOption = (e, newValue) => {
    if (newValue?.number) {
      setSelectedContact(newValue);
    } else if (newValue?.name) {
      setNewContact({ name: newValue.name });
      setContactModalOpen(true);
    }
  };

  const handleCloseContactModal = () => {
    setContactModalOpen(false);
  };

  const handleAddNewContactTicket = (contact) => {
    setSelectedContact(contact);
    // Also add to options so it shows in the autocomplete
    if (contact && contact.id) {
      setOptions((prev) => {
        const exists = prev.some((c) => c.id === contact.id);
        return exists ? prev : [contact, ...prev];
      });
    }
  };

  const handleOpenNewContactModal = () => {
    setNewContactModalOpen(true);
  };

  const handleCloseNewContactModal = () => {
    setNewContactModalOpen(false);
  };

  const handleSaveNewContact = (contact) => {
    handleAddNewContactTicket(contact);
    setNewContactModalOpen(false);
  };

  const createAddContactOption = (filterOptions, params) => {
    const filtered = filter(filterOptions, params);
    if (params.inputValue !== "" && !loading && searchParam.length >= 3) {
      filtered.push({
        name: `${params.inputValue}`,
      });
    }
    return filtered;
  };

  const renderOption = (option) => {
    if (option.number) {
      return (
        <>
          <span className={classes.connectionIcon}>
            <ConnectionIcon connectionType={option.channel} />
          </span>
          <Typography
            component="span"
            style={{
              fontSize: 14,
              marginLeft: "8px",
            }}
          >
            {option.name} - {option.number}
          </Typography>
        </>
      );
    } else {
      return `${i18n.t("newTicketModal.add")} ${option.name}`;
    }
  };

  const renderOptionLabel = (option) => {
    if (option.number) {
      return `${option.name} - ${option.number}`;
    } else {
      return `${option.name}`;
    }
  };

  const renderContactAutocomplete = () => {
    if (initialContact === undefined || initialContact.id === undefined) {
      return (
        <Grid xs={12} item>
          <Box className={classes.contactSearchRow}>
            <Box flex={1}>
              <Autocomplete
                fullWidth
                options={options}
                loading={loading}
                clearOnBlur
                autoHighlight
                freeSolo
                clearOnEscape
                getOptionLabel={renderOptionLabel}
                renderOption={renderOption}
                filterOptions={createAddContactOption}
                onChange={(e, newValue) => {
                  setChannelFilter(newValue ? newValue.channel : "whatsapp");
                  handleSelectOption(e, newValue);
                }}
                className={classes.autoComplete}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={i18n.t("newTicketModal.fieldLabel")}
                    variant="outlined"
                    autoFocus
                    onChange={(e) => setSearchParam(e.target.value)}
                    onKeyPress={(e) => {
                      if (loading || !selectedContact) return;
                      else if (e.key === "Enter") {
                        handleSaveTicket();
                      }
                    }}
                    className={classes.contactNameInput}
                    InputLabelProps={{
                      className: classes.inputLabel,
                    }}
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <React.Fragment>
                          {loading ? (
                            <CircularProgress color="inherit" size={20} />
                          ) : null}
                          {params.InputProps.endAdornment}
                        </React.Fragment>
                      ),
                    }}
                  />
                )}
              />
            </Box>
            <Tooltip title="Criar novo contato">
              <IconButton
                className={classes.addContactButton}
                onClick={handleOpenNewContactModal}
                size="small"
              >
                <AddIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Grid>
      );
    }
    return null;
  };

  return (
    <>
      <StandardModal
        open={modalOpen}
        title={i18n.t("newTicketModal.title")}
        onClose={handleCustomClose}
        onConfirm={handleSaveTicket}
        maxWidth="xs"
        titleIcon={<PersonAdd />}
        confirmationText={i18n.t("newTicketModal.buttons.start")}
        cancelText={i18n.t("newTicketModal.buttons.cancel")}
        disableConfirmButton={!isFormValid}
        loading={loading}
        useButtonSpinner={true}
      >
        <div className={classes.modalContent}>
          <div className={classes.formContainer}>
            {renderContactAutocomplete()}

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

            <FormControl
              variant="outlined"
              fullWidth
              className={classes.formControl}
            >
              <InputLabel className={classes.inputLabel}>
                {i18n.t("tickets.search.filterConections")}
              </InputLabel>
              <Select
                value={selectedWhatsapp}
                onChange={(e) => setSelectedWhatsapp(e.target.value)}
                label={i18n.t("tickets.search.filterConections")}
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
                  const whatsapp = whatsapps.find((w) => w.id === selected);
                  return (
                    <Box display="flex" alignItems="center">
                      <span className={classes.connectionIcon}>
                        <ConnectionIcon
                          connectionType={whatsapp?.channel || "whatsapp"}
                        />
                      </span>
                      <span style={{ marginLeft: 8 }}>
                        {whatsapp?.name || "Selecione uma conexão"}
                        {whatsapp && (
                          <span
                            className={
                              whatsapp?.status === "CONNECTED"
                                ? classes.online
                                : classes.offline
                            }
                          >
                            &nbsp;({whatsapp?.status})
                          </span>
                        )}
                      </span>
                    </Box>
                  );
                }}
              >
                {whatsapps?.length > 0 &&
                  whatsapps.map((whatsapp) => (
                    <MenuItem
                      key={whatsapp.id}
                      value={whatsapp.id}
                      className={classes.menuItem}
                    >
                      <Box display="flex" alignItems="center">
                        <span className={classes.connectionIcon}>
                          <ConnectionIcon connectionType={whatsapp.channel} />
                        </span>
                        <span style={{ marginLeft: 8 }}>
                          {whatsapp.name}
                          <span
                            className={
                              whatsapp.status === "CONNECTED"
                                ? classes.online
                                : classes.offline
                            }
                          >
                            &nbsp;({whatsapp.status})
                          </span>
                        </span>
                      </Box>
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>
          </div>
        </div>
      </StandardModal>

      {contactModalOpen && (
        <ContactModal
          open={contactModalOpen}
          initialValues={newContact}
          onClose={handleCloseContactModal}
          onSave={handleAddNewContactTicket}
        />
      )}

      {newContactModalOpen && (
        <ContactModal
          open={newContactModalOpen}
          onClose={handleCloseNewContactModal}
          onSave={handleSaveNewContact}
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
    </>
  );
};

export default NewTicketModal;
