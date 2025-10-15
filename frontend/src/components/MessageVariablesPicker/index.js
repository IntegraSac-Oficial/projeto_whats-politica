import React from "react";
import { Chip, makeStyles, FormControl, Box } from "@material-ui/core";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  chip: {
    margin: theme.spacing(0.25),
    cursor: "pointer",
    height: 24,
    fontSize: "0.75rem",
    borderRadius: 12,
  },
  formControl: {
    width: "100%",
    marginTop: 2,
    marginBottom: 2,
  },
  outlinedContainer: {
    position: "relative",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: theme.palette.divider,
    borderRadius: 12,
    padding: theme.spacing(1, 1, 0.5),
    marginTop: theme.spacing(0.5),
    "&:hover": {
      borderColor: theme.palette.text.primary,
    },
    "&.disabled": {
      borderColor: theme.palette.action.disabled,
      backgroundColor: theme.palette.action.disabledBackground,
      cursor: "default",
    },
  },
  chipContainer: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(0.25),
    maxHeight: 100,
    overflowY: "auto",
    ...theme.scrollbarStyles,
    padding: theme.spacing(0.5, 0),
  },
  label: {
    position: "absolute",
    top: -9,
    left: 8,
    fontSize: "0.8rem",
    padding: theme.spacing(0, 0.5),
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.secondary,
  },
  labelDisabled: {
    color: theme.palette.text.disabled,
  },
}));

const MessageVariablesPicker = ({ onClick, disabled = false }) => {
  const classes = useStyles();

  const handleClick = (e, value) => {
    e.preventDefault();
    if (disabled) return;
    onClick(value);
  };

  const msgVars = [
    {
      name: i18n.t("messageVariablesPicker.vars.contactFirstName"),
      value: "{{firstName}}",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.contactName"),
      value: "{{name}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.user"),
      value: "{{userName}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.greeting"),
      value: "{{ms}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.protocolNumber"),
      value: "{{protocol}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.date"),
      value: "{{date}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.hour"),
      value: "{{hour}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.ticket_id"),
      value: "{{ticket_id}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.queue"),
      value: "{{queue}} ",
    },
    {
      name: i18n.t("messageVariablesPicker.vars.connection"),
      value: "{{connection}} ",
    },
  ];

  return (
    <FormControl className={classes.formControl}>
      <Box
        className={`${classes.outlinedContainer} ${disabled ? "disabled" : ""}`}
      >
        <span
          className={`${classes.label} ${
            disabled ? classes.labelDisabled : ""
          }`}
        >
          {i18n.t("messageVariablesPicker.label")}
        </span>
        <div className={classes.chipContainer}>
          {msgVars.map((msgVar) => (
            <Chip
              key={msgVar.value}
              onMouseDown={(e) => handleClick(e, msgVar.value)}
              label={msgVar.name}
              size="small"
              className={classes.chip}
              color="primary"
              disabled={disabled}
            />
          ))}
        </div>
      </Box>
    </FormControl>
  );
};

export default MessageVariablesPicker;
