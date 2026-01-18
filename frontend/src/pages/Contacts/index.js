import React, {
  useState,
  useEffect,
  useReducer,
  useContext,
  useRef,
} from "react";
import { useToast } from "../../hooks/useToast";
import { useHistory } from "react-router-dom";

import { makeStyles } from "@material-ui/core/styles";
import Table from "@material-ui/core/Table";
import TableBody from "@material-ui/core/TableBody";
import TableCell from "@material-ui/core/TableCell";
import TableHead from "@material-ui/core/TableHead";
import TableRow from "@material-ui/core/TableRow";
import Paper from "@material-ui/core/Paper";
import Button from "@material-ui/core/Button";
import Avatar from "@material-ui/core/Avatar";
import { Facebook, Instagram, WhatsApp } from "@material-ui/icons";
import SearchIcon from "@material-ui/icons/Search";

import TextField from "@material-ui/core/TextField";
import InputAdornment from "@material-ui/core/InputAdornment";

import IconButton from "@material-ui/core/IconButton";
import Checkbox from "@material-ui/core/Checkbox";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import CheckCircleIcon from "@material-ui/icons/CheckCircle";
import CancelIcon from "@material-ui/icons/Cancel";
import BlockIcon from "@material-ui/icons/Block";
import DeleteSweepIcon from "@material-ui/icons/DeleteSweep";
import PlaylistAddIcon from "@material-ui/icons/PlaylistAdd";
import LabelIcon from "@material-ui/icons/Label";

import api from "../../services/api";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import ContactModal from "../../components/ContactModal";
import ConfirmationModal from "../../components/ConfirmationModal/";

import { i18n } from "../../translate/i18n";
import MainHeader from "../../components/MainHeader";
import Title from "../../components/Title";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import MainContainer from "../../components/MainContainer";
import toastError from "../../errors/toastError";

import { AuthContext } from "../../context/Auth/AuthContext";
import { Can } from "../../components/Can";
import NewTicketModal from "../../components/NewTicketModal";
import { TagsFilter } from "../../components/TagsFilter";
import PopupState, { bindTrigger, bindMenu } from "material-ui-popup-state";
import formatSerializedId from "../../utils/formatSerializedId";
import { v4 as uuidv4 } from "uuid";

import { ArrowDropDown, Backup, ContactPhone } from "@material-ui/icons";
import { Menu, MenuItem } from "@material-ui/core";
import Alert from "@material-ui/lab/Alert";

import ContactImportWpModal from "../../components/ContactImportWpModal";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import AddToContactListModal from "../../components/AddToContactListModal";
import AssignTagsModal from "../../components/AssignTagsModal";

const reducer = (state, action) => {
  if (action.type === "LOAD_CONTACTS") {
    const contacts = action.payload;
    const newContacts = [];

    contacts.forEach((contact) => {
      const contactIndex = state.findIndex((c) => c.id === contact.id);
      if (contactIndex !== -1) {
        state[contactIndex] = contact;
      } else {
        newContacts.push(contact);
      }
    });

    return [...state, ...newContacts];
  }

  if (action.type === "UPDATE_CONTACTS") {
    const contact = action.payload;
    const contactIndex = state.findIndex((c) => c.id === contact.id);

    if (contactIndex !== -1) {
      state[contactIndex] = contact;
      return [...state];
    } else {
      return [contact, ...state];
    }
  }

  if (action.type === "DELETE_CONTACT") {
    const contactId = action.payload;

    const contactIndex = state.findIndex((c) => c.id === contactId);
    if (contactIndex !== -1) {
      state.splice(contactIndex, 1);
    }
    return [...state];
  }

  if (action.type === "RESET") {
    return [];
  }
};

