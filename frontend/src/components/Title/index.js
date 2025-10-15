import React from "react";
import Typography from "@material-ui/core/Typography";
import { makeStyles } from "@material-ui/core/styles";
import { alpha } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  chipTitle: {
    backgroundColor: alpha(theme.palette.primary.main, 0.1),
    padding: theme.spacing(0.5, 1),
    marginLeft: theme.spacing(0.5),
    borderRadius: 12,
    display: "inline-block",
  }
}));

export default function Title(props) {
  const classes = useStyles();

  return (
    <Typography
      variant="h5"
      color="primary"
      gutterBottom
      className={classes.chipTitle}
    >
      {props.children}
    </Typography>
  );
}
