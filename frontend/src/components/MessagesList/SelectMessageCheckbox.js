import React, { useContext, useEffect, useState } from "react";
import { Checkbox, makeStyles } from "@material-ui/core";
import { ForwardMessageContext } from "../../context/ForwarMessage/ForwardMessageContext";

const useStyles = makeStyles((theme) => ({
  checkboxWrapperLeft: {
    position: "absolute",
    right: "-25px",
    top: "5px",
    transform: "none",
    zIndex: 2,
  },
  checkboxWrapperRight: {
    position: "absolute",
    left: "-25px",
    top: "5px",
    transform: "none",
    zIndex: 2,
  },
  checkbox: {
    padding: 2,
    backgroundColor: theme.palette.action.hover,
    borderRadius: "50%",
    color: theme.palette.primary.main,
    boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
    "&.Mui-checked": {
      color: theme.palette.primary.main,
    },
    "& svg": {
      width: 18,
      height: 18,
    },
  },
}));

const SelectMessageCheckbox = ({ message, position }) => {
  const classes = useStyles();
  const {
    showSelectMessageCheckbox,
    toggleMessageSelection,
    isMessageSelected,
  } = useContext(ForwardMessageContext);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (showSelectMessageCheckbox) {
      setChecked(isMessageSelected(message.id));
    } else {
      setChecked(false);
    }
  }, [showSelectMessageCheckbox, isMessageSelected, message.id]);

  const handleSelect = (e) => {
    e.stopPropagation();
    toggleMessageSelection(message);
    setChecked(!checked);
  };

  if (!showSelectMessageCheckbox) {
    return null;
  }

  return (
    <div
      className={
        position === "left"
          ? classes.checkboxWrapperLeft
          : classes.checkboxWrapperRight
      }
      onClick={(e) => e.stopPropagation()}
    >
      <Checkbox
        checked={checked}
        onChange={handleSelect}
        className={classes.checkbox}
        size="small"
        color="primary"
      />
    </div>
  );
};

export default SelectMessageCheckbox;
