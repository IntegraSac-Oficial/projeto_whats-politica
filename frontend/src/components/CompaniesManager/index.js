import React, { useState, useEffect, useRef } from "react";
import {
  makeStyles,
  Paper,
  Grid,
  FormControl,
  InputLabel,
  MenuItem,
  TextField,
  Table,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
  IconButton,
  Select,
  Button,
} from "@material-ui/core";
import { Formik, Form, Field } from "formik";
import ButtonWithSpinner from "../ButtonWithSpinner";
import ConfirmationModal from "../ConfirmationModal";

import { Building2, Plus, Pencil, Trash2 } from "lucide-react";

import { useToast } from "../../hooks/useToast";
import useCompanies from "../../hooks/useCompanies";
import usePlans from "../../hooks/usePlans";
import { useDate } from "../../hooks/useDate";
import StandardModal from "../ui/StandardModal";
import MainContainer from "../MainContainer";
import MainHeader from "../MainHeader";
import MainHeaderButtonsWrapper from "../MainHeaderButtonsWrapper";
import Title from "../Title";

import moment from "moment";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  root: {
    width: "100%",
    padding: "2px",
  },
  mainPaper: {
    width: "100%",
    overflowY: "auto",
    borderRadius: "10px",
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
    padding: "2px",
  },
  textfield: {
    width: "100%",
  },
  textRight: {
    textAlign: "right",
  },
  buttonContainer: {
    textAlign: "right",
  },
  button: {
    borderRadius: "10px",
  },
}));

