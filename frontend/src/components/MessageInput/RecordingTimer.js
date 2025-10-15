import { useState, useEffect } from "react";
import { Mic } from "lucide-react";
import { makeStyles } from "@material-ui/core/styles";

const useStyles = makeStyles((theme) => ({
  container: {
    display: "flex",
    alignItems: "center",
    gap: theme.spacing(1),
    padding: theme.spacing(0.5, 1.5),
    backgroundColor: theme.palette.error.main,
    color: "#fff",
    borderRadius: 20,
    fontSize: "0.875rem",
    fontWeight: 500,
  },
  micIcon: {
    color: "#fff",
    animation: "$pulse 1.5s ease-in-out infinite",
  },
  timer: {
    fontFamily: "monospace",
    fontSize: "0.875rem",
  },
  "@keyframes pulse": {
    "0%": {
      opacity: 1,
    },
    "50%": {
      opacity: 0.4,
    },
    "100%": {
      opacity: 1,
    },
  },
}));

const RecordingTimer = () => {
  const classes = useStyles();

  const initialState = {
    minutes: 0,
    seconds: 0,
  };
  const [timer, setTimer] = useState(initialState);

  useEffect(() => {
    const interval = setInterval(
      () =>
        setTimer((prevState) => {
          if (prevState.seconds === 59) {
            return { ...prevState, minutes: prevState.minutes + 1, seconds: 0 };
          }
          return { ...prevState, seconds: prevState.seconds + 1 };
        }),
      1000
    );
    return () => {
      clearInterval(interval);
    };
  }, []);

  const addZero = (n) => {
    return n < 10 ? "0" + n : n;
  };

  return (
    <div className={classes.container}>
      <Mic size={16} className={classes.micIcon} />
      <span className={classes.timer}>
        {`${addZero(timer.minutes)}:${addZero(timer.seconds)}`}
      </span>
    </div>
  );
};
export default RecordingTimer;
