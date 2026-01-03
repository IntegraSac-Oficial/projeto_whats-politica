import React, {
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useHistory } from "react-router-dom";

import { Can } from "../Can";
import { makeStyles } from "@material-ui/core/styles";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import usePlans from "../../hooks/usePlans";
import { AuthContext } from "../../context/Auth/AuthContext";
import { TicketsContext } from "../../context/Tickets/TicketsContext";
import ConfirmationModal from "../ConfirmationModal";
import * as Yup from "yup";
import { Formik, Form } from "formik";
import Button from "@material-ui/core/Button";
import TransferTicketModalCustom from "../TransferTicketModalCustom";
import AcceptTicketWithouSelectQueue from "../AcceptTicketWithoutQueueModal";
import StandardModal from "../ui/StandardModal";
import QuickOpportunityModal from "../QuickOpportunityModal";

import {
  Check,
  CornerUpLeft,
  X,
  ArrowLeftRight,
  MoreVertical,
  FileText,
  Link,
  Mic,
  Clock,
  Trash2,
  Reply,
  TrendingUp,
} from "lucide-react";

import ScheduleModal from "../ScheduleModal";
import ShowTicketOpen from "../ShowTicketOpenModal";
import { useToast } from "../../hooks/useToast";
import useCompanySettings from "../../hooks/useSettings/companySettings";
import ShowTicketLogModal from "../../components/ShowTicketLogModal";
import TicketExporter from "../TicketExporter";
import { ClickAwayListener } from "@material-ui/core";
import IconButtonWithTooltip from "../ui/IconButtonWithTooltip";
import clsx from "clsx";

const useStyles = makeStyles((theme) => ({
  actionButtons: {
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    flexShrink: 0,
    height: "30px",
    zIndex: theme.zIndex.drawer + 1,
    "& > *": {
      margin: theme.spacing(1),
    },
    paddingBottom: theme.spacing(1),
  },
  botoes: {
    display: "flex",
    padding: "15px",
    justifyContent: "flex-end",
    maxWidth: "100%",
  },
  heroIcon: {
    width: 20,
    height: 20,
  },
  attachmentWrapper: {
    position: "relative",
    display: "inline-flex",
    marginLeft: 0,
    zIndex: 2,
  },
  attachmentMenu: {
    position: "absolute",
    top: "100%",
    right: 0,
    backgroundColor: theme.palette.background.paper,
    borderRadius: "12px",
    padding: theme.spacing(1),
    marginTop: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
    boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
    minWidth: "220px",
    zIndex: 1300,
  },
  attachmentMenuItem: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1),
    borderRadius: "10px",
    cursor: "pointer",
    gap: theme.spacing(1.5),
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
      transform: "translateX(2px)",
    },
  },
  attachmentIcon: {
    width: 24,
    height: 24,
    color: "#fff",
    padding: theme.spacing(0.5),
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  attachmentText: {
    fontSize: "0.9rem",
    color: theme.palette.text.primary,
    fontWeight: 500,
  },
  toggleButton: {
    transition: "transform 0.3s ease",
  },
  toggleButtonOpen: {
    transform: "rotate(180deg)",
  },
  actionButton: {
    borderRadius: theme.borderRadius.medium,
    padding: "10px",
    display: "flex",
    gap: "8px",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: theme.palette.shadow.medium,
    color: "white",
    position: "relative",
    border: "2px solid transparent",
  },
  errorButton: {
    color: theme.palette.text.primary,
    "&:hover": {
      background: theme.palette.gradients.error,
      transform: "translateY(-1px)",
    },
  },
  successButton: {
    color: theme.palette.text.primary,
    "&:hover": {
      background: theme.palette.gradients.success,
      transform: "translateY(-1px)",
    },
  },
}));

const SessionSchema = Yup.object().shape({
  ratingId: Yup.string().required("Avaliação obrigatória"),
});

