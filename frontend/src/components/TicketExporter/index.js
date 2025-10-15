import React, {
  useState,
  useEffect,
  useCallback,
  useContext,
  useRef,
} from "react";
import {
  makeStyles,
  Typography,
  CircularProgress,
  FormControl,
  RadioGroup,
  FormControlLabel,
  Radio,
  Select,
  MenuItem,
  InputLabel,
  Box,
} from "@material-ui/core";
import { jsPDF } from "jspdf";
import { PictureAsPdf as PdfIcon } from "@material-ui/icons";
import "jspdf-autotable";
import clsx from "clsx";
import moment from "moment";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import StandardModal from "../ui/StandardModal";
import { useToast } from "../../hooks/useToast";
import { QueueSelectedContext } from "../../context/QueuesSelected/QueuesSelectedContext";

const useStyles = makeStyles((theme) => ({
  modalContent: {
    padding: theme.spacing(1.5),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(1.5),
  },
  formControl: {
    minWidth: "100%",
    margin: theme.spacing(0.5, 0),
  },
  selectMenu: {
    height: 36,
    minHeight: 36,
    borderRadius: 12,
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: 12,
    },
  },
  loadingContainer: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing(3),
    flexDirection: "column",
    gap: theme.spacing(1.5),
  },
  previewContainer: {
    marginTop: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(1.5),
    maxHeight: 260,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    backgroundColor: theme.palette.background.default,
  },
  messageContainer: {
    display: "flex",
    flexDirection: "column",
    marginBottom: theme.spacing(0.8),
    maxWidth: "85%",
  },
  messageWrapper: {
    width: "100%",
    display: "flex",
    justifyContent: "flex-start",
    alignItems: "flex-start",
  },
  messageWrapperRight: {
    justifyContent: "flex-end",
  },
  incomingMessage: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: "10px 10px 10px 0",
    padding: theme.spacing(0.8, 1.2),
    boxShadow: "0 1px 0.5px rgba(0,0,0,0.13)",
    width: "fit-content",
    maxWidth: "100%",
  },
  outgoingMessage: {
    backgroundColor: "#005c4b",
    color: "#fff",
    borderRadius: "10px 10px 0 10px",
    padding: theme.spacing(0.8, 1.2),
    boxShadow: "0 1px 0.5px rgba(0,0,0,0.13)",
    width: "fit-content",
    maxWidth: "100%",
  },
  messageInfo: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "0.7rem",
    color: "rgba(255, 255, 255, 0.7)",
    marginTop: theme.spacing(0.3),
  },
  messageInfoIncoming: {
    color: theme.palette.text.secondary,
  },
  userName: {
    fontWeight: 600,
    fontSize: "0.75rem",
    marginBottom: theme.spacing(0.3),
  },
  selectContainer: {
    marginTop: theme.spacing(1),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(1),
  },
  inputLabel: {
    fontSize: "0.85rem",
    transform: "translate(14px, 12px) scale(1)",
    "&.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  messageText: {
    wordBreak: "break-word",
    fontSize: "0.85rem",
    lineHeight: 1.3,
  },
}));

const exportTypes = {
  CURRENT: "current",
  SPECIFIC: "specific",
  ALL: "all",
};

