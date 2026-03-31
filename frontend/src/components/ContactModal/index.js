import React, { useState, useEffect, useRef, useCallback } from "react";
import { format } from "date-fns";
import * as Yup from "yup";
import { Formik, FieldArray, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import {
  makeStyles,
  Typography,
  Button,
  TextField,
  DialogContent,
  IconButton,
  Switch,
  Grid,
  Paper,
  Box,
  Divider,
  Tabs,
  Tab,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from "@material-ui/core";
import {
  Delete as DeleteOutlineIcon,
  Person as PersonIcon,
  Home as HomeIcon,
  Work as WorkIcon,
} from "@material-ui/icons";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { TagsContainer } from "../TagsContainer";
import StandardModal from "../ui/StandardModal";
import UserSelector from "../UserSelector";

// --- CPF helpers ---
const formatCPF = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9)
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

const isValidCPF = (cpf) => {
  const stripped = cpf.replace(/\D/g, "");
  if (stripped.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(stripped)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(stripped[i]) * (10 - i);
  let rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  if (rest !== parseInt(stripped[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(stripped[i]) * (11 - i);
  rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  return rest === parseInt(stripped[10]);
};

// --- CEP helpers ---
const formatCEP = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
  },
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
  sectionTitle: {
    fontWeight: 600,
    fontSize: "0.95rem",
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  extraAttrContainer: {
    marginTop: theme.spacing(0.5),
    padding: theme.spacing(0.5),
    borderRadius: 12,
    backgroundColor: theme.palette.background.default,
  },
  extraAttr: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(0.5),
    margin: theme.spacing(1, 0),
  },
  addButton: {
    borderRadius: 8,
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
    padding: theme.spacing(0.3, 2),
    fontSize: "0.85rem",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
  },
  deleteButton: {
    width: 30,
    height: 30,
    minWidth: 30,
    minHeight: 30,
    borderRadius: 15,
    padding: 0,
    color: theme.palette.error.main,
    "&:hover": {
      backgroundColor: theme.palette.error.light + "20",
    },
  },
  switchContainer: {
    display: "flex",
    alignItems: "center",
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  infoText: {
    color: theme.palette.text.secondary,
    fontSize: "0.85rem",
    marginBottom: 0,
  },
  divider: {
    margin: theme.spacing(1, 0),
  },
  tagsContainer: {
    marginTop: theme.spacing(0.5),
    marginBottom: theme.spacing(0.5),
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: theme.palette.success.main,
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  gridContainer: {
    marginBottom: theme.spacing(0.5),
  },
  tabsRoot: {
    minHeight: 36,
    borderBottom: `1px solid ${theme.palette.divider}`,
    marginBottom: theme.spacing(1),
  },
  tab: {
    minHeight: 36,
    textTransform: "none",
    fontWeight: 600,
    fontSize: "0.85rem",
    minWidth: 100,
  },
  tabPanel: {
    padding: theme.spacing(0.5, 0),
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
  cpfError: {
    color: theme.palette.error.main,
    fontSize: "0.75rem",
    marginTop: 2,
    marginLeft: 14,
  },
}));

const GENDER_OPTIONS = [
  "Feminino",
  "Masculino",
  "Prefiro não dizer",
  "Personalizado",
];

const ContactSchema = Yup.object().shape({
  name: Yup.string()
    .min(2, "Too Short!")
    .max(250, "Too Long!")
    .required("Required"),
  number: Yup.string().min(8, "Too Short!").max(50, "Too Long!"),
  email: Yup.string().email("Invalid email"),
});

const ContactModal = ({ open, onClose, contactId, initialValues, onSave }) => {
  const classes = useStyles();
  const toast = useToast();
  const isMounted = useRef(true);
  const [selecteds, setSelecteds] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [cpfError, setCpfError] = useState("");
  const [fetchingCep, setFetchingCep] = useState(false);

  const initialState = {
    name: "",
    number: "",
    email: "",
    disableBot: false,
    extraInfo: [],
    lgpdAcceptedAt: "",
    // Essenciais
    cpf: "",
    rg: "",
    birthDate: "",
    gender: "",
    // Pessoal - Endereço
    cep: "",
    street: "",
    addressNumber: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    // Pessoal - Eleitoral
    zonaEleitoral: "",
    secaoEleitoral: "",
    tituloEleitor: "",
    // Pessoal - Outros
    observations: "",
    socialMedia: "",
    sourceOrigin: "",
    // Profissional
    profession: "",
    workplace: "",
    worksForPolitician: false,
    functionRole: "",
    politicalParty: "",
  };

  const [contact, setContact] = useState(initialState);
  const [disableBot, setDisableBot] = useState(false);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    const fetchContact = async () => {
      if (initialValues) {
        setContact((prevState) => {
          return { ...prevState, ...initialValues };
        });
      }

      if (!contactId) return;

      try {
        const { data } = await api.get(`/contacts/${contactId}`);
        if (isMounted.current) {
          setContact({
            ...initialState,
            ...data,
            cpf: data.cpf ? formatCPF(data.cpf) : "",
            cep: data.cep ? formatCEP(data.cep) : "",
            birthDate: data.birthDate
              ? format(new Date(data.birthDate), "yyyy-MM-dd")
              : "",
            socialMedia:
              data.socialMedia && typeof data.socialMedia === "object"
                ? JSON.stringify(data.socialMedia)
                : data.socialMedia || "",
          });
          setDisableBot(data.disableBot);
        }
      } catch (err) {
        toastError(err);
      }
    };

    fetchContact();
  }, [contactId, open, initialValues]);

  const handleClose = () => {
    onClose();
    setContact(initialState);
    setSelecteds([]);
    setDisableBot(false);
    setTabValue(0);
    setCpfError("");
  };

  const handleCPFChange = useCallback((e, setFieldValue) => {
    const formatted = formatCPF(e.target.value);
    setFieldValue("cpf", formatted);
    const stripped = formatted.replace(/\D/g, "");
    if (stripped.length === 11) {
      setCpfError(isValidCPF(stripped) ? "" : "CPF inválido");
    } else if (stripped.length > 0) {
      setCpfError("");
    } else {
      setCpfError("");
    }
  }, []);

  const handleCEPChange = useCallback(async (e, setFieldValue) => {
    const formatted = formatCEP(e.target.value);
    setFieldValue("cep", formatted);
    const stripped = formatted.replace(/\D/g, "");
    if (stripped.length === 8) {
      setFetchingCep(true);
      try {
        const response = await fetch(
          `https://viacep.com.br/ws/${stripped}/json/`
        );
        const data = await response.json();
        if (!data.erro) {
          setFieldValue("street", data.logradouro || "");
          setFieldValue("neighborhood", data.bairro || "");
          setFieldValue("city", data.localidade || "");
          setFieldValue("state", data.uf || "");
        }
      } catch (err) {
        // silently fail — user can fill manually
      } finally {
        setFetchingCep(false);
      }
    }
  }, []);

  const handleSaveContact = async (values, { setSubmitting }) => {
    // Validate CPF if provided
    const strippedCpf = (values.cpf || "").replace(/\D/g, "");
    if (strippedCpf.length > 0 && strippedCpf.length === 11 && !isValidCPF(strippedCpf)) {
      setCpfError("CPF inválido");
      setSubmitting(false);
      return;
    }

    // Validate worksForPolitician requires functionRole
    if (values.worksForPolitician && !values.functionRole) {
      toast.error("Campo 'Função' é obrigatório quando 'Trabalha para o político' está ativo");
      setSubmitting(false);
      return;
    }

    // Prepare payload — strip masks, parse socialMedia
    const payload = {
      ...values,
      cpf: strippedCpf || undefined,
      cep: (values.cep || "").replace(/\D/g, "") || undefined,
      disableBot: disableBot,
      socialMedia: values.socialMedia
        ? (() => {
            try {
              return JSON.parse(values.socialMedia);
            } catch {
              return { raw: values.socialMedia };
            }
          })()
        : undefined,
      birthDate: values.birthDate || undefined,
    };

    try {
      let savedContact;
      if (contactId) {
        savedContact = await api.put(`/contacts/${contactId}`, payload);

        if (savedContact && savedContact.id && selecteds.length > 0) {
          await syncTags({ contactId: savedContact.id, tags: selecteds });
        }
      } else {
        const response = await api.post("/contacts", payload);
        savedContact = response.data;

        if (savedContact && savedContact.id && selecteds.length > 0) {
          await syncTags({ contactId: savedContact.id, tags: selecteds });
        }
      }

      toast.success(i18n.t("contactModal.success"));
      handleClose();
      if (onSave) onSave(savedContact);
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const syncTags = async ({ contactId, tags }) => {
    try {
      await api.post(`/tags/sync`, { contactId, tags });
    } catch (err) {
      toastError(err);
    }
  };

  // ─── Tab Essenciais ───
  const renderEssenciaisTab = ({ values, errors, touched, setFieldValue }) => (
    <div className={classes.tabPanel}>
      <Typography className={classes.sectionTitle} variant="subtitle1">
        <PersonIcon fontSize="small" />
        {i18n.t("contactModal.form.mainInfo")}
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.name")}
            name="name"
            autoFocus
            error={touched.name && Boolean(errors.name)}
            helperText={touched.name && errors.name}
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.number")}
            name="number"
            error={touched.number && Boolean(errors.number)}
            helperText={touched.number && errors.number}
            placeholder="5513912344321"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12}>
          <Field
            as={TextField}
            label={i18n.t("contactModal.form.email")}
            name="email"
            error={touched.email && Boolean(errors.email)}
            helperText={touched.email && errors.email}
            placeholder="Email address"
            fullWidth
            className={classes.textField}
            variant="outlined"
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label="CPF"
            value={values.cpf || ""}
            onChange={(e) => handleCPFChange(e, setFieldValue)}
            placeholder="000.000.000-00"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            error={Boolean(cpfError)}
            helperText={cpfError}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="RG"
            name="rg"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Data de Nascimento"
            name="birthDate"
            type="date"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            InputLabelProps={{ shrink: true }}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FormControl variant="outlined" fullWidth margin="dense" className={classes.selectField}>
            <InputLabel>Gênero</InputLabel>
            <Select
              value={values.gender || ""}
              onChange={(e) => setFieldValue("gender", e.target.value)}
              label="Gênero"
            >
              <MenuItem value="">
                <em>Selecione</em>
              </MenuItem>
              {GENDER_OPTIONS.map((opt) => (
                <MenuItem key={opt} value={opt}>
                  {opt}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>
      </Grid>

      <Typography className={classes.sectionTitle} variant="subtitle1">
        Tags
      </Typography>
      <div className={classes.tagsContainer}>
        <TagsContainer
          contact={contactId ? contact : null}
          selecteds={selecteds}
          setSelecteds={setSelecteds}
        />
      </div>

      {contactId && (
        <>
          <Divider className={classes.divider} />
          <Typography className={classes.sectionTitle} variant="subtitle1">
            <PersonIcon fontSize="small" />
            Carteira (Usuário Responsável)
          </Typography>
          <UserSelector
            contactId={contactId}
            initialWallets={contact?.wallets || []}
            onChange={(userId) => {
              if (contact) {
                setContact({
                  ...contact,
                  wallets: userId ? [{ id: userId }] : [],
                });
              }
            }}
          />
        </>
      )}

      <Box className={classes.switchContainer}>
        <Switch
          size="small"
          checked={disableBot}
          onChange={() => setDisableBot(!disableBot)}
          name="disableBot"
          color="primary"
        />
        <Typography variant="body2">
          {i18n.t("contactModal.form.chatBotContact")}
        </Typography>
      </Box>

      {(contact?.whatsapp || contact?.lgpdAcceptedAt) && (
        <>
          <Divider className={classes.divider} />
          <Typography className={classes.sectionTitle} variant="subtitle1">
            Informações do Sistema
          </Typography>
          <Grid container spacing={1}>
            {contact?.whatsapp && (
              <Grid item xs={12} sm={6}>
                <Paper
                  variant="outlined"
                  style={{
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: "rgba(0,0,0,0.03)",
                  }}
                >
                  <Typography variant="body2" className={classes.infoText}>
                    <strong>{i18n.t("contactModal.form.whatsapp")}</strong>{" "}
                    {contact?.whatsapp.name}
                  </Typography>
                </Paper>
              </Grid>
            )}
            {contact?.lgpdAcceptedAt && (
              <Grid item xs={12} sm={contact?.whatsapp ? 6 : 12}>
                <Paper
                  variant="outlined"
                  style={{
                    padding: 6,
                    borderRadius: 8,
                    backgroundColor: "rgba(76,175,80,0.08)",
                  }}
                >
                  <Typography variant="body2" className={classes.infoText}>
                    <strong>{i18n.t("contactModal.form.termsLGDP")}</strong>{" "}
                    {format(
                      new Date(contact?.lgpdAcceptedAt),
                      "dd/MM/yyyy 'às' HH:mm"
                    )}
                  </Typography>
                </Paper>
              </Grid>
            )}
          </Grid>
        </>
      )}

      <Divider className={classes.divider} />

      <Typography className={classes.sectionTitle} variant="subtitle1">
        {i18n.t("contactModal.form.extraInfo")}
      </Typography>

      <FieldArray name="extraInfo">
        {({ push, remove }) => (
          <Paper variant="outlined" className={classes.extraAttrContainer}>
            {values.extraInfo &&
              values.extraInfo.length > 0 &&
              values.extraInfo.map((info, index) => (
                <div className={classes.extraAttr} key={`${index}-info`}>
                  <Field
                    as={TextField}
                    label={i18n.t("contactModal.form.extraName")}
                    name={`extraInfo[${index}].name`}
                    variant="outlined"
                    size="small"
                    fullWidth
                    className={classes.textField}
                  />
                  <Field
                    as={TextField}
                    label={i18n.t("contactModal.form.extraValue")}
                    name={`extraInfo[${index}].value`}
                    variant="outlined"
                    size="small"
                    fullWidth
                    className={classes.textField}
                  />
                  <IconButton
                    size="small"
                    onClick={() => remove(index)}
                    className={classes.deleteButton}
                  >
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </div>
              ))}
            <Box display="flex" justifyContent="center">
              <Button
                variant="contained"
                color="primary"
                onClick={() => push({ name: "", value: "" })}
                className={classes.addButton}
                size="small"
              >
                {i18n.t("contactModal.buttons.addExtraInfo")}
              </Button>
            </Box>
          </Paper>
        )}
      </FieldArray>
    </div>
  );

  // ─── Tab Pessoal ───
  const renderPessoalTab = ({ values, setFieldValue }) => (
    <div className={classes.tabPanel}>
      <Typography className={classes.sectionTitle} variant="subtitle1">
        <HomeIcon fontSize="small" />
        Endereço
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={4}>
          <TextField
            label="CEP"
            value={values.cep || ""}
            onChange={(e) => handleCEPChange(e, setFieldValue)}
            placeholder="00000-000"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            disabled={fetchingCep}
          />
        </Grid>
        <Grid item xs={12} md={8}>
          <Field
            as={TextField}
            label="Rua / Logradouro"
            name="street"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={3}>
          <Field
            as={TextField}
            label="Número"
            name="addressNumber"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Field
            as={TextField}
            label="Complemento"
            name="complement"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={5}>
          <Field
            as={TextField}
            label="Bairro"
            name="neighborhood"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={8}>
          <Field
            as={TextField}
            label="Cidade"
            name="city"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Field
            as={TextField}
            label="Estado (UF)"
            name="state"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            inputProps={{ maxLength: 2 }}
          />
        </Grid>
      </Grid>

      <Divider className={classes.divider} />

      <Typography className={classes.sectionTitle} variant="subtitle1">
        Dados Eleitorais
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={4}>
          <Field
            as={TextField}
            label="Zona Eleitoral"
            name="zonaEleitoral"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Field
            as={TextField}
            label="Seção Eleitoral"
            name="secaoEleitoral"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Field
            as={TextField}
            label="Título de Eleitor"
            name="tituloEleitor"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
      </Grid>

      <Divider className={classes.divider} />

      <Typography className={classes.sectionTitle} variant="subtitle1">
        Outros
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12}>
          <Field
            as={TextField}
            label="Observações"
            name="observations"
            variant="outlined"
            fullWidth
            multiline
            rows={3}
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Redes Sociais"
            name="socialMedia"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            placeholder='{"instagram": "@user", "facebook": "..."}'
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Origem"
            name="sourceOrigin"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
            placeholder="Ex: Evento, Indicação, WhatsApp..."
          />
        </Grid>
      </Grid>
    </div>
  );

  // ─── Tab Profissional ───
  const renderProfissionalTab = ({ values, setFieldValue }) => (
    <div className={classes.tabPanel}>
      <Typography className={classes.sectionTitle} variant="subtitle1">
        <WorkIcon fontSize="small" />
        Dados Profissionais
      </Typography>

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Profissão"
            name="profession"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Local de Trabalho"
            name="workplace"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
      </Grid>

      <Box className={classes.switchContainer}>
        <Switch
          size="small"
          checked={Boolean(values.worksForPolitician)}
          onChange={(e) =>
            setFieldValue("worksForPolitician", e.target.checked)
          }
          name="worksForPolitician"
          color="primary"
        />
        <Typography variant="body2">Trabalha para o político</Typography>
      </Box>

      {values.worksForPolitician && (
        <Grid container spacing={1} className={classes.gridContainer}>
          <Grid item xs={12}>
            <Field
              as={TextField}
              label="Função *"
              name="functionRole"
              variant="outlined"
              fullWidth
              className={classes.textField}
              margin="dense"
              placeholder="Função exercida (obrigatório)"
            />
          </Grid>
        </Grid>
      )}

      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} md={6}>
          <Field
            as={TextField}
            label="Partido Político"
            name="politicalParty"
            variant="outlined"
            fullWidth
            className={classes.textField}
            margin="dense"
          />
        </Grid>
      </Grid>
    </div>
  );

  // ─── Main render ───
  const renderFormContent = ({
    values,
    errors,
    touched,
    isSubmitting,
    setFieldValue,
  }) => (
    <DialogContent className={classes.formContainer}>
      <Tabs
        value={tabValue}
        onChange={(_, newValue) => setTabValue(newValue)}
        indicatorColor="primary"
        textColor="primary"
        className={classes.tabsRoot}
        variant="fullWidth"
      >
        <Tab label="Essenciais" className={classes.tab} />
        <Tab label="Pessoal" className={classes.tab} />
        <Tab label="Profissional" className={classes.tab} />
      </Tabs>

      {tabValue === 0 &&
        renderEssenciaisTab({ values, errors, touched, setFieldValue })}
      {tabValue === 1 && renderPessoalTab({ values, setFieldValue })}
      {tabValue === 2 && renderProfissionalTab({ values, setFieldValue })}
    </DialogContent>
  );

  return (
    <div className={classes.root}>
      <Formik
        initialValues={contact}
        enableReinitialize={true}
        validationSchema={ContactSchema}
        onSubmit={(values, actions) => {
          handleSaveContact(values, actions);
        }}
      >
        {(formikProps) => {
          const {
            values,
            errors,
            touched,
            isSubmitting,
            setFieldValue,
            handleSubmit,
          } = formikProps;

          return (
            <Form className={classes.root}>
              <StandardModal
                open={open}
                onClose={handleClose}
                title={
                  contactId
                    ? `${i18n.t("contactModal.title.edit")}`
                    : `${i18n.t("contactModal.title.add")}`
                }
                titleIcon={<PersonIcon />}
                maxWidth="md"
                showFooter={true}
                primaryButton={{
                  text: contactId
                    ? `${i18n.t("contactModal.buttons.okEdit")}`
                    : `${i18n.t("contactModal.buttons.okAdd")}`,
                  color: "primary",
                  onClick: () => handleSubmit(),
                  disabled: isSubmitting,
                  loading: isSubmitting,
                }}
                secondaryButton={{
                  text: i18n.t("contactModal.buttons.cancel"),
                  color: "secondary",
                  onClick: handleClose,
                  disabled: isSubmitting,
                }}
              >
                {renderFormContent({
                  values,
                  errors,
                  touched,
                  isSubmitting,
                  setFieldValue,
                })}
              </StandardModal>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default ContactModal;