export function CompanyForm(props) {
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
  const [plans, setPlans] = useState([]);

  const [record, setRecord] = useState({
    name: "",
    email: "",
    phone: "",
    planId: "",
    status: true,
    dueDate: "",
    recurrence: "",
    password: "",
    ...initialValue,
  });

  const { list: listPlans } = usePlans();

  useEffect(() => {
    async function fetchData() {
      const list = await listPlans();
      setPlans(list);
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setRecord((prev) => {
      if (moment(initialValue).isValid()) {
        initialValue.dueDate = moment(initialValue.dueDate).format(
          "YYYY-MM-DD"
        );
      }
      return {
        ...prev,
        ...initialValue,
      };
    });
  }, [initialValue]);

  const isDefaultCompany = String(record?.id) === "1";

  const handleSubmit = async (data) => {
    if (data.dueDate === "" || moment(data.dueDate).isValid() === false) {
      data.dueDate = null;
    }
    onSubmit(data);
    setRecord({ ...initialValue, dueDate: "" });
  };

  const incrementDueDate = () => {
    const data = { ...record };
    if (data.dueDate !== "" && data.dueDate !== null) {
      switch (data.recurrence) {
        case "MENSAL":
          data.dueDate = moment(data.dueDate)
            .add(1, "month")
            .format("YYYY-MM-DD");
          break;
        case "BIMESTRAL":
          data.dueDate = moment(data.dueDate)
            .add(2, "month")
            .format("YYYY-MM-DD");
          break;
        case "TRIMESTRAL":
          data.dueDate = moment(data.dueDate)
            .add(3, "month")
            .format("YYYY-MM-DD");
          break;
        case "SEMESTRAL":
          data.dueDate = moment(data.dueDate)
            .add(6, "month")
            .format("YYYY-MM-DD");
          break;
        case "ANUAL":
          data.dueDate = moment(data.dueDate)
            .add(12, "month")
            .format("YYYY-MM-DD");
          break;
        default:
          break;
      }
    }
    setRecord(data);
  };

  return (
    <>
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
        {(values, setValues) => (
          <Form className={classes.fullWidth}>
            <Grid spacing={2} justifyContent="center" container>
              <Grid xs={12} sm={6} md={3} item className={classes.rounded}>
                <Field
                  as={TextField}
                  label={i18n.t("compaies.table.name")}
                  name="name"
                  variant="outlined"
                  className={classes.fullWidth}
                  margin="dense"
                />
              </Grid>
              <Grid xs={12} sm={6} md={3} item className={classes.rounded}>
                <Field
                  as={TextField}
                  label={i18n.t("compaies.table.email")}
                  name="email"
                  type="email"
                  variant="outlined"
                  className={classes.fullWidth}
                  margin="dense"
                  required
                  disabled={isDefaultCompany}
                />
              </Grid>
              <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
                <Field
                  as={TextField}
                  label={i18n.t("compaies.table.phone")}
                  name="phone"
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
                  <InputLabel htmlFor="plan-selection">
                    {i18n.t("compaies.table.plan")}
                  </InputLabel>
                  <Field
                    as={Select}
                    id="plan-selection"
                    label={i18n.t("compaies.table.plan")}
                    labelId="plan-selection-label"
                    name="planId"
                    margin="dense"
                    required
                  >
                    {plans.map((plan, key) => (
                      <MenuItem key={key} value={plan.id}>
                        {plan.name}
                      </MenuItem>
                    ))}
                  </Field>
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
                <FormControl
                  margin="dense"
                  variant="outlined"
                  fullWidth
                  className={classes.rounded}
                >
                  <InputLabel htmlFor="status-selection">
                    {i18n.t("compaies.table.active")}
                  </InputLabel>
                  <Field
                    as={Select}
                    id="status-selection"
                    label={i18n.t("compaies.table.active")}
                    labelId="status-selection-label"
                    name="status"
                    margin="dense"
                    disabled={isDefaultCompany}
                  >
                    <MenuItem value={true}>
                      {i18n.t("compaies.table.yes")}
                    </MenuItem>
                    <MenuItem value={false}>
                      {i18n.t("compaies.table.no")}
                    </MenuItem>
                  </Field>
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6} md={2} item className={classes.rounded}>
                <Field
                  as={TextField}
                  label={i18n.t("compaies.table.password")}
                  name="password"
                  variant="outlined"
                  className={classes.fullWidth}
                  margin="dense"
                  disabled={isDefaultCompany}
                />
              </Grid>
              <Grid xs={12} sm={6} md={3} item className={classes.rounded}>
                <Field
                  as={TextField}
                  label={i18n.t("compaies.table.document")}
                  name="document"
                  variant="outlined"
                  className={classes.fullWidth}
                  margin="dense"
                />
              </Grid>
              <Grid xs={12} sm={6} md={3} item className={classes.rounded}>
                <FormControl
                  variant="outlined"
                  fullWidth
                  className={classes.rounded}
                >
                  <Field
                    as={TextField}
                    label={i18n.t("compaies.table.dueDate")}
                    type="date"
                    name="dueDate"
                    InputLabelProps={{
                      shrink: true,
                    }}
                    variant="outlined"
                    fullWidth
                    margin="dense"
                  />
                </FormControl>
              </Grid>
              <Grid xs={12} sm={6} md={4} item className={classes.rounded}>
                <FormControl
                  margin="dense"
                  variant="outlined"
                  fullWidth
                  className={classes.rounded}
                >
                  <InputLabel htmlFor="recorrencia-selection">
                    {i18n.t("compaies.table.recurrence")}
                  </InputLabel>
                  <Field
                    as={Select}
                    label={i18n.t("compaies.table.recurrence")}
                    labelId="recorrencia-selection-label"
                    id="recurrence"
                    name="recurrence"
                    margin="dense"
                  >
                    <MenuItem value="MENSAL">
                      {i18n.t("compaies.table.monthly")}
                    </MenuItem>
                    <MenuItem value="BIMESTRAL">
                      {i18n.t("compaies.table.bimonthly")}
                    </MenuItem>
                    <MenuItem value="TRIMESTRAL">
                      {i18n.t("compaies.table.quarterly")}
                    </MenuItem>
                    <MenuItem value="SEMESTRAL">
                      {i18n.t("compaies.table.semester")}
                    </MenuItem>
                    <MenuItem value="ANUAL">
                      {i18n.t("compaies.table.yearly")}
                    </MenuItem>
                  </Field>
                </FormControl>
              </Grid>
              {!hideFooter && (
                <Grid xs={12} item>
                  <Grid justifyContent="flex-end" spacing={1} container>
                    {isDefaultCompany && (
                      <Grid xs={12} item>
                        <div
                          style={{
                            fontSize: 12,
                            color: "#f57c00",
                            padding: "4px 8px",
                          }}
                        >
                          Esta é a empresa padrão do sistema (ID 1). Alterações
                          de e-mail, senha e status são restritas.
                        </div>
                      </Grid>
                    )}
                    <Grid xs={4} md={1} item>
                      <ButtonWithSpinner
                        className={classes.fullWidth}
                        style={{ marginTop: 7 }}
                        loading={loading}
                        onClick={() => onCancel()}
                        variant="contained"
                      >
                        {i18n.t("compaies.table.clear")}
                      </ButtonWithSpinner>
                    </Grid>
                    {record.id !== undefined ? (
                      <>
                        <Grid xs={6} md={1} item>
                          <ButtonWithSpinner
                            style={{ marginTop: 7 }}
                            className={classes.fullWidth}
                            loading={loading}
                            onClick={() => onDelete(record)}
                            variant="contained"
                            color="secondary"
                            disabled={isDefaultCompany}
                          >
                            {i18n.t("compaies.table.delete")}
                          </ButtonWithSpinner>
                        </Grid>
                        <Grid xs={6} md={2} item>
                          <ButtonWithSpinner
                            style={{ marginTop: 7 }}
                            className={classes.fullWidth}
                            loading={loading}
                            onClick={() => incrementDueDate()}
                            variant="contained"
                            color="primary"
                          >
                            {i18n.t("compaies.table.dueDate")}
                          </ButtonWithSpinner>
                        </Grid>
                      </>
                    ) : null}
                    <Grid xs={6} md={1} item>
                      <ButtonWithSpinner
                        className={classes.fullWidth}
                        style={{ marginTop: 7 }}
                        loading={loading}
                        type="submit"
                        variant="contained"
                        color="primary"
                      >
                        {i18n.t("compaies.table.save")}
                      </ButtonWithSpinner>
                    </Grid>
                  </Grid>
                </Grid>
              )}
            </Grid>
          </Form>
        )}
      </Formik>
    </>
  );
}

