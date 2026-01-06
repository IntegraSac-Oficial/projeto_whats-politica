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
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Radio,
  TextField,
  Divider,
  IconButton,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import AddIcon from "@material-ui/icons/Add";
import ListAltIcon from "@material-ui/icons/ListAlt";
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
  listContainer: {
    maxHeight: 300,
    overflow: "auto",
    marginBottom: theme.spacing(2),
  },
  newListBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: 8,
  },
  selectedCount: {
    textAlign: "center",
    padding: theme.spacing(1),
    backgroundColor: theme.palette.primary.light,
    borderRadius: 8,
    marginBottom: theme.spacing(2),
  },
}));

const AddToContactListModal = ({ open, onClose, contactIds, onComplete }) => {
  const classes = useStyles();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lists, setLists] = useState([]);
  const [selectedListId, setSelectedListId] = useState(null);
  const [showNewList, setShowNewList] = useState(false);
  const [newListName, setNewListName] = useState("");

  useEffect(() => {
    if (open) {
      fetchLists();
      setSelectedListId(null);
      setShowNewList(false);
      setNewListName("");
    }
  }, [open]);

  const fetchLists = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/contact-lists/list");
      setLists(data);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAndAdd = async () => {
    if (!newListName.trim()) {
      toast.error("Digite um nome para a lista");
      return;
    }

    setSaving(true);
    try {
      // Criar nova lista
      const { data: newList } = await api.post("/contact-lists", {
        name: newListName,
      });

      // Adicionar contatos
      await api.post(`/contact-lists/${newList.id}/import-contacts`, {
        contactIds,
        skipDuplicates: true,
      });

      toast.success(`Lista "${newListName}" criada com ${contactIds.length} contato(s)`);
      if (onComplete) onComplete();
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddToExisting = async () => {
    if (!selectedListId) {
      toast.error("Selecione uma lista");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post(`/contact-lists/${selectedListId}/import-contacts`, {
        contactIds,
        skipDuplicates: true,
      });

      toast.success(
        `Adicionados: ${data.imported}, Ignorados: ${data.skipped}`
      );
      if (onComplete) onComplete();
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setSelectedListId(null);
    setShowNewList(false);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Box display="flex" alignItems="center" gap={1}>
          <ListAltIcon />
          <Typography variant="h6">Adicionar à Lista de Campanha</Typography>
        </Box>
        <IconButton size="small" onClick={handleClose} style={{ color: "inherit" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.content}>
        <Box className={classes.selectedCount}>
          <Typography variant="body2">
            <strong>{contactIds?.length || 0}</strong> contato(s) selecionado(s)
          </Typography>
        </Box>

        {loading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress />
          </Box>
        ) : showNewList ? (
          <Box className={classes.newListBox}>
            <Typography variant="subtitle2" gutterBottom>
              Nome da nova lista:
            </Typography>
            <TextField
              fullWidth
              variant="outlined"
              size="small"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="Digite o nome da lista"
              autoFocus
            />
          </Box>
        ) : (
          <>
            <Typography variant="subtitle2" gutterBottom>
              Selecione uma lista existente:
            </Typography>
            <Box className={classes.listContainer}>
              <List dense>
                {lists.map((list) => (
                  <ListItem
                    key={list.id}
                    button
                    onClick={() => setSelectedListId(list.id)}
                    selected={selectedListId === list.id}
                  >
                    <ListItemIcon>
                      <Radio
                        checked={selectedListId === list.id}
                        color="primary"
                      />
                    </ListItemIcon>
                    <ListItemText
                      primary={list.name}
                      secondary={`${list.contactsCount || 0} contatos`}
                    />
                  </ListItem>
                ))}
                {lists.length === 0 && (
                  <ListItem>
                    <ListItemText
                      primary="Nenhuma lista encontrada"
                      secondary="Crie uma nova lista"
                    />
                  </ListItem>
                )}
              </List>
            </Box>

            <Divider />

            <Box textAlign="center" mt={2}>
              <Button
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={() => setShowNewList(true)}
              >
                Criar Nova Lista
              </Button>
            </Box>
          </>
        )}
      </DialogContent>

      <DialogActions>
        {showNewList && (
          <Button onClick={() => setShowNewList(false)} disabled={saving}>
            Voltar
          </Button>
        )}
        <Button onClick={handleClose} disabled={saving}>
          Cancelar
        </Button>
        {showNewList ? (
          <Button
            variant="contained"
            color="primary"
            onClick={handleCreateAndAdd}
            disabled={saving || !newListName.trim()}
          >
            {saving ? <CircularProgress size={20} /> : "Criar e Adicionar"}
          </Button>
        ) : (
          <Button
            variant="contained"
            color="primary"
            onClick={handleAddToExisting}
            disabled={saving || !selectedListId}
          >
            {saving ? <CircularProgress size={20} /> : "Adicionar"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default AddToContactListModal;

