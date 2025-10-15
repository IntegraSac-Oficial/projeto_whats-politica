import React, { useState } from "react";
import { Card, Button } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import TicketHeaderSkeleton from "../TicketHeaderSkeleton";
import { ChevronDoubleLeftIcon } from "@heroicons/react/24/solid";
import { useHistory } from "react-router-dom";
import { TagsContainer } from "../TagsContainer";

const useStyles = makeStyles((theme) => ({
  ticketHeader: {
    display: "flex",
    background: theme.palette.total,
    flex: "none",
    height: 75,
    padding: theme.spacing(0.5, 0.5, 0, 0),
    position: "relative",
    zIndex: 1,
    overflow: "visible",
  },
  backButton: {
    minWidth: "unset",
    width: 32,
    height: 32,
    marginLeft: theme.spacing(0.5),
    marginTop: theme.spacing(0.5),
    borderRadius: 16,
    color: theme.palette.primary.main,
    [theme.breakpoints.down("xs")]: {
      marginLeft: "5px",
    },
  },
  backButtonContainer: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    paddingLeft: theme.spacing(0.5),
    paddingRight: theme.spacing(0.5),
  },
  content: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "visible",
    paddingRight: theme.spacing(1),
    position: "relative",
  },
  innerContent: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  infoContainer: {
    flex: 1,
    overflow: "visible",
  },
  tagsRow: {
    display: "flex",
    alignItems: "center",
    margin: theme.spacing(0.3, 0, 0, -4),
    overflow: "visible",
    position: "relative",
    zIndex: 10,
  },
  actionButtons: {
    display: "flex",
    alignItems: "flex-end",
    position: "absolute",
    bottom: 20,
    right: 0,
    zIndex: 20,
    [theme.breakpoints.down("sm")]: {
      bottom: 0,
    },
  },
}));

const TicketHeader = ({ loading, children, contact }) => {
  const classes = useStyles();
  const history = useHistory();
  const [selecteds, setSelecteds] = useState([]);

  const handleBack = () => {
    history.push("/tickets");
  };

  const renderContent = () => {
    if (!children) return null;

    const childArray = React.Children.toArray(children);

    return (
      <>
        <div className={classes.innerContent}>
          <div className={classes.infoContainer}>{childArray[0]}</div>
          <div className={classes.actionButtons}>{childArray[1]}</div>
        </div>
        {contact && contact.id && (
          <div className={classes.tagsRow}>
            <TagsContainer
              contact={contact}
              selecteds={selecteds}
              setSelecteds={setSelecteds}
            />
          </div>
        )}
      </>
    );
  };

  return (
    <>
      {loading ? (
        <TicketHeaderSkeleton />
      ) : (
        <Card square className={classes.ticketHeader}>
          <div className={classes.backButtonContainer}>
            <Button className={classes.backButton} onClick={handleBack}>
              <ChevronDoubleLeftIcon />
            </Button>
            <div style={{ height: "24px" }}></div>
          </div>
          <div className={classes.content}>{renderContent()}</div>
        </Card>
      )}
    </>
  );
};

export default TicketHeader;