export function CompaniesManagerGrid(props) {
  const { records, onSelect, onDelete } = props;
  const classes = useStyles();
  const { dateToClient, datetimeToClient } = useDate();

  const renderStatus = (row) => {
    return row.status === false ? "Não" : "Sim";
  };

  const renderPlan = (row) => {
    return row.planId !== null ? row.plan.name : "-";
  };

  const renderPlanValue = (row) => {
    return row.planId !== null
      ? row.plan.amount
        ? row.plan.amount.toLocaleString("pt-br", { minimumFractionDigits: 2 })
        : "00.00"
      : "-";
  };

  const rowStyle = (record) => {
    if (moment(record.dueDate).isValid()) {
      const now = moment();
      const dueDate = moment(record.dueDate);
      const diff = dueDate.diff(now, "days");
      if (diff >= 1 && diff <= 5) {
        return { backgroundColor: "rgba(255, 193, 7, 0.12)" };
      }
      if (diff <= 0) {
        return { backgroundColor: "rgba(244, 67, 54, 0.16)" };
      }
    }
    return {};
  };

  return (
    <Table
      className={classes.fullWidth}
      size="small"
      stickyHeader
      aria-label="a dense table"
    >
      <TableHead>
        <TableRow>
          <TableCell align="center">{i18n.t("compaies.table.ID")}</TableCell>
          <TableCell align="center">{i18n.t("compaies.table.name")}</TableCell>
          <TableCell align="left">{i18n.t("compaies.table.email")}</TableCell>
          <TableCell align="center">{i18n.t("compaies.table.phone")}</TableCell>
          <TableCell align="center">{i18n.t("compaies.table.plan")}</TableCell>
          <TableCell align="center">{i18n.t("compaies.table.value")}</TableCell>
          {/* <TableCell align="center">Campanhas</TableCell> */}
          <TableCell align="center">
            {i18n.t("compaies.table.active")}
          </TableCell>
          <TableCell align="center">
            {i18n.t("compaies.table.createdAt")}
          </TableCell>
          <TableCell align="center">
            {i18n.t("compaies.table.dueDate")}
          </TableCell>
          <TableCell align="center">
            {i18n.t("compaies.table.lastLogin")}
          </TableCell>
          <TableCell align="center">
            {i18n.t("compaies.table.actions")}
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {records.map((row, key) => (
          <TableRow style={rowStyle(row)} key={key}>
            <TableCell align="center">{row.id}</TableCell>
            <TableCell align="center">{row.name || "-"}</TableCell>
            <TableCell align="left" size="small">
              {row.email || "-"}
            </TableCell>
            <TableCell align="center">{row.phone || "-"}</TableCell>
            <TableCell align="center">{renderPlan(row)}</TableCell>
            <TableCell align="center">
              {i18n.t("compaies.table.money")} {renderPlanValue(row)}
            </TableCell>
            <TableCell align="center">{renderStatus(row)}</TableCell>
            <TableCell align="center">{dateToClient(row.createdAt)}</TableCell>
            <TableCell align="center">
              {dateToClient(row.dueDate)}
              <br />
              <span>{row.recurrence}</span>
            </TableCell>
            <TableCell align="center">
              {datetimeToClient(row.lastLogin)}
            </TableCell>
            <TableCell align="center">
              <IconButton
                size="small"
                onClick={() => onSelect(row)}
                aria-label="edit"
              >
                <Pencil size={18} />
              </IconButton>
              {String(row.id) !== "1" && (
                <IconButton
                  size="small"
                  onClick={() => onDelete(row)}
                  aria-label="delete"
                >
                  <Trash2 size={18} />
                </IconButton>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default function CompaniesManager() {
  const classes = useStyles();
  const { list, save, update, remove } = useCompanies();
  const toast = useToast();
  const formikRef = useRef(null);

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [record, setRecord] = useState({
    name: "",
    email: "",
    phone: "",
    planId: "",
    status: true,
    dueDate: "",
    recurrence: "",
    password: "",
    document: "",
    paymentMethod: "",
  });

  useEffect(() => {
    loadPlans();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const companyList = await list();
      setRecords(companyList);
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
        "Não foi possível realizar a operação. Verifique se já existe uma empresa com o mesmo nome ou se os campos foram preenchidos corretamente"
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
    setRecord((prev) => ({
      ...prev,
      name: "",
      email: "",
      phone: "",
      planId: "",
      status: true,
      dueDate: "",
      recurrence: "",
      password: "",
      document: "",
      paymentMethod: "",
    }));
    setFormOpen(false);
  };

  const handleSelect = (data) => {
    setRecord((prev) => ({
      ...prev,
      id: data.id,
      name: data.name || "",
      phone: data.phone || "",
      email: data.email || "",
      planId: data.planId || "",
      status: data.status === false ? false : true,
      dueDate: data.dueDate || "",
      recurrence: data.recurrence || "",
      password: "",
      document: data.document || "",
      paymentMethod: data.paymentMethod || "",
    }));
    setFormOpen(true);
  };

  return (
    <MainContainer>
      <MainHeader>
        <Title>
          {i18n.t("compaies.title")} ({records.length})
        </Title>
        <MainHeaderButtonsWrapper>
          <Button
            variant="contained"
            color="primary"
            onClick={() => {
              handleCancel();
              setFormOpen(true);
            }}
            startIcon={<Plus size={18} />}
            className={classes.button}
          >
            {i18n.t("compaies.table.new") || "Nova empresa"}
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        <CompaniesManagerGrid
          records={records}
          onSelect={handleSelect}
          onDelete={handleOpenDeleteDialog}
        />
      </Paper>

      <StandardModal
        open={formOpen}
        onClose={handleCancel}
        maxWidth="md"
        title={
          record.id
            ? i18n.t("compaies.table.edit") || "Editar empresa"
            : i18n.t("compaies.table.new") || "Nova empresa"
        }
        titleIcon={<Building2 />}
        useButtonSpinner
        loading={loading}
        primaryButton={{
          text: i18n.t("compaies.table.save"),
          color: "primary",
          onClick: () => formikRef.current && formikRef.current.handleSubmit(),
          visible: true,
          disabled: loading,
          loading,
        }}
        secondaryButton={{
          text: i18n.t("compaies.table.cancel") || "Cancelar",
          color: "default",
          onClick: handleCancel,
          visible: true,
          disabled: loading,
        }}
        tertiaryButton={{ visible: false }}
      >
        <CompanyForm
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
