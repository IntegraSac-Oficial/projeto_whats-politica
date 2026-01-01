import React, { useState, useEffect, useRef } from "react";
import {
  makeStyles,
  Grid,
  TextField,
  Table,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
  IconButton,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Paper,
  Button,
} from "@material-ui/core";
import { Formik, Form, Field } from "formik";
import ButtonWithSpinner from "../ButtonWithSpinner";
import ConfirmationModal from "../ConfirmationModal";

import { Plus, Pencil, Trash2, Package } from "lucide-react";

import { useToast } from "../../hooks/useToast";
import usePlans from "../../hooks/usePlans";
import { i18n } from "../../translate/i18n";
import StandardModal from "../ui/StandardModal";
import MainContainer from "../MainContainer";
import MainHeader from "../MainHeader";
import MainHeaderButtonsWrapper from "../MainHeaderButtonsWrapper";
import Title from "../Title";

const useStyles = makeStyles((theme) => ({
  root: {
    width: "100%",
  },
  mainPaper: {
    width: "100%",
    overflowY: "auto",
    borderRadius: 10,
    ...theme.scrollbarStyles,
  },
  fullWidth: {
    width: "100%",
  },
  rounded: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 10,
    },
    "& .MuiInputBase-root": {
      borderRadius: 10,
    },
  },
  tableContainer: {
    width: "100%",
    overflowX: "scroll",
    ...theme.scrollbarStyles,
  },
  textfield: {
    width: "100%",
  },
  textRight: {
    textAlign: "right",
  },
  row: {
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(2),
  },
  control: {
    paddingRight: theme.spacing(1),
    paddingLeft: theme.spacing(1),
  },
  buttonContainer: {
    textAlign: "right",
    padding: theme.spacing(1),
  },
}));

