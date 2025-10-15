import React, { useState, useEffect, useContext } from "react";

import * as Yup from "yup";
import { Formik, Form, Field } from "formik";
import { useToast } from "../../hooks/useToast";

import { makeStyles } from "@material-ui/core/styles";
import { green } from "@material-ui/core/colors";
import {
  TextField,
  DialogContent,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Grid,
  Typography,
} from "@material-ui/core";
import { Colorize, LocalOffer as TagIcon } from "@material-ui/icons";
import ColorBoxModal from "../ColorBoxModal";

import { i18n } from "../../translate/i18n";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";
import StandardModal from "../ui/StandardModal";

const useStyles = makeStyles((theme) => ({
  root: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    overflow: "auto",
    ...theme.scrollbarStyles,
  },
  formContainer: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
    overflow: "hidden",
  },
  formControl: {
    marginBottom: theme.spacing(0.5),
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
      padding: "8px 14px",
    },
    "& .MuiInputLabel-outlined": {
      transform: "translate(14px, 10px) scale(1)",
    },
    "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  select: {
    "& .MuiOutlinedInput-root": {
      borderRadius: 12,
      height: 36,
      minHeight: 36,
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
    "& .MuiSelect-select": {
      paddingTop: 5,
      paddingBottom: 5,
      fontSize: "0.8rem",
    },
    "& .MuiFormLabel-root": {
      fontSize: "0.8rem",
      transform: "translate(14px, 10px) scale(1)",
      "&.MuiInputLabel-shrink": {
        transform: "translate(14px, -6px) scale(0.75)",
      },
    },
  },
  sectionTitle: {
    fontWeight: 600,
    fontSize: "0.95rem",
    marginTop: theme.spacing(0.25),
    marginBottom: theme.spacing(0.25),
    color: theme.palette.text.primary,
    display: "flex",
    alignItems: "center",
    "& svg": {
      marginRight: theme.spacing(0.5),
      fontSize: "1.1rem",
      color: theme.palette.primary.main,
    },
  },
  btnWrapper: {
    position: "relative",
  },
  buttonProgress: {
    color: green[500],
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -12,
    marginLeft: -12,
  },
  addButton: {
    borderRadius: 8,
    padding: theme.spacing(0.2, 1.5),
    fontSize: "0.85rem",
    fontWeight: 500,
    textTransform: "none",
    boxShadow: "none",
    minWidth: 72,
  },
  colorPicker: {
    margin: "10px auto 0",
    width: "100%",
    maxWidth: 300,
  },
  colorAdorment: {
    width: 20,
    height: 20,
    borderRadius: 4,
  },
  dialogActions: {
    padding: theme.spacing(0.5, 1),
  },
  gridContainer: {
    marginTop: theme.spacing(0.25),
  },
  gridSpacing: {
    marginBottom: theme.spacing(0),
  },
}));

const TagSchema = Yup.object().shape({
  name: Yup.string().min(3, "Mensagem muito curta").required("Obrigatório"),
});

