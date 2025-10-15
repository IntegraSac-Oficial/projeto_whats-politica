import React, { useState, useEffect, useContext, useRef } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  LinearProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box,
  Paper,
  makeStyles,
  IconButton,
} from "@material-ui/core";
import {
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Close as CloseIcon,
} from "@material-ui/icons";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  root: {
    width: "100%",
    padding: theme.spacing(2),
  },
  progressContainer: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  progressInfo: {
    display: "flex",
    justifyContent: "space-between",
    marginTop: theme.spacing(1),
  },
  validIcon: {
    color: theme.palette.success.main,
  },
  invalidIcon: {
    color: theme.palette.error.main,
  },
  resultContainer: {
    padding: theme.spacing(2),
    marginTop: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: theme.spacing(1),
  },
  contactList: {
    maxHeight: 200,
    overflow: "auto",
    marginTop: theme.spacing(1),
    ...theme.scrollbarStyles,
  },
  contactItem: {
    padding: theme.spacing(0.5),
    margin: theme.spacing(0.25, 0),
    borderRadius: theme.spacing(0.5),
    "&:nth-child(odd)": {
      backgroundColor: theme.palette.background.default,
    },
  },
  summaryContainer: {
    display: "flex",
    justifyContent: "space-around",
    marginTop: theme.spacing(2),
  },
  summaryItem: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  summaryValue: {
    fontSize: "1.5rem",
    fontWeight: "bold",
  },
  errorMessage: {
    color: theme.palette.error.main,
    marginTop: theme.spacing(1),
  },
  infoBox: {
    padding: theme.spacing(1),
    backgroundColor: theme.palette.info.light,
    borderRadius: theme.spacing(1),
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  compactListItemText: {
    margin: 0,
  },
  compactListItemIcon: {
    minWidth: theme.spacing(4),
  },
}));