const useStyles = makeStyles((theme) => ({
  mainPaper: {
    flex: 1,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    borderRadius: "10px",
  },
  searchField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  button: {
    borderRadius: "10px",
  },
  userAvatar: {
    width: theme.spacing(4),
    height: theme.spacing(4),
  },
  tagsFilterContainer: {
    minWidth: 255,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  tableContainer: {
    tableLayout: "auto",
  },
  tableCellAvatar: {
    width: 50,
    minWidth: 50,
    padding: theme.spacing(0.5),
  },
  tableCellName: {
    minWidth: 100,
    maxWidth: 200,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    width: "auto",
  },
  tableCellNumber: {
    minWidth: 100,
    width: "auto",
  },
  tableCellEmail: {
    minWidth: 100,
    width: "auto",
  },
  tableCellWhatsapp: {
    minWidth: 100,
    width: "auto",
  },
  tableCellStatus: {
    width: 80,
    minWidth: 80,
  },
  tableCellActions: {
    minWidth: 160,
    width: 160,
  },
  actionsContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "nowrap",
    gap: theme.spacing(0.5),
  },
  deleteAllButton: {
    backgroundColor: theme.palette.error.main,
    color: "white",
    borderRadius: "10px",
    marginLeft: theme.spacing(1),
    "&:hover": {
      backgroundColor: theme.palette.error.dark,
    },
  },
  banner: {
    marginBottom: theme.spacing(1),
  },
  warningText: {
    color: theme.palette.error.main,
    fontWeight: "bold",
    marginTop: theme.spacing(2),
  },
  confirmInput: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
}));