export function PlanManagerForm(props) {
  const {
    onSubmit,
    onDelete,
    onCancel,
    initialValue,
    loading,
    formikRef,
    hideFooter,
  } = props;
  const classes = useStyles();

  const [record, setRecord] = useState({
    name: "",
    users: 0,
    connections: 0,
    queues: 0,
    amount: 0,
    useWhatsapp: true,
    useFacebook: true,
    useInstagram: true,
    useCampaigns: true,
    useSchedules: true,
    useInternalChat: true,
    useExternalApi: true,
    useApiDocs: false,
      useKanban: true,
      useSales: true,
      usePipeline: true,
      useOpenAi: true,
      useIntegrations: true,
      useAiTranscriber: false,
      useTextCorrector: false,
      isPublic: true,
      diskQuota: 0,
    });

  useEffect(() => {
    setRecord(initialValue);
  }, [initialValue]);

  const handleSubmit = async (data) => {
    onSubmit(data);
  };

  return (
    <Formik
      enableReinitialize
      innerRef={formikRef}
      className={classes.fullWidth}
      initialValues={record}
      onSubmit={(values, { resetForm }) =>
        setTimeout(() => {
          handleSubmit(values);
          resetForm();
        }, 500)
      }
    >
      {(values) => (
        <Form className={classes.fullWidth}>
          <Grid spacing={2} justifyContent="center" container>
            {/* NOME */}
            <Grid xs={12} sm={6} md={4} item className={classes.rounded}>
              <Field
                as={TextField}
                label={i18n.t("plans.form.name")}
                name="name"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
              />
            </Grid>
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="status-selection">
                  {i18n.t("plans.form.public")}
                </InputLabel>
                <Field
                  as={Select}
                  id="status-selection"
                  label={i18n.t("plans.form.public")}
                  labelId="status-selection-label"
                  name="isPublic"
                  margin="dense"
                >
                  <MenuItem value={true}>Sim</MenuItem>
                  <MenuItem value={false}>Não</MenuItem>
                </Field>
              </FormControl>
            </Grid>
            {/* USUARIOS */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <Field
                as={TextField}
                label={i18n.t("plans.form.users")}
                name="users"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                type="number"
              />
            </Grid>

            {/* CONEXOES */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <Field
                as={TextField}
                label={i18n.t("plans.form.connections")}
                name="connections"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                type="number"
              />
            </Grid>

            {/* FILAS */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <Field
                as={TextField}
                label="Filas"
                name="queues"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                type="number"
              />
            </Grid>

            {/* VALOR */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <Field
                as={TextField}
                label="Valor"
                name="amount"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                type="text"
              />
            </Grid>

            {/* WHATSAPP */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useWhatsapp-selection">
                  Whatsapp
                </InputLabel>
                <Field
                  as={Select}
                  id="useWhatsapp-selection"
                  label="Whatsapp"
                  labelId="useWhatsapp-selection-label"
                  name="useWhatsapp"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* FACEBOOK */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useFacebook-selection">
                  Facebook
                </InputLabel>
                <Field
                  as={Select}
                  id="useFacebook-selection"
                  label="Facebook"
                  labelId="useFacebook-selection-label"
                  name="useFacebook"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* INSTAGRAM */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useInstagram-selection">
                  Instagram
                </InputLabel>
                <Field
                  as={Select}
                  id="useInstagram-selection"
                  label="Instagram"
                  labelId="useInstagram-selection-label"
                  name="useInstagram"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* CAMPANHAS */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useCampaigns-selection">
                  {i18n.t("plans.form.campaigns")}
                </InputLabel>
                <Field
                  as={Select}
                  id="useCampaigns-selection"
                  label={i18n.t("plans.form.campaigns")}
                  labelId="useCampaigns-selection-label"
                  name="useCampaigns"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* AGENDAMENTOS */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useSchedules-selection">
                  {i18n.t("plans.form.schedules")}
                </InputLabel>
                <Field
                  as={Select}
                  id="useSchedules-selection"
                  label={i18n.t("plans.form.schedules")}
                  labelId="useSchedules-selection-label"
                  name="useSchedules"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* CHAT INTERNO */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useInternalChat-selection">
                  Chat Interno
                </InputLabel>
                <Field
                  as={Select}
                  id="useInternalChat-selection"
                  label="Chat Interno"
                  labelId="useInternalChat-selection-label"
                  name="useInternalChat"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* API Externa */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useExternalApi-selection">
                  API Externa
                </InputLabel>
                <Field
                  as={Select}
                  id="useExternalApi-selection"
                  label="API Externa"
                  labelId="useExternalApi-selection-label"
                  name="useExternalApi"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* API Docs */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useApiDocs-selection">
                  API Docs
                </InputLabel>
                <Field
                  as={Select}
                  id="useApiDocs-selection"
                  label="API Docs"
                  labelId="useApiDocs-selection-label"
                  name="useApiDocs"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* KANBAN */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useKanban-selection">Kanban</InputLabel>
                <Field
                  as={Select}
                  id="useKanban-selection"
                  label="Kanban"
                  labelId="useKanban-selection-label"
                  name="useKanban"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* SALES */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useSales-selection">{i18n.t("plans.form.useSales")}</InputLabel>
                <Field
                  as={Select}
                  id="useSales-selection"
                  label={i18n.t("plans.form.useSales")}
                  labelId="useSales-selection-label"
                  name="useSales"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* PIPELINE */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="usePipeline-selection">Pipeline</InputLabel>
                <Field
                  as={Select}
                  id="usePipeline-selection"
                  label="Pipeline"
                  labelId="usePipeline-selection-label"
                  name="usePipeline"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* OPENAI - Ocultado temporariamente
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useOpenAi-selection">Talk.Ai</InputLabel>
                <Field
                  as={Select}
                  id="useOpenAi-selection"
                  label="Talk.Ai"
                  labelId="useOpenAi-selection-label"
                  name="useOpenAi"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>
            */}

            {/* INTEGRACOES */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useIntegrations-selection">
                  Integrações
                </InputLabel>
                <Field
                  as={Select}
                  id="useIntegrations-selection"
                  label="Integrações"
                  labelId="useIntegrations-selection-label"
                  name="useIntegrations"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* TRANSCRIÇÃO DE ÁUDIO COM IA */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useAiTranscriber-selection">
                  🎤 Transcrição de Áudio
                </InputLabel>
                <Field
                  as={Select}
                  id="useAiTranscriber-selection"
                  label="🎤 Transcrição de Áudio"
                  labelId="useAiTranscriber-selection-label"
                  name="useAiTranscriber"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* CORREÇÃO DE TEXTO VIA IA */}
            <Grid xs={12} sm={8} md={2} item className={classes.rounded}>
              <FormControl
                margin="dense"
                variant="outlined"
                fullWidth
                className={classes.rounded}
              >
                <InputLabel htmlFor="useTextCorrector-selection">
                  ✏️ Correção de Texto
                </InputLabel>
                <Field
                  as={Select}
                  id="useTextCorrector-selection"
                  label="✏️ Correção de Texto"
                  labelId="useTextCorrector-selection-label"
                  name="useTextCorrector"
                  margin="dense"
                >
                  <MenuItem value={true}>
                    {i18n.t("plans.form.enabled")}
                  </MenuItem>
                  <MenuItem value={false}>
                    {i18n.t("plans.form.disabled")}
                  </MenuItem>
                </Field>
              </FormControl>
            </Grid>

            {/* QUOTA DE DISCO */}
            <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
              <Field
                as={TextField}
                label="Quota Disco (MB)"
                name="diskQuota"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                type="number"
                InputProps={{
                  inputProps: {
                    min: 0,
                  },
                }}
              />
            </Grid>
          </Grid>
          {!hideFooter && (
            <Grid spacing={2} justifyContent="flex-end" container>
              <Grid sm={3} md={2} item>
                <ButtonWithSpinner
                  className={classes.fullWidth}
                  loading={loading}
                  onClick={() => onCancel()}
                  variant="contained"
                >
                  {i18n.t("plans.form.clear")}
                </ButtonWithSpinner>
              </Grid>
              {record.id !== undefined ? (
                <Grid sm={3} md={2} item>
                  <ButtonWithSpinner
                    className={classes.fullWidth}
                    loading={loading}
                    onClick={() => onDelete(record)}
                    variant="contained"
                    color="secondary"
                  >
                    {i18n.t("plans.form.delete")}
                  </ButtonWithSpinner>
                </Grid>
              ) : null}
              <Grid sm={3} md={2} item>
                <ButtonWithSpinner
                  className={classes.fullWidth}
                  loading={loading}
                  type="submit"
                  variant="contained"
                  color="primary"
                >
                  {i18n.t("plans.form.save")}
                </ButtonWithSpinner>
              </Grid>
            </Grid>
          )}
        </Form>
      )}
    </Formik>
  );
}

export function PlansManagerGrid(props) {
  const { records, onSelect, onDelete } = props;
  const classes = useStyles();

  return (
    <Table
      className={classes.fullWidth}
      size="small"
      stickyHeader
      aria-label="a dense table"
    >
      <TableHead>
        <TableRow>
          <TableCell align="center">ID</TableCell>
          <TableCell align="left">Nome</TableCell>
          <TableCell align="center">Usuários</TableCell>
          <TableCell align="center">Público</TableCell>
          <TableCell align="center">Conexões</TableCell>
          <TableCell align="center">Filas</TableCell>
          <TableCell align="center">Valor</TableCell>
          <TableCell align="center">Quota (MB)</TableCell>
          <TableCell align="center">Ações</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {records.map((row) => (
          <TableRow key={row.id}>
            <TableCell align="center">{row.id}</TableCell>
            <TableCell align="left">{row.name || "-"}</TableCell>
            <TableCell align="center">{row.users || "-"}</TableCell>
            <TableCell align="center">{row.isPublic ? "Sim" : "Não"}</TableCell>
            <TableCell align="center">{row.connections || "-"}</TableCell>
            <TableCell align="center">{row.queues || "-"}</TableCell>
            <TableCell align="center">
              R${" "}
              {row.amount
                ? row.amount.toLocaleString("pt-br", {
                    minimumFractionDigits: 2,
                  })
                : "00.00"}
            </TableCell>
            <TableCell align="center">
              {row.diskQuota === null || row.diskQuota === undefined
                ? "Ilimitado"
                : row.diskQuota}
            </TableCell>
            <TableCell align="center">
              <IconButton
                size="small"
                onClick={() => onSelect(row)}
                aria-label="edit"
              >
                <Pencil size={18} />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => onDelete(row)}
                aria-label="delete"
              >
                <Trash2 size={18} />
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function PlansManager() {
  const classes = useStyles();
  const toast = useToast();
  const { list, save, update, remove } = usePlans();
  const formikRef = useRef(null);

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [record, setRecord] = useState({
    name: "",
    users: 0,
    connections: 0,
    queues: 0,
    amount: 0,
    useWhatsapp: true,
    useFacebook: true,
    useInstagram: true,
    useCampaigns: true,
    useSchedules: true,
    useInternalChat: true,
    useExternalApi: true,
      useKanban: true,
      useSales: true,
      usePipeline: true,
      useOpenAi: true,
      useIntegrations: true,
      useAiTranscriber: false,
      useTextCorrector: false,
      isPublic: true,
      diskQuota: 0,
    });

  useEffect(() => {
    loadPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const planList = await list();
      setRecords(planList);
    } catch (e) {
      toast.error("Não foi possível carregar a lista de registros");
    }
    setLoading(false);
  };

  const handleSubmit = async (data) => {
    setLoading(true);
    try {
      if (data.id !== undefined) {
        await update(data);
      } else {
        await save(data);
      }
      await loadPlans();
      handleCancel();
      setFormOpen(false);
      toast.success("Operação realizada com sucesso!");
    } catch (e) {
      toast.error(
        "Não foi possível realizar a operação. Verifique se já existe uma plano com o mesmo nome ou se os campos foram preenchidos corretamente"
      );
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await remove(record.id);
      await loadPlans();
      handleCancel();
      toast.success("Operação realizada com sucesso!");
    } catch (e) {
      toast.error("Não foi possível realizar a operação");
    }
    setLoading(false);
  };

  const handleOpenDeleteDialog = (row) => {
    setRecord(row);
    setShowConfirmDialog(true);
  };

  const handleCancel = () => {
    setRecord({
      id: undefined,
      name: "",
      users: 0,
      connections: 0,
      queues: 0,
      amount: 0,
      useWhatsapp: true,
      useFacebook: true,
      useInstagram: true,
      useCampaigns: true,
      useSchedules: true,
      useInternalChat: true,
      useExternalApi: true,
      useApiDocs: false,
      useKanban: true,
      useOpenAi: true,
      useIntegrations: true,
      useAiTranscriber: false,
      isPublic: true,
      diskQuota: 0,
    });
    setFormOpen(false);
  };

  const handleSelect = (data) => {
    let useWhatsapp = data.useWhatsapp === false ? false : true;
    let useFacebook = data.useFacebook === false ? false : true;
    let useInstagram = data.useInstagram === false ? false : true;
    let useCampaigns = data.useCampaigns === false ? false : true;
    let useSchedules = data.useSchedules === false ? false : true;
    let useInternalChat = data.useInternalChat === false ? false : true;
    let useExternalApi = data.useExternalApi === false ? false : true;
    let useApiDocs = data.useApiDocs === false ? false : true;
    let useKanban = data.useKanban === false ? false : true;
    let useSales = data.useSales === false ? false : true;
    let usePipeline = data.usePipeline === false ? false : true;
    let useOpenAi = data.useOpenAi === false ? false : true;
    let useIntegrations = data.useIntegrations === false ? false : true;
    let useAiTranscriber = data.useAiTranscriber === false ? false : true;
    let useTextCorrector = data.useTextCorrector === false ? false : true;

    setRecord({
      id: data.id,
      name: data.name || "",
      users: data.users || 0,
      connections: data.connections || 0,
      queues: data.queues || 0,
      amount:
        data.amount?.toLocaleString("pt-br", { minimumFractionDigits: 2 }) || 0,
      useWhatsapp,
      useFacebook,
      useInstagram,
      useCampaigns,
      useSchedules,
      useInternalChat,
      useExternalApi,
      useApiDocs,
      useKanban,
      useSales,
      usePipeline,
      useOpenAi,
      useIntegrations,
      useAiTranscriber,
      useTextCorrector,
      isPublic: data.isPublic,
      diskQuota: data.diskQuota || 0,
    });
    setFormOpen(true);
  };

  return (
    <MainContainer>
      <MainHeader>
        <Title>Planos ({records.length})</Title>
        <MainHeaderButtonsWrapper>
          <Button
            variant="contained"
            color="primary"
            onClick={() => {
              handleCancel();
              setFormOpen(true);
            }}
            startIcon={<Plus size={18} />}
            style={{ borderRadius: 10 }}
          >
            Novo plano
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        <PlansManagerGrid
          records={records}
          onSelect={handleSelect}
          onDelete={handleOpenDeleteDialog}
        />
      </Paper>

      <StandardModal
        open={formOpen}
        onClose={handleCancel}
        maxWidth="md"
        title={record.id ? "Editar plano" : "Novo plano"}
        titleIcon={<Package />}
        useButtonSpinner
        loading={loading}
        primaryButton={{
          text: "Salvar",
          color: "primary",
          onClick: () => formikRef.current && formikRef.current.handleSubmit(),
          visible: true,
          disabled: loading,
          loading,
        }}
        secondaryButton={{
          text: "Cancelar",
          color: "default",
          onClick: handleCancel,
          visible: true,
          disabled: loading,
        }}
        tertiaryButton={{ visible: false }}
      >
        <PlanManagerForm
          initialValue={record}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={loading}
          formikRef={formikRef}
          hideFooter
        />
      </StandardModal>

      <ConfirmationModal
        title="Exclusão de Registro"
        open={showConfirmDialog}
        onClose={() => setShowConfirmDialog(false)}
        onConfirm={() => handleDelete()}
      >
        Deseja realmente excluir esse registro?
      </ConfirmationModal>
    </MainContainer>
  );
}
