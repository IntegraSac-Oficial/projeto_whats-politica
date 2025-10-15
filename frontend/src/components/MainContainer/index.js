import React from "react";
import { makeStyles } from "@material-ui/core/styles";
import Box from "@material-ui/core/Box";

const useStyles = makeStyles((theme) => ({
  mainContainer: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100%",
    boxSizing: "border-box",
  },
}));

const MainContainer = ({ children }) => {
  const classes = useStyles();

  return <Box className={classes.mainContainer}>{children}</Box>;
};

export default MainContainer;
