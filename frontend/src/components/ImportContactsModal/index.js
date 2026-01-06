import React, { useState, useEffect, useCallback } from "react";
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
  InputAdornment,
  Checkbox,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Grid,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import CloseIcon from "@material-ui/icons/Close";
import SearchIcon from "@material-ui/icons/Search";
import PersonAddIcon from "@material-ui/icons/PersonAdd";
import FilterListIcon from "@material-ui/icons/FilterList";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { useToast } from "../../hooks/useToast";
import { TagsFilter } from "../TagsFilter";

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    padding: theme.spacing(1, 2),
  },
  titleText: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
  },
  content: {
    padding: theme.spacing(2),
    minWidth: 700,
    maxHeight: 600,
  },
  filtersBox: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.background.default,
    borderRadius: 8,
  },
  tableContainer: {
    maxHeight: 350,
    marginTop: theme.spacing(2),
  },
  selectedInfo: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: theme.spacing(1, 2),
    backgroundColor: theme.palette.primary.light,
    borderRadius: 8,
    marginBottom: theme.spacing(2),
  },
  tagChip: {
    marginRight: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    height: 20,
    fontSize: "0.7rem",
  },
  loading: {
    display: "flex",
    justifyContent: "center",
    padding: theme.spacing(4),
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

const ImportContactsModal = ({ open, onClose, contactListId, onImportComplete }) => {
  const classes = useStyles();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [channel, setChannel] = useState("");
  const [hasMore, setHasMore] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const fetchContacts = useCallback(async (page = 1, reset = false) => {
    setLoading(true);
    try {
      const params = {
        pageNumber: page,
        search,
        excludeListId: contactListId,
      };

      if (selectedTags.length > 0) {
        params.tagIds = selectedTags.map((t) => t.id).join(",");
      }

      if (channel) {
        params.channel = channel;
      }

      const { data } = await api.get("/contact-lists/contacts-for-import", { params });

      if (reset) {
        setContacts(data.contacts);
      } else {
        setContacts((prev) => [...prev, ...data.contacts]);
      }
      setHasMore(data.hasMore);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [search, selectedTags, channel, contactListId]);

  useEffect(() => {
    if (open) {
      setPageNumber(1);
      setSelectedIds([]);
      fetchContacts(1, true);
    }
  }, [open, fetchContacts]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (open) {
        setPageNumber(1);
        fetchContacts(1, true);
      }
    }, 500);
    return () => clearTimeout(debounce);
  }, [search, selectedTags, channel]);

  const handleLoadMore = () => {
    const nextPage = pageNumber + 1;
    setPageNumber(nextPage);
    fetchContacts(nextPage, false);
  };

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedIds(contacts.map((c) => c.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectOne = (contactId) => {
    setSelectedIds((prev) => {
      if (prev.includes(contactId)) {
        return prev.filter((id) => id !== contactId);
      }
      return [...prev, contactId];
    });
  };

  const handleImport = async () => {
    if (selectedIds.length === 0) {
      toast.error("Selecione pelo menos um contato");
      return;
    }

    setImporting(true);
    try {
      const { data } = await api.post(`/contact-lists/${contactListId}/import-contacts`, {
        contactIds: selectedIds,
        skipDuplicates: true,
      });

      toast.success(
        `Importados: ${data.imported}, Ignorados: ${data.skipped}, Erros: ${data.errors}`
      );

      if (onImportComplete) {
        onImportComplete();
      }
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setSearch("");
    setSelectedTags([]);
    setChannel("");
    setSelectedIds([]);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle disableTypography className={classes.dialogTitle}>
        <Box className={classes.titleText}>
          <PersonAddIcon />
          <Typography variant="h6">Importar Contatos do Sistema</Typography>
        </Box>
        <IconButton size="small" onClick={handleClose} style={{ color: "inherit" }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.content}>
        {selectedIds.length > 0 && (
          <Box className={classes.selectedInfo}>
            <Typography variant="body2">
              <strong>{selectedIds.length}</strong> contato(s) selecionado(s)
            </Typography>
            <Button size="small" onClick={() => setSelectedIds([])}>
              Limpar seleção
            </Button>
          </Box>
        )}

        <Box className={classes.filtersBox}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={5}>
              <TextField
                fullWidth
                size="small"
                variant="outlined"
                placeholder="Buscar por nome, número ou email..."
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
              />
            </Grid>
            <Grid item xs={12} md={5}>
              <TagsFilter
                onFiltered={(tags) => setSelectedTags(tags)}
                selecteds={selectedTags}
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<FilterListIcon />}
                onClick={() => setShowFilters(!showFilters)}
              >
                Filtros
              </Button>
            </Grid>
          </Grid>

          {showFilters && (
            <Grid container spacing={2} style={{ marginTop: 8 }}>
              <Grid item xs={12} md={4}>
                <FormControl variant="outlined" size="small" fullWidth>
                  <InputLabel>Canal</InputLabel>
                  <Select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    label="Canal"
                  >
                    <MenuItem value="">Todos</MenuItem>
                    <MenuItem value="whatsapp">WhatsApp</MenuItem>
                    <MenuItem value="instagram">Instagram</MenuItem>
                    <MenuItem value="facebook">Facebook</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}
        </Box>

        <TableContainer component={Paper} className={classes.tableContainer}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    indeterminate={
                      selectedIds.length > 0 && selectedIds.length < contacts.length
                    }
                    checked={contacts.length > 0 && selectedIds.length === contacts.length}
                    onChange={handleSelectAll}
                  />
                </TableCell>
                <TableCell>Nome</TableCell>
                <TableCell>Número</TableCell>
                <TableCell>Tags</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {contacts.map((contact) => (
                <TableRow
                  key={contact.id}
                  hover
                  onClick={() => handleSelectOne(contact.id)}
                  style={{ cursor: "pointer" }}
                >
                  <TableCell padding="checkbox">
                    <Checkbox checked={selectedIds.includes(contact.id)} />
                  </TableCell>
                  <TableCell>{contact.name}</TableCell>
                  <TableCell>{contact.number}</TableCell>
                  <TableCell>
                    {contact.tags &&
                      contact.tags.slice(0, 3).map((tag) => (
                        <Chip
                          key={tag.id}
                          label={tag.name}
                          size="small"
                          className={classes.tagChip}
                          style={{ backgroundColor: tag.color }}
                        />
                      ))}
                    {contact.tags && contact.tags.length > 3 && (
                      <Chip
                        label={`+${contact.tags.length - 3}`}
                        size="small"
                        className={classes.tagChip}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {loading && (
          <Box className={classes.loading}>
            <CircularProgress size={24} />
          </Box>
        )}

        {!loading && contacts.length === 0 && (
          <Box className={classes.emptyState}>
            <Typography>Nenhum contato encontrado</Typography>
          </Box>
        )}

        {hasMore && !loading && (
          <Box textAlign="center" mt={2}>
            <Button variant="outlined" onClick={handleLoadMore}>
              Carregar mais
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>Cancelar</Button>
        <Button
          variant="contained"
          color="primary"
          onClick={handleImport}
          disabled={importing || selectedIds.length === 0}
          startIcon={importing ? <CircularProgress size={20} /> : <PersonAddIcon />}
        >
          {importing ? "Importando..." : `Importar ${selectedIds.length} contato(s)`}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ImportContactsModal;

