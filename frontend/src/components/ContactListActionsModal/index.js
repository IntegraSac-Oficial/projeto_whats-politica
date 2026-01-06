import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  TextField,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Checkbox,
  IconButton,
  Divider,
  Paper,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import FileCopyIcon from "@material-ui/icons/FileCopy";
import MergeTypeIcon from "@material-ui/icons/MergeType";
import DeleteSweepIcon from "@material-ui/icons/DeleteSweep";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(1, 2),
  },
  content: {
    padding: theme.spacing(2),
    minWidth: 400,
  },
  actionBox: {
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    borderRadius: 8,
    border: `1px solid ${theme.palette.divider}`,
  },
  actionTitle: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  listContainer: {
    maxHeight: 200,
    overflow: "auto",
    marginTop: theme.spacing(1),
  },
  resultBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.success.light,
    borderRadius: 8,
    marginTop: theme.spacing(2),
  },
}));

const ContactListActionsModal = ({ open, onClose, contactList, onActionComplete }) => {
  const classes = useStyles();
  const toast = useToast();

  const [action, setAction] = useState(null); // "duplicate" | "merge" | "removeDuplicates"
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [allLists, setAllLists] = useState([]);
  const [selectedLists, setSelectedLists] = useState([]);
  const [removeSources, setRemoveSources] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (open && contactList) {
      setNewName(`${contactList.name} (cópia)`);
      setAction(null);
      setResult(null);
      fetchLists();
    }
  }, [open, contactList]);

  const fetchLists = async () => {
    try {
      const { data } = await api.get("/contact-lists/list");
      setAllLists(data.filter((l) => l.id !== contactList?.id));
    } catch (err) {
      toastError(err);
    }
  };

  const handleDuplicate = async () => {
    if (!newName.trim()) {
      toast.error("Digite um nome para a nova lista");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/contact-lists/${contactList.id}/duplicate`, {
        newName,
      });
      toast.success(`Lista "${data.name}" criada com sucesso!`);
      setResult({ type: "duplicate", data });
      if (onActionComplete) onActionComplete();
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMerge = async () => {
    if (selectedLists.length === 0) {
      toast.error("Selecione pelo menos uma lista para mesclar");
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post(`/contact-lists/${contactList.id}/merge`, {
        sourceListIds: selectedLists,
        removeSources,
        skipDuplicates: true,
      });
      toast.success(
        `Mesclados: ${data.merged}, Ignorados: ${data.skipped}, Listas removidas: ${data.sourcesRemoved}`
      );
      setResult({ type: "merge", data });
      if (onActionComplete) onActionComplete();
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveDuplicates = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/contact-lists/${contactList.id}/remove-duplicates`);
      toast.success(`Removidos: ${data.removed}, Restantes: ${data.remaining}`);
      setResult({ type: "removeDuplicates", data });
      if (onActionComplete) onActionComplete();
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setAction(null);
    setResult(null);
    setSelectedLists([]);
    onClose();
  };

  const toggleListSelection = (listId) => {
    setSelectedLists((prev) => {
      if (prev.includes(listId)) {
        return prev.filter((id) => id !== listId);
      }
      return [...prev, listId];
    });
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Typography variant="h6">Ações da Lista: {contactList?.name}</Typography>
        <IconButton size="small" onClick={handleClose} style={{ color: "inherit" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.content}>
        {!action && !result && (
          <>
            {/* Duplicar */}
            <Paper className={classes.actionBox} variant="outlined">
              <Box className={classes.actionTitle}>
                <FileCopyIcon color="primary" />
                <Typography variant="subtitle1">Duplicar Lista</Typography>
              </Box>
              <Typography variant="body2" color="textSecondary">
                Cria uma cópia exata da lista com todos os contatos.
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setAction("duplicate")}
                style={{ marginTop: 8 }}
              >
                Duplicar
              </Button>
            </Paper>

            {/* Mesclar */}
            <Paper className={classes.actionBox} variant="outlined">
              <Box className={classes.actionTitle}>
                <MergeTypeIcon color="primary" />
                <Typography variant="subtitle1">Mesclar com Outras Listas</Typography>
              </Box>
              <Typography variant="body2" color="textSecondary">
                Adiciona contatos de outras listas a esta lista.
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setAction("merge")}
                style={{ marginTop: 8 }}
                disabled={allLists.length === 0}
              >
                Mesclar
              </Button>
            </Paper>

            {/* Remover Duplicados */}
            <Paper className={classes.actionBox} variant="outlined">
              <Box className={classes.actionTitle}>
                <DeleteSweepIcon color="primary" />
                <Typography variant="subtitle1">Remover Duplicados</Typography>
              </Box>
              <Typography variant="body2" color="textSecondary">
                Remove contatos com números duplicados (mantém o primeiro).
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => setAction("removeDuplicates")}
                style={{ marginTop: 8 }}
              >
                Remover
              </Button>
            </Paper>
          </>
        )}

        {/* Formulário de Duplicar */}
        {action === "duplicate" && !result && (
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Nome da nova lista:
            </Typography>
            <TextField
              fullWidth
              variant="outlined"
              size="small"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Digite o nome da nova lista"
            />
          </Box>
        )}

        {/* Formulário de Mesclar */}
        {action === "merge" && !result && (
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Selecione as listas para mesclar:
            </Typography>
            <Paper variant="outlined" className={classes.listContainer}>
              <List dense>
                {allLists.map((list) => (
                  <ListItem
                    key={list.id}
                    button
                    onClick={() => toggleListSelection(list.id)}
                  >
                    <Checkbox
                      edge="start"
                      checked={selectedLists.includes(list.id)}
                      tabIndex={-1}
                    />
                    <ListItemText
                      primary={list.name}
                      secondary={`${list.contactsCount || 0} contatos`}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
            <Box mt={2}>
              <label>
                <Checkbox
                  checked={removeSources}
                  onChange={(e) => setRemoveSources(e.target.checked)}
                />
                Excluir listas de origem após mesclar
              </label>
            </Box>
          </Box>
        )}

        {/* Confirmação de Remover Duplicados */}
        {action === "removeDuplicates" && !result && (
          <Box textAlign="center" py={2}>
            <Typography variant="body1">
              Deseja remover os contatos duplicados da lista "{contactList?.name}"?
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Esta ação não pode ser desfeita.
            </Typography>
          </Box>
        )}

        {/* Resultado */}
        {result && (
          <Paper className={classes.resultBox}>
            <Typography variant="subtitle1" gutterBottom>
              ✓ Ação concluída com sucesso!
            </Typography>
            {result.type === "duplicate" && (
              <Typography variant="body2">
                Nova lista "{result.data.name}" criada.
              </Typography>
            )}
            {result.type === "merge" && (
              <Typography variant="body2">
                Mesclados: {result.data.merged}, Ignorados: {result.data.skipped}
              </Typography>
            )}
            {result.type === "removeDuplicates" && (
              <Typography variant="body2">
                Removidos: {result.data.removed}, Restantes: {result.data.remaining}
              </Typography>
            )}
          </Paper>
        )}
      </DialogContent>

      <DialogActions>
        {!result && action && (
          <Button onClick={() => setAction(null)} disabled={loading}>
            Voltar
          </Button>
        )}
        {result ? (
          <Button variant="contained" color="primary" onClick={handleClose}>
            Fechar
          </Button>
        ) : action === "duplicate" ? (
          <Button
            variant="contained"
            color="primary"
            onClick={handleDuplicate}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : "Duplicar"}
          </Button>
        ) : action === "merge" ? (
          <Button
            variant="contained"
            color="primary"
            onClick={handleMerge}
            disabled={loading || selectedLists.length === 0}
          >
            {loading ? <CircularProgress size={20} /> : "Mesclar"}
          </Button>
        ) : action === "removeDuplicates" ? (
          <Button
            variant="contained"
            color="primary"
            onClick={handleRemoveDuplicates}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : "Confirmar"}
          </Button>
        ) : (
          <Button onClick={handleClose}>Fechar</Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ContactListActionsModal;

