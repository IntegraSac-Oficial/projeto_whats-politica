import React from "react";
import withWidth, { isWidthUp } from "@material-ui/core/withWidth";
import { Box, makeStyles } from "@material-ui/core";

import Tickets from "../TicketsCustom";
import TicketAdvanced from "../TicketsAdvanced";

const useStyles = makeStyles(() => ({
  mobileContainer: {
    height: "100vh",
    overflow: "hidden",
  },
}));

function TicketResponsiveContainer(props) {
  const classes = useStyles();

  if (isWidthUp("md", props.width)) {
    return <Tickets />;
  }
  return (
    <Box className={classes.mobileContainer}>
      <TicketAdvanced />
    </Box>
  );
}

export default withWidth()(TicketResponsiveContainer);
