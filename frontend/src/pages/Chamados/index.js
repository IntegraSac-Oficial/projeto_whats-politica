import React, {
  useState,
  useEffect,
  useReducer,
  useContext,
} from "react";
import { useToast } from "../../hooks/useToast";

import {
  makeStyles,
  useTheme,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  TableFooter,
  TablePagination,
} from "@material-ui/core";

import SearchIcon from "@material-ui/icons/Search";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";

import api from "../../services/api";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import ConfirmationModal from "../../components/ConfirmationModal";
import ChamadoModal from "../../components/ChamadoModal";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";

const priorityColors = {
  baixa: "#4caf50",
  média: "#ff9800",
  alta: "#f44336",
  urgente: "#9c27b0",
};

const statusLabels = {
  aberto: "Aberto",
  em_andamento: "Em Andamento",
  concluído: "Concluído",
  cancelado: "Cancelado",
};

const priorityLabels = {
  baixa: "Baixa",
  média: "Média",
  alta: "Alta",
  urgente: "Urgente",
};

const reducer = (state, action) => {
  switch (action.type) {
    case "LOAD_CHAMADOS": {
      const newChamados = [];
      action.payload.forEach((chamado) => {
        const idx = state.findIndex((c) => c.id === chamado.id);
        if (idx !== -1) {
          state[idx] = chamado;
        } else {
          newChamados.push(chamado);
        }
      });
      return [...state, ...newChamados];
    }
    case "UPDATE_CHAMADO": {
      const chamado = action.payload;
      const idx = state.findIndex((c) => c.id === chamado.id);
      if (idx !== -1) {
        state[idx] = chamado;
        return [...state];
      }
      return [chamado, ...state];
    }
    case "DELETE_CHAMADO": {
      return state.filter((c) => c.id !== action.payload);
    }
    case "RESET":
      return [];
    default:
      return state;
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
  filterContainer: {
    display: "flex",
    gap: theme.spacing(1),
    flexWrap: "wrap",
    alignItems: "center",
    padding: theme.spacing(1, 2),
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  filterControl: {
    minWidth: 140,
    "& .MuiOutlinedInput-root": {
      borderRadius: "10px",
    },
  },
  clickableRow: {
    cursor: "pointer",
    "&:hover": {
      backgroundColor: theme.palette.action.hover,
    },
  },
  priorityChip: {
    fontWeight: 600,
    color: "#fff",
    minWidth: 70,
  },
  statusChip: {
    minWidth: 100,
  },
}));

