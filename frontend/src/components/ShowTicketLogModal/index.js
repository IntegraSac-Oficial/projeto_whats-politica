import React, { useState, useEffect } from "react";
import { makeStyles } from "@material-ui/core/styles";
import {
  Stepper,
  Step,
  StepLabel,
  Typography,
  Box,
  CircularProgress,
} from "@material-ui/core";
import { format, parseISO } from "date-fns";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import moment from "moment";
import { Description as LogIcon } from "@material-ui/icons";

import "jspdf-autotable";

import StandardModal from "../ui/StandardModal";
import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";

const useStyles = makeStyles((theme) => ({
  stepper: {
    padding: theme.spacing(1),
    backgroundColor: "transparent",
    "& .MuiStepConnector-root": {
      marginLeft: 7,
    },
    "& .MuiStepConnector-line": {
      minHeight: 10,
    },
  },
  stepContent: {
    marginLeft: theme.spacing(1),
  },
  stepLabel: {
    fontSize: "0.85rem",
    "& .MuiStepLabel-label": {
      fontSize: "0.85rem",
    },
    "& .MuiStepLabel-iconContainer": {
      paddingRight: 8,
    },
  },
  queueName: {
    display: "inline-flex",
    alignItems: "center",
    fontWeight: 500,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    display: "inline-block",
    marginRight: 5,
  },
  loadingWrapper: {
    display: "flex",
    justifyContent: "center",
    padding: theme.spacing(2),
  },
  iconRoot: {
    fontSize: "1rem !important",
    width: "1em !important",
    height: "1em !important",
  },
}));