const TagModal = ({ open, onClose, tagId, kanban }) => {
  const classes = useStyles();

  const toast = useToast();
  const { user } = useContext(AuthContext);
  const [colorPickerModalOpen, setColorPickerModalOpen] = useState(false);
  const [lanes, setLanes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedLane, setSelectedLane] = useState([]);
  const [selectedRollbackLane, setSelectedRollbackLane] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialState = {
    name: "",
    color: getRandomHexColor(),
    kanban: kanban,
    timeLane: 0,
    nextLaneId: 0,
    greetingMessageLane: "",
    rollbackLaneId: 0,
  };

  const [tag, setTag] = useState(initialState);

  useEffect(() => {
    setLoading(true);
    const delayDebounceFn = setTimeout(() => {
      const fetchTags = async () => {
        try {
          const { data } = await api.get("/tags/", {
            params: { kanban: 1, tagId },
          });
          setLanes(data.tags);
          setLoading(false);
        } catch (err) {
          setLoading(false);
          toastError(err);
        }
      };
      fetchTags();
    }, 500);
    return () => clearTimeout(delayDebounceFn);
  }, []);

  useEffect(() => {
    try {
      (async () => {
        if (!tagId) return;

        const { data } = await api.get(`/tags/${tagId}`);
        setTag((prevState) => {
          return { ...prevState, ...data };
        });
        if (data.nextLaneId) {
          setSelectedLane(data.nextLaneId);
        }
        if (data.rollbackLaneId) {
          setSelectedRollbackLane(data.rollbackLaneId);
        }
      })();
    } catch (err) {
      toastError(err);
    }
  }, [tagId, open]);

  const handleClose = () => {
    setTag(initialState);
    setColorPickerModalOpen(false);
    onClose();
  };

  const handleSaveTag = async (values) => {
    setIsSubmitting(true);

    if (!values.name) {
      toast.error(i18n.t("tagModal.nameRequired"));
      setIsSubmitting(false);
      return;
    }

    const tagData = {
      ...values,
      userId: user?.id,
      kanban: kanban,
      nextLaneId: selectedLane || null,
      rollbackLaneId: selectedRollbackLane || null,
    };

    try {
      if (tagId) {
        await api.put(`/tags/${tagId}`, tagData);
      } else {
        await api.post("/tags", tagData);
      }
      toast.success(
        kanban === 0
          ? `${i18n.t("tagModal.success")}`
          : `${i18n.t("tagModal.successKanban")}`
      );
      handleClose();
    } catch (err) {
      toastError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  function getRandomHexColor() {
    const red = Math.floor(Math.random() * 256);
    const green = Math.floor(Math.random() * 256);
    const blue = Math.floor(Math.random() * 256);
    const hexColor = `#${red.toString(16).padStart(2, "0")}${green
      .toString(16)
      .padStart(2, "0")}${blue.toString(16).padStart(2, "0")}`;
    return hexColor;
  }

  const renderFormContent = ({ touched, errors, values, setFieldValue }) => (
    <DialogContent className={classes.formContainer}>
      <Grid container spacing={1} className={classes.gridContainer}>
        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            label={i18n.t("tagModal.form.name")}
            name="name"
            error={touched.name && Boolean(errors.name)}
            helperText={touched.name && errors.name}
            variant="outlined"
            className={classes.textField}
            margin="dense"
            fullWidth
            size="small"
          />
        </Grid>
        <Grid item xs={12} className={classes.gridSpacing}>
          <Field
            as={TextField}
            fullWidth
            label={i18n.t("tagModal.form.color")}
            name="color"
            autoFocus
            id="color"
            size="small"
            className={classes.textField}
            error={touched.color && Boolean(errors.color)}
            helperText={touched.color && errors.color}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <div
                    style={{ backgroundColor: values.color }}
                    className={classes.colorAdorment}
                  ></div>
                </InputAdornment>
              ),
              endAdornment: (
                <IconButton
                  size="small"
                  color="default"
                  onClick={() => setColorPickerModalOpen(!colorPickerModalOpen)}
                >
                  <Colorize />
                </IconButton>
              ),
            }}
            variant="outlined"
            margin="dense"
          />

          {colorPickerModalOpen && (
            <ColorBoxModal
              open={colorPickerModalOpen}
              currentColor={values.color || tag.color}
              onChange={(val) => {
                setFieldValue("color", `#${val.hex}`);
              }}
              handleClose={() => setColorPickerModalOpen(false)}
            />
          )}
        </Grid>

        {kanban === 1 && (
          <>
            <Grid item xs={12}>
              <Typography className={classes.sectionTitle} variant="subtitle1">
                <TagIcon fontSize="small" />
                {i18n.t("tagModal.form.kanbanSettings")}
              </Typography>
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("tagModal.form.timeLane")}
                name="timeLane"
                error={touched.timeLane && Boolean(errors.timeLane)}
                helperText={touched.timeLane && errors.timeLane}
                variant="outlined"
                className={classes.textField}
                margin="dense"
                type="number"
                size="small"
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={6} className={classes.gridSpacing}>
              <FormControl
                variant="outlined"
                margin="dense"
                fullWidth
                size="small"
                className={classes.select}
              >
                <InputLabel id="nextlane-selection-label">
                  {i18n.t("tagModal.form.nextLaneId")}
                </InputLabel>
                <Select
                  label={i18n.t("tagModal.form.nextLaneId")}
                  labelId="nextlane-selection-label"
                  id="nextLaneId"
                  name="nextLaneId"
                  value={selectedLane || ""}
                  onChange={(e) => setSelectedLane(e.target.value || null)}
                >
                  <MenuItem value="">&nbsp;</MenuItem>
                  {lanes &&
                    lanes.map((lane) => (
                      <MenuItem key={lane.id} value={lane.id}>
                        {lane.name}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <Field
                as={TextField}
                label={i18n.t("tagModal.form.greetingMessageLane")}
                name="greetingMessageLane"
                rows={3}
                multiline
                size="small"
                error={
                  touched.greetingMessageLane &&
                  Boolean(errors.greetingMessageLane)
                }
                helperText={
                  touched.greetingMessageLane && errors.greetingMessageLane
                }
                variant="outlined"
                className={classes.textField}
                margin="dense"
                fullWidth
              />
            </Grid>
            <Grid item xs={12} className={classes.gridSpacing}>
              <FormControl
                variant="outlined"
                margin="dense"
                fullWidth
                size="small"
                className={classes.select}
              >
                <InputLabel id="rollback-selection-label">
                  {i18n.t("tagModal.form.rollbackLaneId")}
                </InputLabel>
                <Select
                  label={i18n.t("tagModal.form.rollbackLaneId")}
                  labelId="rollback-selection-label"
                  id="rollbackLaneId"
                  name="rollbackLaneId"
                  value={selectedRollbackLane || ""}
                  onChange={(e) =>
                    setSelectedRollbackLane(e.target.value || null)
                  }
                >
                  <MenuItem value="">&nbsp;</MenuItem>
                  {lanes &&
                    lanes.map((lane) => (
                      <MenuItem key={lane.id} value={lane.id}>
                        {lane.name}
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </Grid>
          </>
        )}
      </Grid>
    </DialogContent>
  );

  return (
    <div className={classes.root}>
      <Formik
        initialValues={tag}
        enableReinitialize={true}
        validationSchema={TagSchema}
        onSubmit={(values, actions) => {
          handleSaveTag(values);
          actions.setSubmitting(false);
        }}
      >
        {(formikProps) => {
          const { values, touched, errors, handleSubmit, setFieldValue } =
            formikProps;

          return (
            <Form className={classes.root}>
              <StandardModal
                open={open}
                onClose={handleClose}
                title={
                  tagId
                    ? kanban === 0
                      ? `${i18n.t("tagModal.title.edit")}`
                      : `${i18n.t("tagModal.title.editKanban")}`
                    : kanban === 0
                    ? `${i18n.t("tagModal.title.add")}`
                    : `${i18n.t("tagModal.title.addKanban")}`
                }
                maxWidth="sm"
                titleIcon={<TagIcon />}
                showFooter={true}
                primaryButton={{
                  text: tagId
                    ? `${i18n.t("tagModal.buttons.okEdit")}`
                    : `${i18n.t("tagModal.buttons.okAdd")}`,
                  color: "primary",
                  onClick: () => handleSubmit(),
                  disabled: isSubmitting,
                  loading: isSubmitting,
                }}
                secondaryButton={{
                  text: i18n.t("tagModal.buttons.cancel"),
                  color: "secondary",
                  onClick: handleClose,
                  disabled: isSubmitting,
                }}
              >
                {renderFormContent({ touched, errors, values, setFieldValue })}
              </StandardModal>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
};

export default TagModal;