const Chamados = () => {
  const classes = useStyles();
  const toast = useToast();
  const theme = useTheme();
  const { user, socket } = useContext(AuthContext);

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [searchParam, setSearchParam] = useState("");
  const [chamados, dispatch] = useReducer(reducer, []);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [userFilter, setUserFilter] = useState("");

  // Users list for filter
  const [users, setUsers] = useState([]);

  // Modal states
  const [chamadoModalOpen, setChamadoModalOpen] = useState(false);
  const [selectedChamadoId, setSelectedChamadoId] = useState(null);
  const [deletingChamado, setDeletingChamado] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Fetch users for the responsible filter
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.get("/users/");
        setUsers(data.users || []);
      } catch (err) {
        toastError(err);
      }
    };
    fetchUsers();
  }, []);

  // Reset list when filters change
  useEffect(() => {
    dispatch({ type: "RESET" });
    setPageNumber(1);
  }, [searchParam, statusFilter, priorityFilter, categoryFilter, userFilter]);

  // Fetch chamados
  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchChamados = async () => {
        try {
          const { data } = await api.get("/chamados", {
            params: {
              searchParam,
              pageNumber,
              status: statusFilter || undefined,
              priority: priorityFilter || undefined,
              category: categoryFilter || undefined,
              userId: userFilter || undefined,
            },
          });
          dispatch({ type: "LOAD_CHAMADOS", payload: data.chamados });
          setTotalCount(data.count);
          setHasMore(data.hasMore);
          setLoading(false);
        } catch (err) {
          toastError(err);
          setLoading(false);
        }
      };
      fetchChamados();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, [searchParam, pageNumber, statusFilter, priorityFilter, categoryFilter, userFilter]);

  // Socket.IO real-time updates
  useEffect(() => {
    const companyId = user.companyId;

    const onChamadoEvent = (data) => {
      if (data.action === "create" || data.action === "update") {
        dispatch({ type: "UPDATE_CHAMADO", payload: data.chamado });
      }
      if (data.action === "delete") {
        dispatch({ type: "DELETE_CHAMADO", payload: data.chamado?.id || data.chamadoId });
      }
    };

    socket.on(`company-${companyId}-chamado`, onChamadoEvent);

    return () => {
      socket.off(`company-${companyId}-chamado`, onChamadoEvent);
    };
  }, [socket, user.companyId]);

  const handleSearch = (event) => {
    setSearchParam(event.target.value.toLowerCase());
  };

  const handleOpenChamadoModal = () => {
    setSelectedChamadoId(null);
    setChamadoModalOpen(true);
  };

  const handleCloseChamadoModal = () => {
    setSelectedChamadoId(null);
    setChamadoModalOpen(false);
  };

  const handleEditChamado = (chamadoId) => {
    setSelectedChamadoId(chamadoId);
    setChamadoModalOpen(true);
  };

  const handleDeleteChamado = async (chamadoId) => {
    try {
      await api.delete(`/chamados/${chamadoId}`);
      toast.success("Chamado removido com sucesso.");
    } catch (err) {
      toastError(err);
    }
    setDeletingChamado(null);
    setSearchParam("");
    setPageNumber(1);
  };

  const handleChangePage = (event, newPage) => {
    dispatch({ type: "RESET" });
    setPageNumber(newPage + 1);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return d.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <MainContainer>
      <ConfirmationModal
        title={
          deletingChamado
            ? `Excluir chamado "${deletingChamado.title}"?`
            : ""
        }
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={() => handleDeleteChamado(deletingChamado.id)}
      >
        Tem certeza que deseja excluir este chamado? Esta ação não pode ser desfeita.
      </ConfirmationModal>

      <ChamadoModal
        open={chamadoModalOpen}
        onClose={handleCloseChamadoModal}
        chamadoId={selectedChamadoId}
        onSave={() => {
          dispatch({ type: "RESET" });
          setPageNumber(1);
        }}
      />

      <MainHeader>
        <Title>Chamados ({totalCount})</Title>
        <MainHeaderButtonsWrapper>
          <TextField
            placeholder="Buscar chamados..."
            type="search"
            variant="outlined"
            size="small"
            value={searchParam}
            onChange={handleSearch}
            className={classes.searchField}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon style={{ color: "gray" }} />
                </InputAdornment>
              ),
            }}
          />
          <Button
            variant="contained"
            color="primary"
            onClick={handleOpenChamadoModal}
            className={classes.button}
          >
            Novo Chamado
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.mainPaper} variant="outlined">
        <div className={classes.filterContainer}>
          <FormControl
            variant="outlined"
            size="small"
            className={classes.filterControl}
          >
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              label="Status"
            >
              <MenuItem value="">Todos</MenuItem>
              <MenuItem value="aberto">Aberto</MenuItem>
              <MenuItem value="em_andamento">Em Andamento</MenuItem>
              <MenuItem value="concluído">Concluído</MenuItem>
              <MenuItem value="cancelado">Cancelado</MenuItem>
            </Select>
          </FormControl>

          <FormControl
            variant="outlined"
            size="small"
            className={classes.filterControl}
          >
            <InputLabel>Prioridade</InputLabel>
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              label="Prioridade"
            >
              <MenuItem value="">Todas</MenuItem>
              <MenuItem value="baixa">Baixa</MenuItem>
              <MenuItem value="média">Média</MenuItem>
              <MenuItem value="alta">Alta</MenuItem>
              <MenuItem value="urgente">Urgente</MenuItem>
            </Select>
          </FormControl>

          <FormControl
            variant="outlined"
            size="small"
            className={classes.filterControl}
          >
            <InputLabel>Categoria</InputLabel>
            <Select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              label="Categoria"
            >
              <MenuItem value="">Todas</MenuItem>
              <MenuItem value="saúde">Saúde</MenuItem>
              <MenuItem value="educação">Educação</MenuItem>
              <MenuItem value="infraestrutura">Infraestrutura</MenuItem>
              <MenuItem value="segurança">Segurança</MenuItem>
              <MenuItem value="social">Social</MenuItem>
              <MenuItem value="outros">Outros</MenuItem>
            </Select>
          </FormControl>

          <FormControl
            variant="outlined"
            size="small"
            className={classes.filterControl}
          >
            <InputLabel>Responsável</InputLabel>
            <Select
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              label="Responsável"
            >
              <MenuItem value="">Todos</MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={u.id}>
                  {u.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>

        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell align="center">ID</TableCell>
              <TableCell>Título</TableCell>
              <TableCell align="center">Categoria</TableCell>
              <TableCell align="center">Prioridade</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell align="center">Contato</TableCell>
              <TableCell align="center">Responsável</TableCell>
              <TableCell align="center">Data</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {chamados.map((chamado) => (
              <TableRow
                key={chamado.id}
                className={classes.clickableRow}
                onClick={() => handleEditChamado(chamado.id)}
              >
                <TableCell align="center">{chamado.id}</TableCell>
                <TableCell>{chamado.title}</TableCell>
                <TableCell align="center">
                  {chamado.category || "-"}
                </TableCell>
                <TableCell align="center">
                  {chamado.priority ? (
                    <Chip
                      size="small"
                      label={priorityLabels[chamado.priority] || chamado.priority}
                      className={classes.priorityChip}
                      style={{
                        backgroundColor:
                          priorityColors[chamado.priority] ||
                          theme.palette.grey[500],
                      }}
                    />
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell align="center">
                  <Chip
                    size="small"
                    label={statusLabels[chamado.status] || chamado.status}
                    className={classes.statusChip}
                    variant="outlined"
                    style={{
                      borderColor:
                        chamado.status === "aberto"
                          ? theme.palette.info.main
                          : chamado.status === "em_andamento"
                          ? theme.palette.warning.main
                          : chamado.status === "concluído"
                          ? theme.palette.success.main
                          : theme.palette.error.main,
                      color:
                        chamado.status === "aberto"
                          ? theme.palette.info.main
                          : chamado.status === "em_andamento"
                          ? theme.palette.warning.main
                          : chamado.status === "concluído"
                          ? theme.palette.success.main
                          : theme.palette.error.main,
                    }}
                  />
                </TableCell>
                <TableCell align="center">
                  {chamado.contact?.name || "-"}
                </TableCell>
                <TableCell align="center">
                  {chamado.user?.name || "-"}
                </TableCell>
                <TableCell align="center">
                  {formatDate(chamado.updatedAt)}
                </TableCell>
                <TableCell align="center">
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditChamado(chamado.id);
                    }}
                  >
                    <EditIcon />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeletingChamado(chamado);
                      setConfirmModalOpen(true);
                    }}
                  >
                    <DeleteOutlineIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
            {loading && <TableRowSkeleton columns={9} />}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TablePagination
                rowsPerPageOptions={[20]}
                colSpan={9}
                count={totalCount}
                rowsPerPage={20}
                page={pageNumber - 1}
                onPageChange={handleChangePage}
                labelDisplayedRows={({ from, to, count }) =>
                  `${from}-${to} de ${count}`
                }
              />
            </TableRow>
          </TableFooter>
        </Table>
      </Paper>
    </MainContainer>
  );
};

export default Chamados;
