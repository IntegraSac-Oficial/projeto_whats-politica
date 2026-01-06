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
  Checkbox,
  Chip,
  IconButton,
  TextField,
  InputAdornment,
} from "@material-ui/core";
import { makeStyles, useTheme } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import LabelIcon from "@material-ui/icons/Label";
import SearchIcon from "@material-ui/icons/Search";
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
  selectedCount: {
    textAlign: "center",
    padding: theme.spacing(1),
    backgroundColor: theme.palette.primary.light,
    borderRadius: 8,
    marginBottom: theme.spacing(2),
  },
  tagChip: {
    marginRight: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  emptyState: {
    textAlign: "center",
    padding: theme.spacing(4),
    color: theme.palette.text.secondary,
  },
  searchField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 8,
    },
  },
}));

const AssignTagsModal = ({ open, onClose, contactIds, onComplete }) => {
  const classes = useStyles();
  const theme = useTheme();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState([]);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open) {
      fetchTags();
      setSelectedTagIds([]);
      setSearch("");
    }
  }, [open]);

  const fetchTags = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/tags/list", { params: { kanban: 0 } });
      setTags(data);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTag = (tagId) => {
    setSelectedTagIds((prev) => {
      if (prev.includes(tagId)) {
        return prev.filter((id) => id !== tagId);
      }
      return [...prev, tagId];
    });
  };

  const handleAssign = async () => {
    if (selectedTagIds.length === 0) {
      toast.error("Selecione pelo menos uma tag");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.post("/contacts/assign-tags-bulk", {
        contactIds,
        tagIds: selectedTagIds,
        skipExisting: true,
      });

      toast.success(
        `Tags atribuídas: ${data.assigned}, Ignoradas: ${data.skipped}, Erros: ${data.errors}`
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
    setSelectedTagIds([]);
    setSearch("");
    onClose();
  };

  const filteredTags = tags.filter((tag) =>
    tag.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Box display="flex" alignItems="center" gap={1}>
          <LabelIcon />
          <Typography variant="h6">Atribuir Tags</Typography>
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

        <TextField
          fullWidth
          size="small"
          variant="outlined"
          placeholder="Buscar tags..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={classes.searchField}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon color="action" />
              </InputAdornment>
            ),
          }}
          style={{ marginBottom: 16 }}
        />

        {loading ? (
          <Box textAlign="center" py={4}>
            <CircularProgress />
          </Box>
        ) : filteredTags.length === 0 ? (
          <Box className={classes.emptyState}>
            <Typography variant="body2">
              {search ? "Nenhuma tag encontrada" : "Nenhuma tag disponível"}
            </Typography>
          </Box>
        ) : (
          <Box className={classes.listContainer}>
            <List dense>
              {filteredTags.map((tag) => (
                <ListItem
                  key={tag.id}
                  button
                  onClick={() => handleToggleTag(tag.id)}
                  selected={selectedTagIds.includes(tag.id)}
                >
                  <ListItemIcon>
                    <Checkbox
                      edge="start"
                      checked={selectedTagIds.includes(tag.id)}
                      tabIndex={-1}
                      color="primary"
                    />
                  </ListItemIcon>
                  <ListItemText
                    primary={tag.name}
                    secondary={
                      tag.contacts && tag.contacts.length > 0
                        ? `${tag.contacts.length} contato(s)`
                        : "Sem contatos"
                    }
                  />
                  {tag.color && (
                    <Chip
                      size="small"
                      label=""
                      style={{
                        backgroundColor: tag.color,
                        width: 20,
                        height: 20,
                        marginLeft: 8,
                      }}
                    />
                  )}
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {selectedTagIds.length > 0 && (
          <Box mt={2}>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Tags selecionadas ({selectedTagIds.length}):
            </Typography>
            <Box display="flex" flexWrap="wrap" gap={0.5}>
              {selectedTagIds.map((tagId) => {
                const tag = tags.find((t) => t.id === tagId);
                return tag ? (
                  <Chip
                    key={tagId}
                    label={tag.name}
                    size="small"
                    onDelete={() => handleToggleTag(tagId)}
                    style={{
                      backgroundColor: tag.color || theme.palette.primary.light,
                      color: "white",
                    }}
                  />
                ) : null;
              })}
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={saving}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleAssign}
          disabled={saving || selectedTagIds.length === 0}
        >
          {saving ? <CircularProgress size={20} /> : "Atribuir Tags"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default AssignTagsModal;