export default function TicketExporter({ open, handleClose, ticketId }) {
  const classes = useStyles();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [exportType, setExportType] = useState(exportTypes.CURRENT);
  const [messages, setMessages] = useState([]);
  const [contact, setContact] = useState(null);
  const [currentTicketData, setCurrentTicketData] = useState(null);
  const [ticketOptions, setTicketOptions] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [previewMessages, setPreviewMessages] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const { selectedQueuesMessage } = useContext(QueueSelectedContext);
  const selectedQueuesRef = useRef(selectedQueuesMessage);
  const toastRef = useRef(toast);
  const ticketsLoadedForContactRef = useRef(null);
  const isFetchingTicketsRef = useRef(false);
  const specificTicketDataRef = useRef(null);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);
  useEffect(() => {
    selectedQueuesRef.current = selectedQueuesMessage;
  }, [selectedQueuesMessage]);

  const loadAllMessagesFromTicket = useCallback(
    async (ticketIdToLoad, options = {}) => {
      const { allTickets = false } = options;
      try {
        let hasMoreMessages = true;
        let pageNumber = 1;
        let allMessages = [];

        while (hasMoreMessages) {
          const params = {
            pageNumber,
            limit: 50,
            processed: true,
            includePrivate: false,
          };
          if (allTickets) params.allTickets = true;
          let effectiveQueues = Array.isArray(selectedQueuesRef.current)
            ? selectedQueuesRef.current
            : [];

          if (
            !allTickets &&
            (!effectiveQueues || effectiveQueues.length === 0)
          ) {
            if (String(ticketIdToLoad) === String(ticketId)) {
              if (currentTicketData?.queueId) {
                effectiveQueues = [currentTicketData.queueId];
              }
            } else if (
              specificTicketDataRef.current &&
              String(specificTicketDataRef.current.id) ===
                String(ticketIdToLoad) &&
              specificTicketDataRef.current.queueId
            ) {
              effectiveQueues = [specificTicketDataRef.current.queueId];
            }
          }

          if (effectiveQueues && effectiveQueues.length > 0) {
            params.selectedQueues = JSON.stringify(effectiveQueues);
          }

          const { data } = await api.get(`/messages/${ticketIdToLoad}`, {
            params,
          });

          const filteredMessages = allTickets
            ? data.messages || []
            : (data.messages || []).filter(
                (m) => m.ticketId === parseInt(ticketIdToLoad)
              );

          allMessages = [...allMessages, ...filteredMessages];

          hasMoreMessages = data.hasMore;
          pageNumber += 1;

          if (pageNumber > 200) break;
        }

        if (allMessages.length > 0) {
          if (ticketIdToLoad === ticketId && !allTickets) {
            setMessages(allMessages);
            setPreviewMessages(allMessages);
          } else {
            setPreviewMessages(allMessages);
          }
        } else {
          if (ticketIdToLoad === ticketId && !allTickets) {
            setMessages([]);
          }
          setPreviewMessages([]);
          toastRef.current &&
            toastRef.current.warning(
              allTickets
                ? "Não foram encontradas mensagens nos tickets deste contato"
                : "Não foram encontradas mensagens para este ticket"
            );
        }

        return allMessages;
      } catch (err) {
        console.error(
          `Erro ao carregar mensagens (allTickets=${Boolean(
            options.allTickets
          )}):`,
          err
        );
        toastError(err, toastRef.current);
        return [];
      }
    },
    [ticketId, currentTicketData?.queueId]
  );

  const loadCurrentTicketData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: ticketData } = await api.get(`/tickets/${ticketId}`);
      if (!ticketData) {
        throw new Error("Não foi possível carregar os dados do ticket");
      }
      setCurrentTicketData(ticketData);
      setContact(ticketData.contact);
      await loadAllMessagesFromTicket(ticketId);
    } catch (err) {
      console.error("Erro ao carregar dados do ticket atual:", err);
      toastError(err, toastRef.current);
      setMessages([]);
      setPreviewMessages([]);
    } finally {
      setLoading(false);
    }
  }, [ticketId, loadAllMessagesFromTicket]);

  const loadAllContactTickets = useCallback(async () => {
    if (!contact?.id) return;
    if (ticketsLoadedForContactRef.current === contact.id) return;
    if (isFetchingTicketsRef.current) return;
    isFetchingTicketsRef.current = true;
    setLoadingTickets(true);
    try {
      const { data: contactTickets } = await api.get(
        `/tickets/contact/${contact.id}`
      );
      const filteredTickets = contactTickets
        .filter((t) => t.id !== parseInt(ticketId))
        .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      setTicketOptions(filteredTickets);
      ticketsLoadedForContactRef.current = contact.id;
      if (filteredTickets.length === 0) {
        toastRef.current.info(
          "Este contato não possui outros tickets disponíveis para exportação"
        );
      }
    } catch (err) {
      console.error("Erro ao carregar tickets do contato:", err);
      toastError(err, toastRef.current);
      setTicketOptions([]);
    } finally {
      setLoadingTickets(false);
      isFetchingTicketsRef.current = false;
    }
  }, [contact?.id, ticketId]);

  const loadSpecificTicketMessages = useCallback(async () => {
    if (!selectedTicketId) return;
    setLoading(true);
    setPreviewMessages([]);
    try {
      const { data: ticketData } = await api.get(
        `/tickets/${selectedTicketId}`
      );
      if (!ticketData || ticketData.contactId !== contact.id) {
        toastRef.current &&
          toastRef.current.error(
            "Ticket inválido ou não pertence a este contato"
          );
        setSelectedTicketId("");
        setLoading(false);
        return;
      }
      specificTicketDataRef.current = ticketData;
      await loadAllMessagesFromTicket(selectedTicketId);
    } catch (err) {
      console.error("Erro ao carregar mensagens do ticket específico:", err);
      toastError(err, toastRef.current);
      setPreviewMessages([]);
      setSelectedTicketId("");
    } finally {
      setLoading(false);
    }
  }, [selectedTicketId, contact?.id, loadAllMessagesFromTicket]);

  useEffect(() => {
    if (!open) return;
    setExportType(exportTypes.CURRENT);
    setSelectedTicketId("");
    setPreviewMessages([]);
    loadCurrentTicketData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ticketId]);

  useEffect(() => {
    if (exportType === exportTypes.CURRENT) {
      setSelectedTicketId("");
      setPreviewMessages(messages);
    } else if (exportType === exportTypes.ALL) {
      (async () => {
        setPreviewMessages([]);
        setLoading(true);
        try {
          await loadAllMessagesFromTicket(ticketId, { allTickets: true });
        } catch (err) {
          console.error("Erro ao carregar todos os tickets do contato:", err);
          toastError(err, toastRef.current);
        } finally {
          setLoading(false);
        }
      })();
    } else {
      setPreviewMessages([]);
    }
  }, [exportType, messages, ticketId, loadAllMessagesFromTicket]);

  useEffect(() => {
    if (exportType === exportTypes.SPECIFIC) {
      if (ticketsLoadedForContactRef.current !== contact?.id) {
        ticketsLoadedForContactRef.current = null;
      }
      if (contact?.id) {
        loadAllContactTickets();
      }
    }
  }, [exportType, contact?.id, loadAllContactTickets]);

  useEffect(() => {
    if (selectedTicketId && exportType === exportTypes.SPECIFIC) {
      loadSpecificTicketMessages();
    }
  }, [selectedTicketId, exportType, loadSpecificTicketMessages]);

  const handleExportToPDF = async () => {
    try {
      setLoading(true);

      const currentId =
        exportType === exportTypes.CURRENT
          ? ticketId
          : exportType === exportTypes.SPECIFIC
          ? selectedTicketId
          : ticketId;

      let messagesToExport = previewMessages;
      if (!messagesToExport || messagesToExport.length === 0) {
        const allTickets = exportType === exportTypes.ALL;
        messagesToExport = await loadAllMessagesFromTicket(currentId, {
          allTickets,
        });

        if (!messagesToExport || messagesToExport.length === 0) {
          toastRef.current &&
            toastRef.current.error("Não há mensagens para exportar");
          setLoading(false);
          return;
        }
      }

      const ticketMessages =
        exportType === exportTypes.ALL
          ? messagesToExport
          : messagesToExport.filter(
              (msg) => msg.ticketId === parseInt(currentId)
            );

      if (ticketMessages.length === 0) {
        toastRef.current &&
          toastRef.current.error(
            exportType === exportTypes.ALL
              ? "Não há mensagens nos tickets deste contato"
              : "As mensagens não correspondem ao ticket selecionado"
          );
        setLoading(false);
        return;
      }

      const sortedMessages = [...ticketMessages].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );

      const doc = new jsPDF();

      const pageMargin = 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Relatório de Conversas", 105, pageMargin + 5, {
        align: "center",
      });

      doc.setFontSize(10);
      const currentTicket = { id: currentId };

      if (exportType === exportTypes.ALL) {
        doc.text(`Todos os tickets deste contato`, pageMargin, pageMargin + 15);
      } else {
        doc.text(`Ticket #${currentTicket.id}`, pageMargin, pageMargin + 15);
      }
      doc.text(`Contato: ${contact.name}`, pageMargin, pageMargin + 20);
      doc.text(
        `Data de exportação: ${moment().format("DD/MM/YYYY HH:mm")}`,
        pageMargin,
        pageMargin + 25
      );

      doc.setLineWidth(0.2);
      doc.line(pageMargin, pageMargin + 27, 200 - pageMargin, pageMargin + 27);

      let currentY = pageMargin + 32;
      const pageWidth = doc.internal.pageSize.width;
      const maxY = doc.internal.pageSize.height - pageMargin;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);

      sortedMessages.forEach((message) => {
        const date = moment(message.createdAt).format("DD/MM HH:mm");
        const isFromMe = message.fromMe;
        const userName = isFromMe ? "Atendente" : contact.name;
        const body = message.body ? message.body.trim() : "";

        const bubbleWidth = 145;
        const splitText = doc.splitTextToSize(body, bubbleWidth - 8);

        const lineHeight = 4.5;
        const textHeight = splitText.length * lineHeight;
        const bubbleHeight = textHeight + 10;

        if (currentY + bubbleHeight > maxY) {
          doc.addPage();
          currentY = pageMargin;
        }

        const bubbleX = isFromMe
          ? pageWidth - bubbleWidth - pageMargin
          : pageMargin;

        doc.setFillColor(isFromMe ? "#005c4b" : "#f8f9fa");
        doc.roundedRect(
          bubbleX,
          currentY,
          bubbleWidth,
          bubbleHeight,
          2,
          2,
          "F"
        );

        doc.setTextColor(isFromMe ? "#ffffff" : "#000000");

        doc.setFont("helvetica", "bold");
        doc.text(userName, bubbleX + 3, currentY + 5);

        doc.setFont("helvetica", "normal");
        doc.text(splitText, bubbleX + 3, currentY + 9);

        doc.setFontSize(7);
        doc.text(date, bubbleX + bubbleWidth - 20, currentY + bubbleHeight - 2);

        currentY += bubbleHeight + 5;
      });

      const fileName =
        exportType === exportTypes.ALL
          ? `contato-${contact?.name || "contato"}-${moment().format(
              "YYYYMMDD_HHmmss"
            )}.pdf`
          : `ticket-${currentTicket.id}-${moment().format(
              "YYYYMMDD_HHmmss"
            )}.pdf`;
      doc.save(fileName);

      toastRef.current &&
        toastRef.current.success(
          `PDF exportado com sucesso! (${sortedMessages.length} mensagens)`
        );
      setLoading(false);
      handleClose();
    } catch (error) {
      console.error("Erro ao gerar o PDF:", error);
      toastRef.current && toastRef.current.error("Erro ao exportar PDF");
      setLoading(false);
    }
  };

  const handleExportTypeChange = (event) => {
    const newType = event.target.value;
    setExportType(newType);
    if (newType === exportTypes.CURRENT) {
      setPreviewMessages(messages);
      setSelectedTicketId("");
    } else {
      ticketsLoadedForContactRef.current = null;
      setSelectedTicketId("");
      setPreviewMessages([]);
    }
  };

  const handleTicketChange = (event) => {
    const newTicketId = event.target.value;
    setSelectedTicketId(newTicketId);
    setPreviewMessages([]);
  };

  const renderMessagePreview = () => {
    if (loading) {
      return (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          padding={2}
        >
          <CircularProgress size={20} />
          <Typography
            variant="body2"
            color="textSecondary"
            style={{ marginLeft: 10 }}
          >
            Carregando mensagens...
          </Typography>
        </Box>
      );
    }

    if (previewMessages.length === 0) {
      if (exportType === exportTypes.SPECIFIC && !selectedTicketId) {
        return (
          <Box display="flex" justifyContent="center" padding={2}>
            <Typography variant="body2" color="textSecondary">
              Selecione um ticket para visualizar as mensagens
            </Typography>
          </Box>
        );
      }

      return (
        <Box display="flex" justifyContent="center" padding={2}>
          <Typography variant="body2" color="textSecondary">
            Nenhuma mensagem encontrada para este ticket
          </Typography>
        </Box>
      );
    }

    const sortedPreviewMessages = [...previewMessages]
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(0, 20);

    return sortedPreviewMessages.map((message) => (
      <div
        key={message.id}
        className={clsx(classes.messageWrapper, {
          [classes.messageWrapperRight]: message.fromMe,
        })}
      >
        <div className={classes.messageContainer}>
          <Box
            className={
              message.fromMe ? classes.outgoingMessage : classes.incomingMessage
            }
          >
            <Typography className={classes.userName}>
              {message.fromMe ? "Atendente" : contact?.name || "Cliente"}
            </Typography>
            <Typography className={classes.messageText}>
              {message.body}
            </Typography>
            <Box
              className={`${classes.messageInfo} ${
                !message.fromMe ? classes.messageInfoIncoming : ""
              }`}
            >
              <Typography variant="caption">
                {moment(message.createdAt).format("HH:mm")}
              </Typography>
            </Box>
          </Box>
        </div>
      </div>
    ));
  };

  const renderContent = () => {
    if (loading && (!messages || messages.length === 0)) {
      return (
        <div className={classes.loadingContainer}>
          <CircularProgress size={24} />
          <Typography>Carregando informações...</Typography>
        </div>
      );
    }

    return (
      <div className={classes.modalContent}>
        <FormControl component="fieldset">
          <Typography variant="subtitle2" gutterBottom>
            O que você deseja exportar?
          </Typography>
          <RadioGroup
            aria-label="export-type"
            name="export-type"
            value={exportType}
            onChange={handleExportTypeChange}
          >
            <FormControlLabel
              value={exportTypes.CURRENT}
              control={<Radio color="primary" size="small" />}
              label="Ticket atual"
            />
            <FormControlLabel
              value={exportTypes.SPECIFIC}
              control={<Radio color="primary" size="small" />}
              label="Ticket específico deste contato"
            />
            <FormControlLabel
              value={exportTypes.ALL}
              control={<Radio color="primary" size="small" />}
              label="Todos os tickets deste contato"
            />
          </RadioGroup>
        </FormControl>

        {exportType === exportTypes.SPECIFIC && (
          <div className={classes.selectContainer}>
            <FormControl variant="outlined" className={classes.formControl}>
              <InputLabel className={classes.inputLabel}>
                Selecione o ticket
              </InputLabel>
              <Select
                value={selectedTicketId}
                onChange={handleTicketChange}
                label="Selecione o ticket"
                className={classes.selectMenu}
                disabled={loadingTickets}
              >
                {loadingTickets ? (
                  <MenuItem value="" disabled>
                    <Box display="flex" alignItems="center" gap={1}>
                      <CircularProgress size={16} />
                      <span>Carregando tickets...</span>
                    </Box>
                  </MenuItem>
                ) : ticketOptions.length === 0 ? (
                  <MenuItem value="" disabled>
                    Nenhum ticket disponível para este contato
                  </MenuItem>
                ) : (
                  ticketOptions.map((ticketOption) => (
                    <MenuItem key={ticketOption.id} value={ticketOption.id}>
                      Ticket #{ticketOption.id} -{" "}
                      {moment(ticketOption.updatedAt).format("DD/MM HH:mm")}
                      {ticketOption.status &&
                        ` - ${ticketOption.status.toUpperCase()}`}
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
          </div>
        )}

        <Typography variant="subtitle2" gutterBottom>
          Pré-visualização (
          {previewMessages.length > 20
            ? "primeiras 20 mensagens"
            : "todas as mensagens"}
          )
        </Typography>
        <div className={classes.previewContainer}>{renderMessagePreview()}</div>
      </div>
    );
  };

  return (
    <StandardModal
      open={open}
      onClose={handleClose}
      onConfirm={handleExportToPDF}
      title={
        exportType === exportTypes.ALL
          ? "Exportar Todos os Tickets"
          : "Exportar Conversas para PDF"
      }
      maxWidth="sm"
      titleIcon={<PdfIcon />}
      confirmationText="Exportar PDF"
      cancelText="Cancelar"
      loading={loading}
      disableConfirmButton={
        loading ||
        (exportType === exportTypes.SPECIFIC && !selectedTicketId) ||
        previewMessages.length === 0
      }
      useButtonSpinner={true}
    >
      {renderContent()}
    </StandardModal>
  );
}