const ShowTicketLogModal = ({ isOpen, handleClose, ticketId }) => {
  const classes = useStyles();

  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [queues, setQueues] = useState({});
  const [ticketInfo, setTicketInfo] = useState(null);

  const typeDescriptions = {
    create: i18n.t("showTicketLogModal.options.create"),
    chatBot: i18n.t("showTicketLogModal.options.chatBot"),
    queue: i18n.t("showTicketLogModal.options.queue"),
    open: i18n.t("showTicketLogModal.options.open"),
    access: i18n.t("showTicketLogModal.options.access"),
    transfered: i18n.t("showTicketLogModal.options.transfered"),
    receivedTransfer: i18n.t("showTicketLogModal.options.receivedTransfer"),
    pending: i18n.t("showTicketLogModal.options.pending"),
    closed: i18n.t("showTicketLogModal.options.closed"),
    reopen: i18n.t("showTicketLogModal.options.reopen"),
    redirect: i18n.t("showTicketLogModal.options.redirect"),
  };

  useEffect(() => {
    if (!isOpen || !ticketId) return;

    setLoading(true);
    const fetchData = async () => {
      try {
        const [logsResponse, queuesResponse, ticketResponse] =
          await Promise.all([
            api.get(`/tickets-log/${ticketId}`),
            api.get("/queue"),
            api.get(`/tickets/${ticketId}`),
          ]);

        setLogs(logsResponse.data);
        setTicketInfo(ticketResponse.data);

        const queueMap = {};
        queuesResponse.data.forEach((queue) => {
          queueMap[queue.id] = queue;
        });
        setQueues(queueMap);

        setLoading(false);
      } catch (err) {
        setLoading(false);
        toastError(err);
      }
    };

    fetchData();
  }, [isOpen, ticketId]);

  const getQueueById = (queueId) => {
    return queues[queueId] || null;
  };

  const renderQueueName = (queueId) => {
    const queue = getQueueById(queueId);
    if (!queue) return "";

    return (
      <span className={classes.queueName}>
        <span
          className={classes.colorDot}
          style={{ backgroundColor: queue.color || "#ccc" }}
        />
        {queue.name}
      </span>
    );
  };

  const renderStepLabel = (log) => {
    let content;

    if (
      ["access", "transfered", "open", "pending", "closed", "reopen"].includes(
        log.type
      ) &&
      log?.user
    ) {
      content = (
        <>
          <strong>{log.user.name}</strong>{" "}
          <span>{typeDescriptions[log.type]}</span>
        </>
      );
    } else if (["queue", "redirect"].includes(log.type)) {
      const queueData =
        log?.queue || (log.queueId ? getQueueById(log.queueId) : null);
      content = (
        <>
          {queueData && renderQueueName(queueData.id)}{" "}
          <span>{typeDescriptions[log.type]}</span>
        </>
      );
    } else if (log.type === "receivedTransfer") {
      content = (
        <>
          {log?.queue && renderQueueName(log.queue.id)}
          {log?.user && (
            <>
              {" "}
              - <strong>{log.user.name}</strong>
            </>
          )}{" "}
          <span>{typeDescriptions[log.type]}</span>
        </>
      );
    } else {
      content = <span>{typeDescriptions[log.type] || log.type}</span>;
    }

    return (
      <Box className={classes.stepLabel}>
        {content}
        {" - "}
        <Typography variant="caption" component="span">
          {format(parseISO(log?.createdAt), "dd/MM/yyyy HH:mm")}
        </Typography>
      </Box>
    );
  };

  const handleExportToPDF = async () => {
    if (!ticketId || logs.length === 0) {
      toast.error("Não há registros para exportar");
      return;
    }

    try {
      setExportLoading(true);

      const doc = new jsPDF();

      const pageMargin = 10;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.text("Histórico de Atendimento", 105, pageMargin + 5, {
        align: "center",
      });

      doc.setFontSize(10);
      doc.text(`Ticket #${ticketId}`, pageMargin, pageMargin + 15);

      if (ticketInfo?.contact) {
        doc.text(
          `Contato: ${ticketInfo.contact.name}`,
          pageMargin,
          pageMargin + 20
        );
      }

      doc.text(
        `Data de exportação: ${moment().format("DD/MM/YYYY HH:mm")}`,
        pageMargin,
        pageMargin + 25
      );

      doc.setLineWidth(0.2);
      doc.line(pageMargin, pageMargin + 27, 200 - pageMargin, pageMargin + 27);

      const tableData = logs.map((log) => {
        let details = "";

        if (
          [
            "access",
            "transfered",
            "open",
            "pending",
            "closed",
            "reopen",
          ].includes(log.type) &&
          log?.user
        ) {
          details = log.user.name;
        } else if (["queue", "redirect"].includes(log.type) && log?.queue) {
          const queue = getQueueById(log.queue.id);
          details = queue ? queue.name : log.queue.name;
        } else if (log.type === "receivedTransfer" && log?.queue) {
          const queue = getQueueById(log.queue.id);
          const queueName = queue ? queue.name : log.queue.name;
          details = log?.user ? `${queueName} - ${log.user.name}` : queueName;
        }

        return [
          format(parseISO(log.createdAt), "dd/MM/yyyy HH:mm"),
          typeDescriptions[log.type] || log.type,
          details,
        ];
      });

      autoTable(doc, {
        startY: pageMargin + 30,
        head: [["Data/Hora", "Ação", "Detalhes"]],
        body: tableData,
        theme: "striped",
        headStyles: {
          fillColor: [66, 66, 66],
          textColor: 255,
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: {
          top: 40,
          right: pageMargin,
          bottom: pageMargin,
          left: pageMargin,
        },
        styles: {
          fontSize: 8,
          cellPadding: 3,
        },
      });

      const fileName = `ticket-log-${ticketId}-${moment().format(
        "YYYYMMDD_HHmmss"
      )}.pdf`;
      doc.save(fileName);

      toast.success("Histórico exportado com sucesso!");
    } catch (error) {
      console.error("Erro ao gerar o PDF:", error);
      toast.error("Erro ao exportar histórico para PDF");
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <StandardModal
      title={i18n.t("showTicketLogModal.title.header")}
      open={isOpen}
      onClose={handleClose}
      maxWidth="xs"
      titleIcon={<LogIcon />}
      onConfirm={logs.length > 0 ? handleExportToPDF : undefined}
      confirmationText={exportLoading ? "Exportando..." : "Exportar PDF"}
      loading={exportLoading}
      useButtonSpinner={true}
    >
      {loading ? (
        <Box className={classes.loadingWrapper}>
          <CircularProgress size={24} />
        </Box>
      ) : logs.length === 0 ? (
        <Box p={2}>
          <Typography variant="body2" align="center">
            Nenhum registro encontrado
          </Typography>
        </Box>
      ) : (
        <Stepper orientation="vertical" className={classes.stepper} nonLinear>
          {logs.map((log, index) => (
            <Step key={index} active={true} completed={true}>
              <StepLabel
                className={classes.stepLabel}
                StepIconProps={{
                  classes: { root: classes.iconRoot },
                }}
              >
                {renderStepLabel(log)}
              </StepLabel>
            </Step>
          ))}
        </Stepper>
      )}
    </StandardModal>
  );
};

export default ShowTicketLogModal;
