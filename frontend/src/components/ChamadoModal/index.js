import React, { useState, useEffect, useRef, useCallback } from "react";
import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import {
  makeStyles,
  TextField,
  DialogContent,
  Grid,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from "@material-ui/core";
import { Assignment as AssignmentIcon } from "@material-ui/icons";

import api from "../../services/api";
import toastError from "../../errors/toastError";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0, 1),
  },
  textField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
    "& .MuiOutlinedInput-input": {
      padding: "10px 14px",
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 12px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  selectField: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      "& fieldset": {
        borderColor: theme.palette.divider,
      },
      "&:hover fieldset": {
        borderColor: theme.palette.primary.light,
      },
      "&.Mui-focused fieldset": {
        borderColor: theme.palette.primary.main,
      },
    },
    "& .MuiSelect-outlined": {
      padding: "10px 14px",
    },
  },
  gridContainer: {
    marginBottom: theme.spacing(0.5),
  },
}));

const PRIORITY_OPTIONS = [
  { value: "baixa", label: "Baixa" },
  { value: "média", label: "Média" },
  { value: "alta", label: "Alta" },
  { value: "urgente", label: "Urgente" },
];

const STATUS_OPTIONS = [
  { value: "aberto", label: "Aberto" },
  { value: "em_andamento", label: "Em Andamento" },
  { value: "concluído", label: "Concluído" },
  { value: "cancelado", label: "Cancelado" },
];

const CATEGORY_OPTIONS = [
  { value: "saúde", label: "Saúde" },
  { value: "educação", label: "Educação" },
  { value: "infraestrutura", label: "Infraestrutura" },
  { value: "segurança", label: "Segurança" },
  { value: "social", label: "Social" },
  { value: "outros", label: "Outros" },
];

const ChamadoSchema = Yup.object().shape({
  title: Yup.string()
    .min(2, "Título muito curto")
    .max(250, "Título muito longo")
    .required("Título é obrigatório"),
});

