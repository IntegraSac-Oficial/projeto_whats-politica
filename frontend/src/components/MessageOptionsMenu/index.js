import React, { useState, useContext, useEffect } from "react";
import { MenuItem, Menu, makeStyles } from "@material-ui/core";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import ConfirmationModal from "../ConfirmationModal";
import { ReplyMessageContext } from "../../context/ReplyingMessage/ReplyingMessageContext";
import { ForwardMessageContext } from "../../context/ForwarMessage/ForwardMessageContext";
import { EditMessageContext } from "../../context/EditingMessage/EditingMessageContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import toastError from "../../errors/toastError";
import { useHistory } from "react-router-dom";
import { AuthContext } from "../../context/Auth/AuthContext";
import ForwardModal from "../../components/ForwardMessageModal";
import ShowTicketOpen from "../ShowTicketOpenModal";
import AcceptTicketWithoutQueue from "../AcceptTicketWithoutQueueModal";
import useTranscriber from "../../hooks/useTranscriber";
import usePlans from "../../hooks/usePlans";
import useCompanySettings from "../../hooks/useSettings/companySettings";

import DeleteIcon from "@material-ui/icons/Delete";
import EditIcon from "@material-ui/icons/Edit";
import ReplyIcon from "@material-ui/icons/Reply";
import ChatIcon from "@material-ui/icons/Chat";
import GetAppIcon from "@material-ui/icons/GetApp";
import MicIcon from "@material-ui/icons/Mic";

const useStyles = makeStyles((theme) => ({
  menu: {
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing(0.5),
    "& .MuiList-padding": {
      padding: theme.spacing(0.5),
    },
    backgroundColor: theme.palette.background.paper,
    boxShadow: theme.palette.shadow.medium,
    maxHeight: "400px",
    overflowY: "auto",
    "&::-webkit-scrollbar": {
      width: "6px",
    },
    "&::-webkit-scrollbar-track": {
      background: "transparent",
    },
    "&::-webkit-scrollbar-thumb": {
      background: theme.palette.divider,
      borderRadius: "3px",
    },
  },
  menuItem: {
    borderRadius: theme.borderRadius.medium,
    padding: theme.spacing(1, 1.5),
    margin: theme.spacing(0.3, 0),
    minHeight: "40px",
    display: "flex",
    alignItems: "center",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
    "&:disabled": {
      opacity: 0.5,
      cursor: "not-allowed",
    },
    "& .MuiListItemIcon-root": {
      minWidth: "36px",
    },
  },
  itemIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.text.secondary,
    fontSize: 20,
  },
  replyIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.success.main,
    fontSize: 20,
  },
  editIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.warning.main,
    fontSize: 20,
  },
  deleteIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.error.main,
    fontSize: 20,
  },
  itemText: {
    fontSize: "0.9rem",
  },
  mirroredIcon: {
    marginRight: theme.spacing(1),
    color: theme.palette.text.secondary,
    fontSize: 20,
    transform: "scaleY(-1) rotate(180deg)",
  },
}));