const Contacts = () => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();

  const { user, socket } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [searchParam, setSearchParam] = useState("");
  const [contacts, dispatch] = useReducer(reducer, []);
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  const [importContactModalOpen, setImportContactModalOpen] = useState(false);
  const [deletingContact, setDeletingContact] = useState(null);
  const [ImportContacts, setImportContacts] = useState(null);
  const [blockingContact, setBlockingContact] = useState(null);
  const [unBlockingContact, setUnBlockingContact] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmChatsOpen, setConfirmChatsOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [totalContacts, setTotalContacts] = useState(0);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [contactTicket, setContactTicket] = useState({});
  const fileUploadRef = useRef(null);
  const [selectedTags, setSelectedTags] = useState([]);
  const { setCurrentTicket } = useContext(TicketsContext);
  const [deleteAllContactsOpen, setDeleteAllContactsOpen] = useState(false);
  const [deleteAllConfirmation, setDeleteAllConfirmation] = useState("");
  const [secondConfirmOpen, setSecondConfirmOpen] = useState(false);
  const [bulkDeleteStatus, setBulkDeleteStatus] = useState(null);
  const [bulkDeletedCount, setBulkDeletedCount] = useState(0);
  
  // Seleção múltipla
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [addToListModalOpen, setAddToListModalOpen] = useState(false);
  const [assignTagsModalOpen, setAssignTagsModalOpen] = useState(false);

  const { getAll: getAllSettings } = useCompanySettings();
  const [hideNum, setHideNum] = useState(false);
  const [enableLGPD, setEnableLGPD] = useState(false);
  useEffect(() => {
    async function fetchData() {
      const settingList = await getAllSettings(user.companyId);

      for (const [key, value] of Object.entries(settingList)) {
        if (key === "enableLGPD") setEnableLGPD(value === "enabled");
        if (key === "lgpdHideNumber") setHideNum(value === "enabled");
      }
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.companyId, getAllSettings]);

  const handleImportExcel = async () => {
    try {
      const formData = new FormData();
      formData.append("file", fileUploadRef.current.files[0]);
      await api.request({
        url: `/contacts/upload`,
        method: "POST",
        data: formData,
      });
      history.go(0);
    } catch (err) {
      toastError(err);
    }
  };

  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam, selectedTags]);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchContacts = async () => {
        try {
          const { data } = await api.get("/contacts/", {
            params: {
              searchParam,
              pageNumber,
              contactTag: JSON.stringify(selectedTags),
            },
          });
          dispatch({ type: "LOAD_CONTACTS", payload: data.contacts });
          setHasMore(data.hasMore);
          if (data.count !== undefined) {
            setTotalContacts(data.count);
          }
          setLoading(false);
        } catch (err) {
          toastError(err);
        }
      };
      fetchContacts();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, pageNumber, selectedTags]);

  useEffect(() => {
    const companyId = user.companyId;

    const onContactEvent = (data) => {
      if (data.action === "update" || data.action === "create") {
        dispatch({ type: "UPDATE_CONTACTS", payload: data.contact });
      }

      if (data.action === "delete") {
        dispatch({ type: "DELETE_CONTACT", payload: +data.contactId });
      }

      if (data.action === "refresh") {
        history.go(0);
      }
    };
    socket.on(`company-${companyId}-contact`, onContactEvent);

    const onMaintenanceEvent = (data) => {
      if (data.action === "deleteAllContacts") {
        if (data.status === "queued") {
          setBulkDeleteStatus("queued");
          toast.info(i18n.t("contacts.toasts.deleteAllQueued"));
        } else if (data.status === "started") {
          setBulkDeleteStatus("started");
          toast.info(i18n.t("contacts.toasts.deleteAllStarted"));
        } else if (data.status === "completed") {
          setBulkDeleteStatus("completed");
          setBulkDeletedCount(Number(data.count || 0));
          toast.success(i18n.t("contacts.toasts.deleteAllCompleted"));
          history.go(0);
        } else if (data.status === "error") {
          setBulkDeleteStatus("error");
          toast.error(i18n.t("contacts.toasts.deleteAllError"));
        }
      }
    };
    socket.on(`company-${companyId}-maintenance`, onMaintenanceEvent);

    return () => {
      socket.off(`company-${companyId}-contact`, onContactEvent);
      socket.off(`company-${companyId}-maintenance`, onMaintenanceEvent);
    };
  }, [socket, user.companyId, history, toast]);

  const handleSelectTicket = (ticket) => {
    const code = uuidv4();
    const { id, uuid } = ticket;
    setCurrentTicket({ id, uuid, code });
  };

  const handleCloseOrOpenTicket = (ticket) => {
    setNewTicketModalOpen(false);
    if (ticket !== undefined && ticket.uuid !== undefined) {
      handleSelectTicket(ticket);
      history.push(`/tickets/${ticket.uuid}`);
    }
  };

  const handleSelectedTags = (selecteds) => {
    const tags = selecteds.map((t) => t.id);
    setSelectedTags(tags);
  };

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleOpenContactModal = () => {
    setSelectedContactId(null);
    setContactModalOpen(true);
  };

  const handleCloseContactModal = () => {
    setSelectedContactId(null);
    setContactModalOpen(false);
  };

  const hadleEditContact = (contactId) => {
    setSelectedContactId(contactId);
    setContactModalOpen(true);
  };

  const handleDeleteContact = async (contactId) => {
    try {
      await api.delete(`/contacts/${contactId}`);
      toast.success(i18n.t("contacts.toasts.deleted"));
    } catch (err) {
      toastError(err);
    }
    setDeletingContact(null);
    setSearchParam("");
    setPageNumber(1);
  };

  const handleBlockContact = async (contactId) => {
    try {
      await api.put(`/contacts/block/${contactId}`, { active: false });
      toast.success("Contato bloqueado");
    } catch (err) {
      toastError(err);
    }
    setDeletingContact(null);
    setSearchParam("");
    setPageNumber(1);
    setBlockingContact(null);
  };

  const handleUnBlockContact = async (contactId) => {
    try {
      await api.put(`/contacts/block/${contactId}`, { active: true });
      toast.success("Contato desbloqueado");
    } catch (err) {
      toastError(err);
    }
    setDeletingContact(null);
    setSearchParam("");
    setPageNumber(1);
    setUnBlockingContact(null);
  };

  const handleimportContact = async () => {
    try {
      await api.post("/contacts/import");
      history.go(0);
      setImportContacts(false);
    } catch (err) {
      toastError(err);
      setImportContacts(false);
    }
  };

  const handleimportChats = async () => {
    try {
      await api.post("/contacts/import/chats");
      history.go(0);
    } catch (err) {
      toastError(err);
    }
  };

  const loadMore = () => {
    setPageNumber((prevState) => prevState + 1);
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      loadMore();
    }
  };

  const handleDeleteAllContacts = async () => {
    try {
      await api.delete("/contacts-all");
    } catch (err) {
      toastError(err);
    }
    setDeleteAllContactsOpen(false);
    setSecondConfirmOpen(false);
    setDeleteAllConfirmation("");
  };

  const handleFirstConfirmation = () => {
    if (deleteAllConfirmation === "DELETAR") {
      setSecondConfirmOpen(true);
      setDeleteAllContactsOpen(false);
    } else {
      toast.error(i18n.t("contacts.toasts.invalidConfirmation"));
    }
  };

  // Funções de seleção múltipla
  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedContactIds(contacts.map((c) => c.id));
    } else {
      setSelectedContactIds([]);
    }
  };

  const handleSelectContact = (contactId) => {
    setSelectedContactIds((prev) => {
      if (prev.includes(contactId)) {
        return prev.filter((id) => id !== contactId);
      }
      return [...prev, contactId];
    });
  };

  const handleOpenAddToListModal = () => {
    if (selectedContactIds.length === 0) {
      toast.error("Selecione pelo menos um contato");
      return;
    }
    setAddToListModalOpen(true);
  };

  const handleAddToListComplete = () => {
    setSelectedContactIds([]);
    toast.success("Contatos adicionados à lista!");
  };

  const handleOpenAssignTagsModal = () => {
    if (selectedContactIds.length === 0) {
      toast.error("Selecione pelo menos um contato");
      return;
    }
    setAssignTagsModalOpen(true);
  };

  const handleAssignTagsComplete = () => {
    setSelectedContactIds([]);
    toast.success("Tags atribuídas com sucesso!");
  };

  return (
    <MainContainer>
      {bulkDeleteStatus && (
        <div className={classes.banner}>
          <Alert severity={bulkDeleteStatus === "error" ? "error" : "info"}>
            {bulkDeleteStatus === "queued" &&
              (i18n.t("contacts.toasts.deleteAllQueued") ||
                "A exclusão em massa foi enfileirada.")}
            {bulkDeleteStatus === "started" &&
              (i18n.t("contacts.toasts.deleteAllInProgress") ||
                "Exclusão em massa em andamento...")}
            {bulkDeleteStatus === "completed" &&
              `${i18n.t(
                "contacts.toasts.deleteAllCompleted"
              )} (${bulkDeletedCount})`}
            {bulkDeleteStatus === "error" &&
              (i18n.t("contacts.toasts.deleteAllError") ||
                "Erro ao executar exclusão em massa.")}
          </Alert>
        </div>
      )}
      <NewTicketModal
        modalOpen={newTicketModalOpen}
        initialContact={contactTicket}
        onClose={(ticket) => {
          handleCloseOrOpenTicket(ticket);
        }}
      />
      <ContactModal
        open={contactModalOpen}
        onClose={handleCloseContactModal}
        aria-labelledby="form-dialog-title"
        contactId={selectedContactId}
      ></ContactModal>
      <ConfirmationModal
        title={
          deletingContact
            ? `${i18n.t("contacts.confirmationModal.deleteTitle")} ${
                deletingContact.name
              }?`
            : blockingContact
            ? `Bloquear Contato ${blockingContact.name}?`
            : unBlockingContact
            ? `Desbloquear Contato ${unBlockingContact.name}?`
            : ImportContacts
            ? `${i18n.t("contacts.confirmationModal.importTitlte")}`
            : `${i18n.t("contactListItems.confirmationModal.importTitlte")}`
        }
        open={confirmOpen}
        onClose={setConfirmOpen}
        onConfirm={(e) =>
          deletingContact
            ? handleDeleteContact(deletingContact.id)
            : blockingContact
            ? handleBlockContact(blockingContact.id)
            : unBlockingContact
            ? handleUnBlockContact(unBlockingContact.id)
            : ImportContacts
            ? handleimportContact()
            : handleImportExcel()
        }
      >
        {deletingContact
          ? `${i18n.t("contacts.confirmationModal.deleteMessage")}`
          : blockingContact
          ? `${i18n.t("contacts.confirmationModal.blockContact")}`
          : unBlockingContact
          ? `${i18n.t("contacts.confirmationModal.unblockContact")}`
          : ImportContacts
          ? `${i18n.t("contacts.confirmationModal.importMessage")}`
          : `${i18n.t("contactListItems.confirmationModal.importMessage")}`}
      </ConfirmationModal>

      <ConfirmationModal
        title={i18n.t("contacts.confirmationModal.deleteAllTitle")}
        open={deleteAllContactsOpen}
        onClose={() => {
          setDeleteAllContactsOpen(false);
          setDeleteAllConfirmation("");
        }}
        onConfirm={handleFirstConfirmation}
      >
        <div>{i18n.t("contacts.confirmationModal.deleteAllMessage")}</div>
        <div className={classes.warningText}>
          {i18n.t("contacts.confirmationModal.deleteAllWarning")}
        </div>
        <TextField
          label=""
          placeholder="DELETAR"
          value={deleteAllConfirmation}
          onChange={(e) => setDeleteAllConfirmation(e.target.value)}
          variant="outlined"
          size="small"
          fullWidth
          className={classes.confirmInput}
        />
      </ConfirmationModal>

      <ConfirmationModal
        title={i18n.t("contacts.confirmationModal.deleteAllFinalTitle")}
        open={secondConfirmOpen}
        onClose={() => {
          setSecondConfirmOpen(false);
          setDeleteAllConfirmation("");
        }}
        onConfirm={handleDeleteAllContacts}
      >
        <div>{i18n.t("contacts.confirmationModal.deleteAllFinalMessage")}</div>
      </ConfirmationModal>

      <ConfirmationModal
        title={i18n.t("contacts.confirmationModal.importChat")}
        open={confirmChatsOpen}
        onClose={setConfirmChatsOpen}
        onConfirm={(e) => handleimportChats()}
      >
        {i18n.t("contacts.confirmationModal.wantImport")}
      </ConfirmationModal>
      
      <AddToContactListModal
        open={addToListModalOpen}
        onClose={() => setAddToListModalOpen(false)}
        contactIds={selectedContactIds}
        onComplete={handleAddToListComplete}
      />
      
      <AssignTagsModal
        open={assignTagsModalOpen}
        onClose={() => setAssignTagsModalOpen(false)}
        contactIds={selectedContactIds}
        onComplete={handleAssignTagsComplete}
      />
      
      <MainHeader>
        <Title>
          {i18n.t("contacts.title")} ({totalContacts})
        </Title>
        <MainHeaderButtonsWrapper>
          <div className={classes.tagsFilterContainer}>
            <TagsFilter
              onFiltered={handleSelectedTags}
              size="small"
              margin="dense"
              compact={false}
            />
          </div>
          <TextField
            placeholder={i18n.t("contacts.searchPlaceholder")}
            type="search"
            variant="outlined"
            size="small"
            value={searchParam}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: "gray" }} />
                </InputAdornment>
              ),
            }}
            className={classes.searchField}
          />
          {selectedContactIds.length > 0 && (
            <>
              <Button
                variant="contained"
                color="primary"
                className={classes.button}
                onClick={handleOpenAssignTagsModal}
                startIcon={<LabelIcon />}
              >
                Atribuir Tags ({selectedContactIds.length})
              </Button>
              <Button
                variant="contained"
                color="primary"
                className={classes.button}
                onClick={handleOpenAddToListModal}
                startIcon={<PlaylistAddIcon />}
              >
                Adicionar à Lista ({selectedContactIds.length})
              </Button>
            </>
          )}
          <PopupState variant="popover" popupId="demo-popup-menu">
            {(popupState) => (
              <React.Fragment>
                <Button
                  variant="contained"
                  color="primary"
                  className={classes.button}
                  {...bindTrigger(popupState)}
                >
                  Importar / Exportar
                  <ArrowDropDown />
                </Button>
                <Menu {...bindMenu(popupState)}>
                  <MenuItem
                    onClick={() => {
                      setConfirmOpen(true);
                      setImportContacts(true);
                      popupState.close();
                    }}
                  >
                    <ContactPhone
                      fontSize="small"
                      color="primary"
                      style={{
                        marginRight: 10,
                      }}
                    />
                    {i18n.t("contacts.menu.importYourPhone")}
                  </MenuItem>
                  <MenuItem
                    onClick={() => {
                      setImportContactModalOpen(true);
                    }}
                  >
                    <Backup
                      fontSize="small"
                      color="primary"
                      style={{
                        marginRight: 10,
                      }}
                    />
                    {i18n.t("contacts.menu.importToExcel")}
                  </MenuItem>
                </Menu>
              </React.Fragment>
            )}
          </PopupState>
          <Button
            variant="contained"
            color="primary"
            className={classes.button}
            onClick={handleOpenContactModal}
          >
            {i18n.t("contacts.buttons.add")}
          </Button>

          <Can
            role={user.profile}
            perform="contacts-page:deleteAllContacts"
            yes={() => (
              <Button
                variant="contained"
                className={classes.deleteAllButton}
                disabled={
                  bulkDeleteStatus === "queued" ||
                  bulkDeleteStatus === "started"
                }
                onClick={() => setDeleteAllContactsOpen(true)}
                startIcon={<DeleteSweepIcon />}
              >
                {i18n.t("contacts.buttons.deleteAll")}
              </Button>
            )}
          />
        </MainHeaderButtonsWrapper>
      </MainHeader>

      {importContactModalOpen && (
        <ContactImportWpModal
          isOpen={importContactModalOpen}
          handleClose={() => setImportContactModalOpen(false)}
          selectedTags={selectedTags}
          hideNum={hideNum}
          userProfile={user.profile}
        />
      )}
      <Paper
        className={classes.mainPaper}
        variant="outlined"
        onScroll={handleScroll}
      >
        <>
          <input
            style={{ display: "none" }}
            id="upload"
            name="file"
            type="file"
            accept=".xls,.xlsx"
            onChange={() => {
              setConfirmOpen(true);
            }}
            ref={fileUploadRef}
          />
        </>
        <Table size="small" stickyHeader className={classes.tableContainer}>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox" style={{ width: 40 }}>
                <Checkbox
                  indeterminate={
                    selectedContactIds.length > 0 &&
                    selectedContactIds.length < contacts.length
                  }
                  checked={
                    contacts.length > 0 &&
                    selectedContactIds.length === contacts.length
                  }
                  onChange={handleSelectAll}
                  color="primary"
                />
              </TableCell>
              <TableCell
                className={classes.tableCellAvatar}
                padding="checkbox"
              />
              <TableCell className={classes.tableCellName}>
                {i18n.t("contacts.table.name")}
              </TableCell>
              <TableCell className={classes.tableCellNumber} align="center">
                {i18n.t("contacts.table.whatsapp")}
              </TableCell>
              <TableCell className={classes.tableCellEmail} align="center">
                {i18n.t("contacts.table.email")}
              </TableCell>
              <TableCell className={classes.tableCellWhatsapp} align="center">
                {i18n.t("contacts.table.whatsapp")}
              </TableCell>
              <TableCell className={classes.tableCellStatus} align="center">
                {"Status"}
              </TableCell>
              <TableCell className={classes.tableCellActions} align="center">
                {i18n.t("contacts.table.actions")}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            <>
              {contacts.map((contact) => (
                <TableRow 
                  key={contact.id}
                  selected={selectedContactIds.includes(contact.id)}
                >
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selectedContactIds.includes(contact.id)}
                      onChange={() => handleSelectContact(contact.id)}
                      color="primary"
                    />
                  </TableCell>
                  <TableCell
                    className={classes.tableCellAvatar}
                    style={{ paddingRight: 0 }}
                  >
                    {
                      <Avatar
                        src={require("../../utils/avatar").resolveContactAvatar(
                          contact
                        )}
                        className={classes.userAvatar}
                      />
                    }
                  </TableCell>
                  <TableCell className={classes.tableCellName}>
                    {contact.name}
                  </TableCell>
                  <TableCell className={classes.tableCellNumber} align="center">
                    {enableLGPD && hideNum && user.profile === "user"
                      ? contact.isGroup
                        ? contact.number
                        : formatSerializedId(contact?.number) === null
                        ? contact.number.slice(0, -6) +
                          "**-**" +
                          contact?.number.slice(-2)
                        : formatSerializedId(contact?.number)?.slice(0, -6) +
                          "**-**" +
                          contact?.number?.slice(-2)
                      : contact.isGroup
                      ? contact.number
                      : formatSerializedId(contact?.number)}
                  </TableCell>
                  <TableCell className={classes.tableCellEmail} align="center">
                    {contact.email}
                  </TableCell>
                  <TableCell className={classes.tableCellWhatsapp}>
                    {contact?.whatsapp?.name}
                  </TableCell>
                  <TableCell className={classes.tableCellStatus} align="center">
                    {contact.active ? (
                      <CheckCircleIcon
                        style={{ color: "green" }}
                        fontSize="small"
                      />
                    ) : (
                      <CancelIcon style={{ color: "red" }} fontSize="small" />
                    )}
                  </TableCell>
                  <TableCell
                    className={classes.tableCellActions}
                    align="center"
                  >
                    <div className={classes.actionsContainer}>
                      <IconButton
                        size="small"
                        disabled={!contact.active}
                        onClick={() => {
                          setContactTicket(contact);
                          setNewTicketModalOpen(true);
                        }}
                      >
                        {contact.channel === "whatsapp" && (
                          <WhatsApp style={{ color: "green" }} />
                        )}
                        {contact.channel === "instagram" && (
                          <Instagram style={{ color: "purple" }} />
                        )}
                        {contact.channel === "facebook" && (
                          <Facebook style={{ color: "blue" }} />
                        )}
                      </IconButton>

                      <IconButton
                        size="small"
                        onClick={() => hadleEditContact(contact.id)}
                      >
                        <EditIcon color="secondary" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={
                          contact.active
                            ? () => {
                                setConfirmOpen(true);
                                setBlockingContact(contact);
                              }
                            : () => {
                                setConfirmOpen(true);
                                setUnBlockingContact(contact);
                              }
                        }
                      >
                        {contact.active ? (
                          <BlockIcon color="secondary" />
                        ) : (
                          <CheckCircleIcon color="secondary" />
                        )}
                      </IconButton>
                      <Can
                        role={user.profile}
                        perform="contacts-page:deleteContact"
                        yes={() => (
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              setConfirmOpen(true);
                              setDeletingContact(contact);
                            }}
                          >
                            <DeleteOutlineIcon color="secondary" />
                          </IconButton>
                        )}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {loading && (
                <TableRowSkeleton contactsLayout avatar={false} columns={0} />
              )}
            </>
          </TableBody>
        </Table>
      </Paper>
    </MainContainer>
  );
};

export default Contacts;
