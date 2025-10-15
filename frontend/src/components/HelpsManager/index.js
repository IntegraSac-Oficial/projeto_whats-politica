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
  Paper,
  Button,
  Chip,
} from "@material-ui/core";
import Autocomplete from "@material-ui/lab/Autocomplete";
import { Formik, Form, Field } from "formik";
import ButtonWithSpinner from "../ButtonWithSpinner";
import ConfirmationModal from "../ConfirmationModal";

import { Plus, Pencil, Trash2, HelpCircle } from "lucide-react";

import { useToast } from "../../hooks/useToast";
import useHelps from "../../hooks/useHelps";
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

export function HelpManagerForm(props) {
  const {
    onSubmit,
    onDelete,
    onCancel,
    initialValue,
    loading,
    formikRef,
    hideFooter,
    tagOptions = [],
  } = props;
  const classes = useStyles();

  const [record, setRecord] = useState(initialValue);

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
      {({ values, setFieldValue }) => (
        <Form className={classes.fullWidth}>
          <Grid spacing={2} justifyContent="center" container>
            <Grid xs={12} sm={6} md={4} item className={classes.rounded}>
              <Field
                as={TextField}
                label="Título"
                name="title"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
              />
            </Grid>
            <Grid xs={12} sm={6} md={4} item className={classes.rounded}>
              <Field
                as={TextField}
                label={i18n.t("helps.settings.codeVideo")}
                name="video"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
              />
            </Grid>
            <Grid xs={12} sm={12} md={8} item className={classes.rounded}>
              <Field
                as={TextField}
                label={i18n.t("helps.settings.description")}
                name="description"
                variant="outlined"
                className={classes.fullWidth}
                margin="dense"
                multiline
                rows={3}
              />
            </Grid>
            <Grid xs={12} sm={12} md={8} item className={classes.rounded}>
              <Autocomplete
                multiple
                freeSolo
                options={tagOptions}
                value={(values.tags || "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)}
                onChange={(e, newValue) =>
                  setFieldValue("tags", (newValue || []).join(", "))
                }
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      variant="default"
                      color="default"
                      label={option}
                      size="small"
                      {...getTagProps({ index })}
                    />
                  ))
                }
                renderInput={(params) => (
                  <TextField
                    {...params}
                    variant="outlined"
                    margin="dense"
                    label="Tags"
                    placeholder="Digite e pressione Enter"
                    className={classes.fullWidth}
                  />
                )}
              />
            </Grid>
            {!hideFooter && (
              <Grid xs={12} item>
                <Grid spacing={2} justifyContent="flex-end" container>
                  <Grid sm={3} md={2} item>
                    <ButtonWithSpinner
                      className={classes.fullWidth}
                      loading={loading}
                      onClick={() => onCancel()}
                      variant="contained"
                    >
                      {i18n.t("helps.settings.clear")}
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
                        {i18n.t("helps.settings.delete")}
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
                      {i18n.t("helps.settings.save")}
                    </ButtonWithSpinner>
                  </Grid>
                </Grid>
              </Grid>
            )}
          </Grid>
        </Form>
      )}
    </Formik>
  );
}

export function HelpsManagerGrid(props) {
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
          <TableCell align="center">{i18n.t("helps.table.ID")}</TableCell>
          <TableCell align="left">{i18n.t("helps.table.title")}</TableCell>
          <TableCell align="left">
            {i18n.t("helps.table.description")}
          </TableCell>
          <TableCell align="left">{i18n.t("helps.table.video")}</TableCell>
          <TableCell align="center">{i18n.t("helps.table.actions")}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {records.map((row) => (
          <TableRow key={row.id}>
            <TableCell align="center">{row.id}</TableCell>
            <TableCell align="left">{row.title || "-"}</TableCell>
            <TableCell align="left">{row.description || "-"}</TableCell>
            <TableCell align="left">{row.video || "-"}</TableCell>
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

export default function HelpsManager() {
  const classes = useStyles();
  const { list, save, update, remove } = useHelps();
  const toast = useToast();
  const formikRef = useRef(null);

  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);
  const [record, setRecord] = useState({
    title: "",
    description: "",
    video: "",
    tags: "",
  });

  useEffect(() => {
    async function fetchData() {
      await loadHelps();
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadHelps = async () => {
    setLoading(true);
    try {
      const helpList = await list();
      setRecords(helpList);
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
      await loadHelps();
      handleCancel();
      setFormOpen(false);
      toast.success("Operação realizada com sucesso!");
    } catch (e) {
      toast.error(
        "Não foi possível realizar a operação. Verifique se já existe uma helpo com o mesmo nome ou se os campos foram preenchidos corretamente"
      );
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await remove(record.id);
      await loadHelps();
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
      title: "",
      description: "",
      video: "",
      tags: "",
    });
    setFormOpen(false);
  };

  const handleSelect = (data) => {
    setRecord({
      id: data.id,
      title: data.title || "",
      description: data.description || "",
      video: data.video || "",
      tags: data.tags || "",
    });
    setFormOpen(true);
  };

  return (
    <MainContainer>
      <MainHeader>
        <Title>
          {i18n.t("helps.title")} ({records.length})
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
            style={{ borderRadius: 10 }}
          >
            {i18n.t("helps.new")}
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>
      <Paper className={classes.mainPaper} variant="outlined">
        <HelpsManagerGrid
          records={records}
          onSelect={handleSelect}
          onDelete={handleOpenDeleteDialog}
        />
      </Paper>

      <StandardModal
        open={formOpen}
        onClose={handleCancel}
        maxWidth="md"
        title={record.id ? i18n.t("helps.edit") : i18n.t("helps.new")}
        titleIcon={<HelpCircle />}
        useButtonSpinner
        loading={loading}
        primaryButton={{
          text: i18n.t("helps.buttons.save"),
          color: "primary",
          onClick: () => formikRef.current && formikRef.current.handleSubmit(),
          visible: true,
          disabled: loading,
          loading,
        }}
        secondaryButton={{
          text: i18n.t("helps.buttons.cancel"),
          color: "default",
          onClick: handleCancel,
          visible: true,
          disabled: loading,
        }}
        tertiaryButton={{ visible: false }}
      >
        <HelpManagerForm
          initialValue={record}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
          loading={loading}
          formikRef={formikRef}
          hideFooter
          tagOptions={[
            ...new Set(
              (records || [])
                .map((r) => r.tags || "")
                .flatMap((t) => t.split(","))
                .map((s) => s.trim())
                .filter(Boolean)
            ),
          ]}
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