const MessageOptionsMenu = ({
  message,
  menuOpen,
  handleClose,
  anchorEl,
  isGroup,
  queueId,
  whatsappId,
}) => {
  const classes = useStyles();
  const { setReplyingMessage } = useContext(ReplyMessageContext);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const { user } = useContext(AuthContext);
  const editingContext = useContext(EditMessageContext);
  const setEditingMessage = editingContext
    ? editingContext.setEditingMessage
    : null;
  const { setTabOpen } = useContext(TicketsContext);
  const history = useHistory();

  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");
  const [
    acceptTicketWithouSelectQueueOpen,
    setAcceptTicketWithouSelectQueueOpen,
  ] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(null);
  const { transcribe, transcribeFromMe, isTranscribing } = useTranscriber();
  const { getPlanCompany } = usePlans();
  const { getAll: getCompanySettings } = useCompanySettings();
  const [aiTranscriberEnabled, setAiTranscriberEnabled] = useState(false);
  const [useAiTranscriber, setUseAiTranscriber] = useState("disabled");
  const [loadingTranscriberCheck, setLoadingTranscriberCheck] = useState(false);
  const [hasCheckedTranscriber, setHasCheckedTranscriber] = useState(false);

  useEffect(() => {
    // Only check once when component mounts or when companyId changes
    const checkTranscriberAccess = async () => {
      if (!user?.companyId || hasCheckedTranscriber) {
        return;
      }

      try {
        setLoadingTranscriberCheck(true);
        setHasCheckedTranscriber(true);
        
        // Check plan permission
        const planConfigs = await getPlanCompany({}, user.companyId);
        const planAllows = planConfigs?.plan?.useAiTranscriber || false;
        setAiTranscriberEnabled(planAllows);

        // Check company settings
        if (planAllows) {
          const settings = await getCompanySettings(user.companyId);
          setUseAiTranscriber(settings?.useAiTranscriber || "disabled");
        } else {
          setUseAiTranscriber("disabled");
        }
      } catch (error) {
        console.error("Error checking transcriber access:", error);
        setAiTranscriberEnabled(false);
        setUseAiTranscriber("disabled");
      } finally {
        setLoadingTranscriberCheck(false);
      }
    };

    checkTranscriberAccess();
  }, [user?.companyId]); // Removed functions from dependencies to prevent re-runs

  const {
    showSelectMessageCheckbox,
    setShowSelectMessageCheckbox,
    selectedMessages,
    forwardMessageModalOpen,
    setForwardMessageModalOpen,
  } = useContext(ForwardMessageContext);

  const handleSaveTicket = async (contactId) => {
    if (!contactId) return;

    try {
      const { data: ticket } = await api.post("/tickets", {
        contactId: contactId,
        userId: user?.id,
        status: "open",
        queueId: queueId,
        whatsappId: whatsappId,
      });

      setTicketOpen(ticket);
      if (ticket.queueId === null) {
        setAcceptTicketWithouSelectQueueOpen(true);
      } else {
        setTabOpen("open");
        history.push(`/tickets/${ticket.uuid}`);
      }
    } catch (err) {
      const ticket = JSON.parse(err.response.data.error);

      if (ticket.userId !== user?.id) {
        setOpenAlert(true);
        setUserTicketOpen(ticket.user.name);
        setQueueTicketOpen(ticket.queue.name);
      } else {
        setOpenAlert(false);
        setUserTicketOpen("");
        setQueueTicketOpen("");

        setTabOpen(ticket.status);
        history.push(`/tickets/${ticket.uuid}`);
      }
    }
    handleClose();
  };

  const handleCloseAlert = () => {
    setOpenAlert(false);
    setOpenAlert(false);
    setUserTicketOpen("");
    setQueueTicketOpen("");
  };

  const handleSetShowSelectCheckbox = () => {
    setShowSelectMessageCheckbox(!showSelectMessageCheckbox);
    handleClose();
  };

  const handleDeleteMessage = async () => {
    try {
      await api.delete(`/messages/${message.id}`);
    } catch (err) {
      toastError(err);
    }
  };

  const handleEditMessage = async () => {
    setEditingMessage(message);
    handleClose();
  };

  const hanldeReplyMessage = () => {
    setReplyingMessage(message);
    handleClose();
  };

  const isWithinFifteenMinutes = () => {
    if (!message || !message.createdAt) return false;
    
    const fifteenMinutesInMilliseconds = 15 * 60 * 1000;
    const currentTime = new Date();
    const messageTime = new Date(message.createdAt);

    return currentTime - messageTime <= fifteenMinutesInMilliseconds;
  };

  const handleOpenConfirmationModal = (e) => {
    setConfirmationOpen(true);
    handleClose();
  };

  const mimeTypes = {
    ".ogg": "audio/ogg",
    ".opus": "audio/opus",
    ".mp3": "audio/mpeg",
    ".m4a": "audio/mp4",
    ".wav": "audio/wav",
    ".mp4": "audio/mp4",
  };

  const getMimeType = (fileName) => {
    const extension = fileName
      .substring(fileName.lastIndexOf("."))
      .toLowerCase();
    return mimeTypes[extension] || "application/octet-stream";
  };

  const handleDownloadAudio = async (url) => {
    try {
      const fileName = url.split("/").pop() || "audio";
      const mimeType = getMimeType(fileName);

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": mimeType,
        },
        mode: "cors",
      });

      if (!response.ok) {
        throw new Error("Network response was not ok");
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = fileName;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(blobUrl);

      handleClose();
    } catch (error) {
      console.error("Erro ao tentar baixar o áudio:", error);
      alert("Não foi possível baixar o áudio. Por favor, tente novamente.");
    }
  };

  const handleTranscribeAudio = async () => {
    if (isTranscribing) return;

    // Close menu immediately to prevent positioning issues
    handleClose();

    try {
      await transcribe(message.id);
    } catch (error) {
      toastError(error);
    }
  };

  const handleTranscribeAudioFromMe = async (privateMode) => {
    if (isTranscribing) return;

    // Close menu immediately to prevent positioning issues
    handleClose();

    try {
      await transcribeFromMe(message.id, privateMode);
    } catch (error) {
      toastError(error);
    }
  };

  const handleTranscribeWithPrivateMode = async (messageId, privateMode) => {
    if (isTranscribing) return;

    // Close menu immediately to prevent positioning issues
    handleClose();
    
    try {
      await transcribeFromMe(messageId, privateMode);
    } catch (error) {
      toastError(error);
    }
  };

  const shouldShowTranscribeOptions = message &&
    message.mediaType === "audio" &&
    useAiTranscriber === "enabled" &&
    aiTranscriberEnabled;

  return (
    <>
      <AcceptTicketWithoutQueue
        modalOpen={acceptTicketWithouSelectQueueOpen}
        onClose={(e) => setAcceptTicketWithouSelectQueueOpen(false)}
        ticket={ticketOpen}
        ticketId={ticketOpen?.id}
      />
      <ShowTicketOpen
        isOpen={openAlert}
        handleClose={handleCloseAlert}
        user={userTicketOpen}
        queue={queueTicketOpen}
      />
      <ConfirmationModal
        title={i18n.t("messageOptionsMenu.confirmationModal.title")}
        open={confirmationOpen}
        onClose={setConfirmationOpen}
        onConfirm={handleDeleteMessage}
      >
        {i18n.t("messageOptionsMenu.confirmationModal.message")}
      </ConfirmationModal>
      <ForwardModal
        modalOpen={forwardMessageModalOpen}
        messages={selectedMessages}
        onClose={(e) => {
          setForwardMessageModalOpen(false);
          setShowSelectMessageCheckbox(false);
        }}
      />
      {anchorEl && (
        <Menu
          anchorEl={anchorEl}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
          open={menuOpen && !!anchorEl}
          onClose={handleClose}
          classes={{ paper: classes.menu }}
          elevation={6}
          MenuListProps={{ 
            autoFocus: false,
            style: { maxHeight: "400px", overflow: "auto" }
          }}
          PaperProps={{
            style: {
              maxHeight: "400px",
              overflow: "auto",
              minWidth: "200px",
            },
          }}
          transitionDuration={0}
        >
        {message && message.fromMe && (
          <MenuItem
            key="delete"
            onClick={handleOpenConfirmationModal}
            className={classes.menuItem}
          >
            <DeleteIcon className={`${classes.deleteIcon} menuIcon`} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.delete")}
            </span>
          </MenuItem>
        )}
        {message && message.fromMe && isWithinFifteenMinutes() && (
          <MenuItem
            key="edit"
            onClick={handleEditMessage}
            className={classes.menuItem}
          >
            <EditIcon className={`${classes.editIcon} menuIcon`} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.edit")}
            </span>
          </MenuItem>
        )}
        <MenuItem onClick={hanldeReplyMessage} className={classes.menuItem}>
          <ReplyIcon className={`${classes.replyIcon} menuIcon`} />
          <span className={classes.itemText}>
            {i18n.t("messageOptionsMenu.reply")}
          </span>
        </MenuItem>
        <MenuItem
          onClick={handleSetShowSelectCheckbox}
          className={classes.menuItem}
        >
          <ReplyIcon className={classes.mirroredIcon} />
          <span className={classes.itemText}>
            {i18n.t("messageOptionsMenu.forward")}
          </span>
        </MenuItem>
        {message && !message.fromMe && isGroup && (
          <MenuItem
            onClick={() => handleSaveTicket(message?.contact?.id)}
            className={classes.menuItem}
          >
            <ChatIcon className={classes.itemIcon} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.talkTo")}
            </span>
          </MenuItem>
        )}

        {message && message.mediaType === "audio" && (
          <MenuItem
            onClick={() => handleDownloadAudio(message.mediaUrl)}
            className={classes.menuItem}
          >
            <GetAppIcon className={classes.itemIcon} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.downloadAudio")}
            </span>
          </MenuItem>
        )}

        {shouldShowTranscribeOptions && (
          <MenuItem
            key="transcribe-private"
            onClick={() => handleTranscribeWithPrivateMode(message.id, true)}
            className={classes.menuItem}
            disabled={isTranscribing || loadingTranscriberCheck}
          >
            <MicIcon className={classes.itemIcon} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.transcribeAudioPrivate") ||
                "Transcrever Áudio (Privado)"}
            </span>
          </MenuItem>
        )}
        {shouldShowTranscribeOptions && (
          <MenuItem
            key="transcribe-public"
            onClick={() => handleTranscribeWithPrivateMode(message.id, false)}
            className={classes.menuItem}
            disabled={isTranscribing || loadingTranscriberCheck}
          >
            <MicIcon className={classes.itemIcon} />
            <span className={classes.itemText}>
              {i18n.t("messageOptionsMenu.transcribeAudioPublic") ||
                "Transcrever Áudio (Público)"}
            </span>
            </MenuItem>
          )}
        </Menu>
      )}
    </>
  );
};

export default MessageOptionsMenu;