const TicketActionButtonsCustom = ({ ticket }) => {
  const classes = useStyles();

  const toast = useToast();
  const history = useHistory();
  const isMounted = useRef(true);
  const [loading, setLoading] = useState(false);
  const { user } = useContext(AuthContext);
  const { setCurrentTicket, setTabOpen } = useContext(TicketsContext);
  const [open, setOpen] = React.useState(false);
  const formRef = React.useRef(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [transferTicketModalOpen, setTransferTicketModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [contactId, setContactId] = useState(null);
  const [acceptAudioMessage, setAcceptAudio] = useState(
    ticket?.contact?.acceptAudioMessage || false
  );
  const [
    acceptTicketWithouSelectQueueOpen,
    setAcceptTicketWithouSelectQueueOpen,
  ] = useState(false);
  const [showTicketLogOpen, setShowTicketLogOpen] = useState(false);
  const [openTicketMessageDialog, setOpenTicketMessageDialog] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [showSchedules, setShowSchedules] = useState(false);
  const [enableIntegration, setEnableIntegration] = useState(
    ticket.useIntegration
  );

  const [openAlert, setOpenAlert] = useState(false);
  const [userTicketOpen, setUserTicketOpen] = useState("");
  const [queueTicketOpen, setQueueTicketOpen] = useState("");
  const [opportunityModalOpen, setOpportunityModalOpen] = useState(false);
  const [showPipeline, setShowPipeline] = useState(false);

  const menuRef = useRef(null);

  const { get: getSetting } = useCompanySettings();
  const { getPlanCompany } = usePlans();

  useEffect(() => {
    isMounted.current = true;

    fetchData();

    return () => {
      isMounted.current = false;
    };
  }, []);

  const fetchData = async () => {
    const companyId = user.companyId;
    const planConfigs = await getPlanCompany(undefined, companyId);
    setShowSchedules(planConfigs.plan.useSchedules);
    setOpenTicketMessageDialog(false);
    setShowTicketLogOpen(false);
    
    // Verificar permissão de pipeline
    if (planConfigs.plan.usePipeline) {
      if (user?.profile === "admin" || user?.allowPipeline === "enabled") {
        setShowPipeline(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  const handleClickOpen = async (e) => {
    const setting = await getSetting({
      column: "requiredTag",
    });

    if (setting?.requiredTag === "enabled") {
      try {
        const contactTags = await api.get(`/contactTags/${ticket.contact.id}`);
        if (!contactTags.data.tags) {
          toast.warning(i18n.t("messagesList.header.buttons.requiredTag"));
        } else {
          setOpen(true);
        }
      } catch (err) {
        toastError(err);
      }
    } else {
      setOpen(true);
    }
  };

  const handleClose = () => {
    if (formRef.current && formRef.current.resetForm) {
      formRef.current.resetForm();
    }
    setOpen(false);
  };

  const handleCloseAlert = () => {
    setOpenAlert(false);
    setLoading(false);
  };
  const handleOpenAcceptTicketWithouSelectQueue = async () => {
    setAcceptTicketWithouSelectQueueOpen(true);
  };

  const handleCloseScheduleModal = () => {
    setScheduleModalOpen(false);
    setContactId(null);
  };

  const handleOpenTransferModal = (e) => {
    setTransferTicketModalOpen(true);
    if (typeof handleClose == "function") handleClose();
  };

  const handleOpenConfirmationModal = (e) => {
    setConfirmationOpen(true);
    if (typeof handleClose == "function") handleClose();
  };

  const handleCloseTicketWithoutFarewellMsg = async () => {
    if (!isMounted.current) return;

    setLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}`, {
        status: "closed",
        userId: user?.id || null,
        sendFarewellMessage: false,
        amountUsedBotQueues: 0,
      });

      if (!isMounted.current) return;

      setLoading(false);

      setCurrentTicket((prevTicket) => ({
        ...prevTicket,
        status: "closed",
        userId: user?.id || null,
        code: "#closed",
      }));

      history.push("/tickets");
    } catch (err) {
      if (!isMounted.current) return;

      setLoading(false);
      toastError(err);
    }
  };

  const handleEnableIntegration = async () => {
    if (!isMounted.current) return;

    setLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}`, {
        useIntegration: !enableIntegration,
      });

      if (!isMounted.current) return;

      setEnableIntegration(!enableIntegration);
      setLoading(false);
    } catch (err) {
      if (!isMounted.current) return;

      setLoading(false);
      toastError(err);
    }
  };

  const handleShowLogTicket = async () => {
    setShowTicketLogOpen(true);
    setMenuOpen(false);
  };

  const handleContactToggleAcceptAudio = async () => {
    try {
      const contact = await api.put(
        `/contacts/toggleAcceptAudio/${ticket.contact.id}`
      );
      setAcceptAudio(contact.data.acceptAudioMessage);
    } catch (err) {
      toastError(err);
    }
  };

  const handleCloseTransferTicketModal = () => {
    setTransferTicketModalOpen(false);
  };

  const handleDeleteTicket = async () => {
    if (!isMounted.current) return;

    setLoading(true);
    try {
      await api.delete(`/tickets/${ticket.id}`);

      if (!isMounted.current) return;

      setLoading(false);
      history.push("/tickets");
    } catch (err) {
      if (!isMounted.current) return;

      setLoading(false);
      toastError(err);
    }
  };

  const handleUpdateTicketStatus = useCallback(
    async (e, status, userId) => {
      if (!isMounted.current) return;

      setLoading(true);
      try {
        await api.put(`/tickets/${ticket.id}`, {
          status: status,
          userId: userId || null,
        });

        if (isMounted.current) {
          setLoading(false);

          if (status === "pending") {
            setCurrentTicket((prevTicket) => ({
              ...prevTicket,
              status,
              userId: null,
              code: "#" + status,
            }));
            setTabOpen(status);
            setTimeout(() => {
              if (ticket.uuid) {
                history.push(`/tickets/${ticket.uuid}`);
              }
            }, 100);
          } else if (status === "open" || status === "group") {
            setCurrentTicket((prevTicket) => ({
              ...prevTicket,
              status,
              userId: userId || null,
              code: "#" + status,
            }));
            setTabOpen(status);
            setTimeout(() => {
              if (ticket.uuid) {
                history.push(`/tickets/${ticket.uuid}`);
              }
            }, 100);
          } else {
            setCurrentTicket((prevTicket) => ({
              ...prevTicket,
              status,
              userId: userId || null,
              code: "#" + status,
            }));
            history.push("/tickets");
          }
        }
      } catch (err) {
        if (isMounted.current) {
          setLoading(false);
          toastError(err);
        }
      }
    },
    [ticket.id, ticket.uuid, setCurrentTicket, setTabOpen, history]
  );

  const handleAcepptTicket = async (id) => {
    if (!isMounted.current) return;

    setLoading(true);
    try {
      const otherTicket = await api.put(`/tickets/${id}`, {
        status: ticket.isGroup ? "group" : "open",
        userId: user?.id,
      });

      if (!isMounted.current) return;

      if (otherTicket.data.id !== ticket.id) {
        if (otherTicket.data.userId !== user?.id) {
          setOpenAlert(true);
          setUserTicketOpen(otherTicket.data.user.name);
          setQueueTicketOpen(otherTicket.data.queue.name);
        } else {
          setLoading(false);

          setCurrentTicket({
            ...otherTicket.data,
            code: "#" + otherTicket.data.status,
          });
          setTabOpen(otherTicket.data.status);

          setTimeout(() => {
            if (otherTicket.data.uuid) {
              history.push(`/tickets/${otherTicket.data.uuid}`);
            }
          }, 100);
        }
      } else {
        setLoading(false);

        const newStatus = ticket.isGroup ? "group" : "open";

        setCurrentTicket({
          ...ticket,
          status: newStatus,
          code: "#" + newStatus,
        });
        setTabOpen(newStatus);

        setTimeout(() => {
          if (ticket.uuid) {
            history.push(`/tickets/${ticket.uuid}`);
          }
        }, 100);
      }
    } catch (err) {
      if (isMounted.current) {
        setLoading(false);
        toastError(err);
      }
    }
  };

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const handleClickAway = () => {
    setMenuOpen(false);
  };

  const renderMenuActions = () => {
    const menuItems = [
      ...(showPipeline ? [{
        icon: <TrendingUp className={classes.heroIcon} />,
        name: "Criar Oportunidade",
        action: () => setOpportunityModalOpen(true),
        color: "#2196F3",
      }] : []),
      {
        icon: <FileText className={classes.heroIcon} />,
        name: i18n.t("ticketsList.buttons.exportAsPDF"),
        action: () => setOpenTicketMessageDialog(true),
        color: "#7950F2",
      },
      {
        icon: <Clock className={classes.heroIcon} />,
        name: i18n.t("messagesList.header.buttons.logTicket"),
        action: handleShowLogTicket,
        color: "#00897B",
      },
      {
        icon: <Link className={classes.heroIcon} />,
        name: i18n.t("messagesList.header.buttons.enableIntegration"),
        action: handleEnableIntegration,
        color: enableIntegration ? "#4CAF50" : "#F44336",
      },
      {
        icon: <Mic className={classes.heroIcon} />,
        name: i18n.t("ticketOptionsMenu.acceptAudioMessage"),
        action: handleContactToggleAcceptAudio,
        color: acceptAudioMessage ? "#4CAF50" : "#F44336",
      },
    ];

    return (
      <div className={classes.attachmentMenu}>
        {menuItems.map((item, index) => (
          <div
            key={index}
            className={classes.attachmentMenuItem}
            onClick={() => {
              item.action();
              setMenuOpen(false);
            }}
          >
            <div
              className={classes.attachmentIcon}
              style={{ backgroundColor: item.color }}
            >
              {item.icon}
            </div>
            <span className={classes.attachmentText}>{item.name}</span>
          </div>
        ))}
        {(ticket.status === "open" || ticket.status === "group") && (
          <Can
            role={user.profile}
            perform="ticket-options:deleteTicket"
            yes={() => (
              <div
                className={classes.attachmentMenuItem}
                onClick={() => {
                  handleOpenConfirmationModal();
                  setMenuOpen(false);
                }}
              >
                <div
                  className={classes.attachmentIcon}
                  style={{ backgroundColor: "#F44336" }}
                >
                  <Trash2 className={classes.heroIcon} />
                </div>
                <span className={classes.attachmentText}>
                  {i18n.t("tickets.buttons.deleteTicket")}
                </span>
              </div>
            )}
          />
        )}
      </div>
    );
  };

  return (
    <>
      {openAlert && (
        <ShowTicketOpen
          isOpen={openAlert}
          handleClose={handleCloseAlert}
          user={userTicketOpen}
          queue={queueTicketOpen}
        />
      )}
      {acceptTicketWithouSelectQueueOpen && (
        <AcceptTicketWithouSelectQueue
          modalOpen={acceptTicketWithouSelectQueueOpen}
          onClose={(e) => setAcceptTicketWithouSelectQueueOpen(false)}
          ticketId={ticket.id}
          ticket={ticket}
        />
      )}
      {showTicketLogOpen && (
        <ShowTicketLogModal
          isOpen={showTicketLogOpen}
          handleClose={(e) => setShowTicketLogOpen(false)}
          ticketId={ticket.id}
        />
      )}
      {openTicketMessageDialog && (
        <TicketExporter
          open={openTicketMessageDialog}
          handleClose={() => setOpenTicketMessageDialog(false)}
          ticketId={ticket.id}
        />
      )}
      <div className={classes.actionButtons}>
        {/* Aceitar Sem Fila */}
        {ticket.status === "pending" &&
          (ticket.queueId === null || ticket.queueId === undefined) && (
            <IconButtonWithTooltip
              icon={() => <Check className={classes.heroIcon} />}
              tooltip={i18n.t("messagesList.header.buttons.accept")}
              onClick={(e) => handleOpenAcceptTicketWithouSelectQueue()}
            />
          )}
        {/* Aceitar Com Fila */}
        {ticket.status === "pending" && ticket.queueId !== null && (
          <IconButtonWithTooltip
            icon={() => <Check className={classes.heroIcon} />}
            tooltip={i18n.t("messagesList.header.buttons.accept")}
            onClick={(e) => handleUpdateTicketStatus(e, "open", user?.id)}
          />
        )}
        {/* Reabrir Sem Fila */}
        {ticket.status === "closed" &&
          (ticket.queueId === null || ticket.queueId === undefined) && (
            <IconButtonWithTooltip
              icon={() => <Reply className={classes.heroIcon} />}
              tooltip={i18n.t("messagesList.header.buttons.reopen")}
              onClick={(e) => handleOpenAcceptTicketWithouSelectQueue()}
            />
          )}
        {/* Reabrir Com Fila */}
        {ticket.status === "closed" && ticket.queueId !== null && (
          <IconButtonWithTooltip
            icon={() => <Reply className={classes.heroIcon} />}
            tooltip={i18n.t("messagesList.header.buttons.reopen")}
            onClick={(e) => handleAcepptTicket(ticket.id)}
          />
        )}
        {(ticket.status === "open" || ticket.status === "group") && (
          <>
            {/* Resolver */}
            <IconButtonWithTooltip
              icon={() => <X className={classes.heroIcon} />}
              tooltip={i18n.t("messagesList.header.buttons.resolve")}
              onClick={handleClickOpen}
            />
            {/* Devolver */}
            <IconButtonWithTooltip
              icon={() => <CornerUpLeft className={classes.heroIcon} />}
              tooltip={i18n.t("tickets.buttons.returnQueue")}
              onClick={(e) => {
                e.preventDefault();
                handleUpdateTicketStatus(e, "pending", null);
              }}
            />

            {/* Transferir */}
            <IconButtonWithTooltip
              icon={() => <ArrowLeftRight className={classes.heroIcon} />}
              tooltip={i18n.t("Transferir Ticket")}
              onClick={handleOpenTransferModal}
            />
          </>
        )}

        <ClickAwayListener onClickAway={handleClickAway}>
          <div
            className={classes.attachmentWrapper}
            ref={menuRef}
            style={{ position: "relative" }}
          >
            <IconButtonWithTooltip
              aria-controls="ticket-action-menu"
              aria-haspopup="true"
              icon={() => <MoreVertical className={classes.heroIcon} />}
              tooltip={i18n.t("messagesList.header.buttons.menu")}
              onClick={toggleMenu}
              className={clsx(classes.toggleButton, {
                [classes.toggleButtonOpen]: menuOpen,
              })}
            />

            {menuOpen && renderMenuActions()}
          </div>
        </ClickAwayListener>
      </div>

      <StandardModal
        title={i18n.t("messagesList.header.buttons.resolve")}
        open={open}
        onClose={handleClose}
        maxWidth="xs"
        showFooter={false}
      >
        <Formik
          enableReinitialize={true}
          validationSchema={SessionSchema}
          innerRef={formRef}
          initialValues={{ ratingId: "" }}
          onSubmit={(values, actions) => {
            setTimeout(() => {
              actions.setSubmitting(false);
              actions.resetForm();
            }, 400);
          }}
        >
          {({
            values,
            touched,
            errors,
            isSubmitting,
            setFieldValue,
            resetForm,
          }) => (
            <Form>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                <Button
                  onClick={(e) => handleCloseTicketWithoutFarewellMsg()}
                  className={`${classes.actionButton} ${classes.errorButton}`}
                  type="button"
                >
                  <X className={classes.heroIcon} />
                  {i18n.t("messagesList.header.dialogRatingWithoutFarewellMsg")}
                </Button>

                <Button
                  onClick={(e) =>
                    handleUpdateTicketStatus(
                      e,
                      "closed",
                      user?.id,
                      ticket?.queue?.id
                    )
                  }
                  className={`${classes.actionButton} ${classes.successButton}`}
                  type="button"
                >
                  <Check className={classes.heroIcon} />
                  {i18n.t("messagesList.header.dialogRatingCancel")}
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </StandardModal>

      {confirmationOpen && (
        <ConfirmationModal
          title={`${i18n.t("ticketOptionsMenu.confirmationModal.title")} #${
            ticket.id
          }?`}
          open={confirmationOpen}
          onClose={setConfirmationOpen}
          onConfirm={handleDeleteTicket}
        >
          {i18n.t("ticketOptionsMenu.confirmationModal.message")}
        </ConfirmationModal>
      )}

      {transferTicketModalOpen && (
        <TransferTicketModalCustom
          modalOpen={transferTicketModalOpen}
          onClose={handleCloseTransferTicketModal}
          ticketid={ticket.id}
          ticket={ticket}
        />
      )}

      {scheduleModalOpen && (
        <ScheduleModal
          open={scheduleModalOpen}
          onClose={handleCloseScheduleModal}
          aria-labelledby="form-dialog-title"
          contactId={contactId}
        />
      )}

      {opportunityModalOpen && (
        <QuickOpportunityModal
          open={opportunityModalOpen}
          onClose={() => setOpportunityModalOpen(false)}
          ticket={ticket}
          onSuccess={(opportunity) => {
            toast.success("Oportunidade criada com sucesso!");
          }}
        />
      )}
    </>
  );
};

export default TicketActionButtonsCustom;