const ChamadoModal = ({ open, onClose, chamadoId, onSave }) => {
  const classes = useStyles();
  const toast = useToast();
  const isMounted = useRef(true);

  const initialState = {
    title: "",
    description: "",
    category: "",
    priority: "baixa",
    status: "aberto",
    contactId: "",
    userId: "",
  };

  const [chamado, setChamado] = useState(initialState);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState("");

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Fetch users for the responsible selector
  useEffect(() => {
    if (!open) return;
    const fetchUsers = async () => {
      try {
        const { data } = await api.get("/users/");
        if (isMounted.current) {
          setUsers(data.users || []);
        }
      } catch (err) {
        toastError(err);
      }
    };
    fetchUsers();
  }, [open]);

  // Fetch chamado data when editing
  useEffect(() => {
    if (!open) return;
    if (!chamadoId) {
      setChamado(initialState);
      setContactSearch("");
      return;
    }

    const fetchChamado = async () => {
      try {
        const { data } = await api.get(`/chamados/${chamadoId}`);
        if (isMounted.current) {
          setChamado({
            title: data.title || "",
            description: data.description || "",
            category: data.category || "",
            priority: data.priority || "baixa",
            status: data.status || "aberto",
            contactId: data.contactId || "",
            userId: data.userId || "",
          });
          if (data.contact) {
            setContactSearch(data.contact.name || "");
            setContacts((prev) => {
              const exists = prev.find((c) => c.id === data.contact.id);
              if (!exists) return [...prev, data.contact];
              return prev;
            });
          }
        }
      } catch (err) {
        toastError(err);
      }
    };
    fetchChamado();
  }, [chamadoId, open]);

  // Search contacts by name
  const handleContactSearch = useCallback(
    async (searchValue) => {
      setContactSearch(searchValue);
      if (!searchValue || searchValue.length < 2) {
        return;
      }
      try {
        const { data } = await api.get("/contacts/", {
          params: { searchParam: searchValue, pageNumber: 1 },
        });
        if (isMounted.current) {
          setContacts(data.contacts || []);
        }
      } catch (err) {
        toastError(err);
      }
    },
    []
  );

  const handleClose = () => {
    onClose();
    setChamado(initialState);
    setContactSearch("");
    setContacts([]);
  };

  const handleSaveChamado = async (values, { setSubmitting }) => {
    const payload = {
      ...values,
      contactId: values.contactId || null,
      userId: values.userId || null,
    };

    try {
      if (chamadoId) {
        await api.put(`/chamados/${chamadoId}`, payload);
        toast.success("Chamado atualizado com sucesso.");
      } else {
        await api.post("/chamados", payload);
        toast.success("Chamado criado com sucesso.");
      }
      handleClose();
      if (onSave) onSave();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={chamado}
      enableReinitialize={true}
      validationSchema={ChamadoSchema}
      onSubmit={(values, actions) => {
        handleSaveChamado(values, actions);
      }}
    >
      {({ values, errors, touched, isSubmitting, setFieldValue, handleSubmit }) => (
        <Form>
          <StandardModal
            open={open}
            onClose={handleClose}
            title={chamadoId ? "Editar Chamado" : "Novo Chamado"}
            titleIcon={<AssignmentIcon />}
            maxWidth="sm"
            showFooter={true}
            primaryButton={{
              text: chamadoId ? "Salvar" : "Criar",
              color: "primary",
              onClick: () => handleSubmit(),
              disabled: isSubmitting,
              loading: isSubmitting,
            }}
            secondaryButton={{
              text: "Cancelar",
              color: "secondary",
              onClick: handleClose,
              disabled: isSubmitting,
            }}
          >
            <DialogContent className={classes.formContainer}>
              <Grid container spacing={1} className={classes.gridContainer}>
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label="Título *"
                    name="title"
                    autoFocus
                    error={touched.title && Boolean(errors.title)}
                    helperText={touched.title && errors.title}
                    variant="outlined"
                    fullWidth
                    className={classes.textField}
                    margin="dense"
                  />
                </Grid>
                <Grid item xs={12}>
                  <Field
                    as={TextField}
                    label="Descrição"
                    name="description"
                    variant="outlined"
                    fullWidth
                    multiline
                    rows={3}
                    className={classes.textField}
                    margin="dense"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    fullWidth
                    margin="dense"
                    className={classes.selectField}
                  >
                    <InputLabel>Categoria</InputLabel>
                    <Select
                      value={values.category}
                      onChange={(e) => setFieldValue("category", e.target.value)}
                      label="Categoria"
                    >
                      <MenuItem value="">
                        <em>Selecione</em>
                      </MenuItem>
                      {CATEGORY_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    fullWidth
                    margin="dense"
                    className={classes.selectField}
                  >
                    <InputLabel>Prioridade</InputLabel>
                    <Select
                      value={values.priority}
                      onChange={(e) => setFieldValue("priority", e.target.value)}
                      label="Prioridade"
                    >
                      {PRIORITY_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    fullWidth
                    margin="dense"
                    className={classes.selectField}
                  >
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={values.status}
                      onChange={(e) => setFieldValue("status", e.target.value)}
                      label="Status"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <MenuItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl
                    variant="outlined"
                    fullWidth
                    margin="dense"
                    className={classes.selectField}
                  >
                    <InputLabel>Responsável</InputLabel>
                    <Select
                      value={values.userId}
                      onChange={(e) => setFieldValue("userId", e.target.value)}
                      label="Responsável"
                    >
                      <MenuItem value="">
                        <em>Nenhum</em>
                      </MenuItem>
                      {users.map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Contato vinculado"
                    value={contactSearch}
                    onChange={(e) => handleContactSearch(e.target.value)}
                    variant="outlined"
                    fullWidth
                    className={classes.textField}
                    margin="dense"
                    placeholder="Digite para buscar contato..."
                  />
                  {contacts.length > 0 && !values.contactId && contactSearch.length >= 2 && (
                    <div style={{ maxHeight: 150, overflowY: "auto", border: "1px solid #ccc", borderRadius: 8 }}>
                      {contacts.map((c) => (
                        <MenuItem
                          key={c.id}
                          onClick={() => {
                            setFieldValue("contactId", c.id);
                            setContactSearch(c.name);
                          }}
                          style={{ fontSize: "0.9rem" }}
                        >
                          {c.name} {c.number ? `(${c.number})` : ""}
                        </MenuItem>
                      ))}
                    </div>
                  )}
                  {values.contactId && (
                    <MenuItem
                      onClick={() => {
                        setFieldValue("contactId", "");
                        setContactSearch("");
                        setContacts([]);
                      }}
                      style={{ fontSize: "0.8rem", color: "red" }}
                    >
                      Remover contato vinculado
                    </MenuItem>
                  )}
                </Grid>
              </Grid>
            </DialogContent>
          </StandardModal>
        </Form>
      )}
    </Formik>
  );
};

export default ChamadoModal;