const ImportProgressModal = ({ open, onClose, contactListId }) => {
  const classes = useStyles();
  const { user, socket } = useContext(AuthContext);
  const eventsReceivedRef = useRef(false);
  const lastEventTimeRef = useRef(null);
  const statusUpdateTimeoutRef = useRef(null);
  const listenersSetupRef = useRef(false);

  const [importStatus, setImportStatus] = useState({
    status: "idle",
    message: "Iniciando importação...",
    progress: 0,
    processed: 0,
    total: 0,
    validCount: 0,
    invalidCount: 0,
    contacts: [],
    error: null,
    showIndeterminateProgress: true,
  });

  useEffect(() => {
    if (!open || !contactListId || !socket || listenersSetupRef.current) return;

    listenersSetupRef.current = true;
    eventsReceivedRef.current = false;

    setImportStatus({
      status: "loading",
      message: "Iniciando importação...",
      progress: 0,
      processed: 0,
      total: 0,
      validCount: 0,
      invalidCount: 0,
      contacts: [],
      error: null,
      showIndeterminateProgress: true,
    });

    const handleImportUpdate = (data) => {
      if (!data.contactListId) return;

      const eventListId = parseInt(data.contactListId);
      const currentListId = parseInt(contactListId);

      if (eventListId !== currentListId) return;

      eventsReceivedRef.current = true;
      lastEventTimeRef.current = new Date().getTime();

      switch (data.action) {
        case "init":
          setImportStatus((prev) => ({
            ...prev,
            status: "loading",
            message: "Iniciando importação...",
            showIndeterminateProgress: true,
            progress: 0,
          }));
          break;

        case "read":
          setImportStatus((prev) => ({
            ...prev,
            message: data.message || "Lendo arquivo...",
            total: data.total || prev.total,
            showIndeterminateProgress: true,
            progress: 5,
          }));
          break;

        case "saving":
          setImportStatus((prev) => ({
            ...prev,
            message: data.message || "Salvando contatos...",
            showIndeterminateProgress: true,
            progress: 10,
          }));
          break;

        case "saving-progress":
          setImportStatus((prev) => {
            const computedProgress =
              typeof data.progress === "number"
                ? data.progress
                : data.processed && data.total
                ? Math.round((data.processed / data.total) * 20) + 10
                : prev.progress;
            return {
              ...prev,
              message: data.message || "Salvando contatos...",
              processed: data.processed || prev.processed,
              total: data.total || prev.total,
              progress: Math.min(30, computedProgress),
              showIndeterminateProgress: false,
            };
          });
          break;

        case "validation":
          setImportStatus((prev) => ({
            ...prev,
            message: data.message || "Validando contatos no WhatsApp...",
            total: data.total || prev.total,
            progress: 30,
            showIndeterminateProgress: false,
          }));
          break;

        case "contact-validated":
          setImportStatus((prev) => {
            const newContacts = [...prev.contacts];
            const contactIndex = newContacts.findIndex(
              (c) => c.contactId === data.contactId
            );

            const contact = {
              contactId: data.contactId,
              name: data.name,
              number: data.number,
              isValid: data.isValid,
              error: data.error,
            };

            if (contactIndex >= 0) {
              newContacts[contactIndex] = contact;
            } else {
              newContacts.unshift(contact);
            }

            const trimmedContacts = newContacts.slice(0, 5);

            return {
              ...prev,
              contacts: trimmedContacts,
              validCount: data.isValid ? prev.validCount + 1 : prev.validCount,
              invalidCount: !data.isValid
                ? prev.invalidCount + 1
                : prev.invalidCount,
            };
          });
          break;

        case "validation-progress":
          setImportStatus((prev) => {
            const computedValidationProgress =
              typeof data.progress === "number"
                ? data.progress
                : data.processed && data.total
                ? Math.round((data.processed / data.total) * 70) + 30
                : prev.progress;
            return {
              ...prev,
              message: data.message || "Validando contatos...",
              processed: data.processed || prev.processed,
              total: data.total || prev.total,
              validCount: data.validCount || prev.validCount,
              invalidCount: data.invalidCount || prev.invalidCount,
              progress: Math.min(100, computedValidationProgress),
              showIndeterminateProgress: false,
            };
          });
          break;

        case "complete":
          setImportStatus((prev) => ({
            ...prev,
            status: "complete",
            message: data.message || "Importação concluída",
            processed: data.processedCount || prev.processed,
            validCount: data.validCount || prev.validCount,
            invalidCount: data.invalidCount || prev.invalidCount,
            progress: 100,
            showIndeterminateProgress: false,
          }));
          break;

        case "error":
          setImportStatus((prev) => ({
            ...prev,
            status: "error",
            message: "Erro na importação",
            error: data.error || "Erro desconhecido",
            showIndeterminateProgress: false,
          }));
          break;

        default:
          break;
      }
    };

    const setupStatusCheck = () => {
      if (statusUpdateTimeoutRef.current) {
        clearTimeout(statusUpdateTimeoutRef.current);
      }

      statusUpdateTimeoutRef.current = setInterval(() => {
        const now = new Date().getTime();
        const lastEventTime = lastEventTimeRef.current;

        if (
          lastEventTime &&
          now - lastEventTime > 30000 &&
          eventsReceivedRef.current
        ) {
          setImportStatus((prev) => ({
            ...prev,
            status: "error",
            message: "A importação parece ter parado de responder",
            error:
              "Timeout - Nenhuma atualização recebida nos últimos 30 segundos",
            showIndeterminateProgress: false,
          }));

          clearInterval(statusUpdateTimeoutRef.current);
        }
      }, 5000);
    };

    setupStatusCheck();

    socket.on("contactList-import", handleImportUpdate);
    socket.on(
      `company-${user.companyId}-contactList-import`,
      handleImportUpdate
    );
    socket.on(`${user.companyId}:contactList-import`, handleImportUpdate);

    return () => {
      if (statusUpdateTimeoutRef.current) {
        clearTimeout(statusUpdateTimeoutRef.current);
      }
      socket.off("contactList-import", handleImportUpdate);
      socket.off(
        `company-${user.companyId}-contactList-import`,
        handleImportUpdate
      );
      socket.off(`${user.companyId}:contactList-import`, handleImportUpdate);
      listenersSetupRef.current = false;
    };
  }, [open, contactListId, socket, user.companyId]);

  const handleClose = () => {
    if (importStatus.status === "loading") {
      const shouldClose = window.confirm(
        "A importação está em andamento. Deseja realmente fechar?"
      );
      if (!shouldClose) return;
    }

    if (statusUpdateTimeoutRef.current) {
      clearTimeout(statusUpdateTimeoutRef.current);
    }

    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={(event, reason) => {
        if (
          importStatus.status === "loading" &&
          (reason === "backdropClick" || reason === "escapeKeyDown")
        ) {
          return;
        }
        handleClose();
      }}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        Importação de Contatos
        {importStatus.status !== "loading" && (
          <IconButton
            aria-label="close"
            onClick={handleClose}
            style={{
              position: "absolute",
              right: 8,
              top: 8,
            }}
          >
            <CloseIcon />
          </IconButton>
        )}
      </DialogTitle>

      <DialogContent>
        <div className={classes.root}>
          <Typography variant="body1">{importStatus.message}</Typography>

          <div className={classes.progressContainer}>
            <LinearProgress
              variant={
                importStatus.showIndeterminateProgress
                  ? "indeterminate"
                  : "determinate"
              }
              value={importStatus.progress}
            />
            {!importStatus.showIndeterminateProgress && (
              <div className={classes.progressInfo}>
                <Typography variant="body2">
                  {importStatus.processed} de {importStatus.total}
                </Typography>
                <Typography variant="body2">
                  {importStatus.progress}%
                </Typography>
              </div>
            )}
          </div>

          {importStatus.contacts.length > 0 && (
            <Paper className={classes.resultContainer}>
              <Typography variant="subtitle2" gutterBottom>
                Últimos contatos processados:
              </Typography>
              <List dense className={classes.contactList}>
                {importStatus.contacts.map((contact, index) => (
                  <ListItem key={index} className={classes.contactItem}>
                    <ListItemIcon className={classes.compactListItemIcon}>
                      {contact.isValid ? (
                        <CheckCircleIcon
                          className={classes.validIcon}
                          fontSize="small"
                        />
                      ) : (
                        <ErrorIcon
                          className={classes.invalidIcon}
                          fontSize="small"
                        />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={`${contact.name || contact.number}`}
                      secondary={contact.error}
                      className={classes.compactListItemText}
                    />
                  </ListItem>
                ))}
              </List>

              <div className={classes.summaryContainer}>
                <div className={classes.summaryItem}>
                  <Typography variant="caption">Válidos</Typography>
                  <Typography
                    className={classes.summaryValue}
                    style={{ color: "#4caf50" }}
                  >
                    {importStatus.validCount}
                  </Typography>
                </div>
                <div className={classes.summaryItem}>
                  <Typography variant="caption">Inválidos</Typography>
                  <Typography
                    className={classes.summaryValue}
                    style={{ color: "#f44336" }}
                  >
                    {importStatus.invalidCount}
                  </Typography>
                </div>
              </div>
            </Paper>
          )}

          {importStatus.error && (
            <Typography className={classes.errorMessage}>
              Erro: {importStatus.error}
            </Typography>
          )}

          {importStatus.status === "loading" && (
            <Box className={classes.infoBox}>
              <Typography variant="body2">
                Não feche esta janela até a importação ser concluída.
              </Typography>
            </Box>
          )}
        </div>
      </DialogContent>

      <DialogActions>
        <Button
          onClick={handleClose}
          color="primary"
          disabled={importStatus.status === "loading"}
        >
          {importStatus.status === "complete" ? "Fechar" : "Cancelar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ImportProgressModal;
