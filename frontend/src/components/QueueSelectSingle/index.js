import React, { useEffect, useState } from "react";
import { Field } from "formik";
import { makeStyles } from "@material-ui/core/styles";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import Select from "@material-ui/core/Select";
import toastError from "../../errors/toastError";
import api from "../../services/api";
import { i18n } from "../../translate/i18n";
import Typography from "@material-ui/core/Typography";

const useStyles = makeStyles(theme => ({
  formControl: {
    margin: theme.spacing(1),
    minWidth: 120,
  },
  queueLabel: {
    fontSize: "0.9rem",
  }
}));

const QueueSelectSingle = ({
  selectedQueueIds = [],
  onChange,
  label = i18n.t("queueSelect.inputLabel")
}) => {
  const classes = useStyles();
  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState(selectedQueueIds[0] || "");

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/queue");
        setQueues(data);
      } catch (err) {
        toastError(`QUEUESELETSINGLE >>> ${err}`);
      }
    })();
  }, []);

  useEffect(() => {
    if (selectedQueueIds.length > 0) {
      setSelectedQueue(selectedQueueIds[0]);
    } else {
      setSelectedQueue("");
    }
  }, [selectedQueueIds]);

  const handleChange = (event) => {
    const value = event.target.value;
    setSelectedQueue(value);

    if (onChange) {
      onChange(value ? [value] : []);
    }
  };

  return (
    <div style={{ marginTop: 6 }}>
      <FormControl
        variant="outlined"
        className={classes.FormControl}
        margin="dense"
        fullWidth
      >
        <Typography className={classes.queueLabel}>
          {label}
        </Typography>
        {onChange ? (
          <Select
            value={selectedQueue}
            onChange={handleChange}
            fullWidth
            variant="outlined"
            displayEmpty
            style={{ borderRadius: 12 }}
          >
            <MenuItem value="">
              <em>{i18n.t("queueSelect.withoutQueue")}</em>
            </MenuItem>
            {queues.map(queue => (
              <MenuItem key={queue.id} value={queue.id}>
                {queue.name}
              </MenuItem>
            ))}
          </Select>
        ) : (
          <Field
            as={Select}
            name="queueId"
            fullWidth
            variant="outlined"
          >
            <MenuItem value="">
              <em>{i18n.t("queueSelect.withoutQueue")}</em>
            </MenuItem>
            {queues.map(queue => (
              <MenuItem key={queue.id} value={queue.id}>
                {queue.name}
              </MenuItem>
            ))}
          </Field>
        )}
      </FormControl>
    </div>
  );
};

export default QueueSelectSingle;
