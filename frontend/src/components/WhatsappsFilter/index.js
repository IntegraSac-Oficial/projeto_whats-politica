import React, { useEffect, useState } from "react";
import { makeStyles } from "@material-ui/core/styles";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import Select from "@material-ui/core/Select";
import Chip from "@material-ui/core/Chip";
import { Box } from "@material-ui/core";
import { i18n } from "../../translate/i18n";
import toastError from "../../errors/toastError";
import api from "../../services/api";
import ConnectionIcon from "../ConnectionIcon";

const useStyles = makeStyles((theme) => ({
  chips: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
  chip: {
    margin: 0,
    height: 20,
    fontSize: "0.7rem",
    backgroundColor: theme.mode === "light" ? "#eee" : "#666",
    color: theme.mode === "light" ? "#666" : "#eee",
    textShadow: "1px 1px 1px rgba(0,0,0,0.3)",
    "& .MuiChip-label": {
      padding: "0 6px",
    },
  },
  select: {
    height: 32,
    minHeight: 32,
    backgroundColor: theme.palette.background.paper,
    borderRadius: "8px",
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: "8px",
    },
    "&.MuiOutlinedInput-root": {
      fontSize: "0.8rem",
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
  },
  menuItem: {
    fontSize: "0.8rem",
    height: 32,
    minHeight: 32,
    paddingTop: 4,
    paddingBottom: 4,
  },
  inputLabel: {
    fontSize: "0.8rem",
    transform: "translate(14px, 9px) scale(1)",
    "&.MuiInputLabel-shrink": {
      transform: "translate(14px, -6px) scale(0.75)",
    },
  },
  connectionIcon: {
    display: "inline-flex",
    alignItems: "center",
    marginRight: 2,
    "& svg": {
      width: "16px",
      height: "16px",
    },
  },
}));

export function WhatsappsFilter({ onFiltered, initialWhatsapps }) {
  const classes = useStyles();
  const [whatsapps, setWhatsapps] = useState([]);
  const [selecteds, setSelecteds] = useState([]);

  useEffect(() => {
    async function fetchData() {
      await loadWhatsapps();
    }
    fetchData();
  }, []);

  useEffect(() => {
    setSelecteds([]);
    if (
      Array.isArray(initialWhatsapps) &&
      Array.isArray(whatsapps) &&
      whatsapps.length > 0
    ) {
      onChange(initialWhatsapps);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWhatsapps, whatsapps]);

  const loadWhatsapps = async () => {
    try {
      const { data } = await api.get(`/whatsapp`);
      const whatsappList = data.map((w) => ({
        id: w.id,
        name: w.name,
        channel: w.channel || "whatsapp",
      }));
      setWhatsapps(whatsappList);
    } catch (err) {
      toastError(err);
    }
  };

  const onChange = async (value) => {
    setSelecteds(value);
    onFiltered(value);
  };

  const handleChange = (e) => {
    const selectedIds = e.target.value;
    const selectedItems = whatsapps.filter((conn) =>
      selectedIds.includes(conn.id)
    );
    onChange(selectedItems);
  };

  return (
    <Box>
      <FormControl
        fullWidth
        margin="dense"
        variant="outlined"
        size="small"
        style={{ marginTop: 2, marginBottom: 2 }}
      >
        <InputLabel className={classes.inputLabel}>
          {i18n.t("tickets.search.filterConections")}
        </InputLabel>
        <Select
          multiple
          labelWidth={70}
          value={selecteds.map((item) => item.id)}
          onChange={handleChange}
          className={classes.select}
          MenuProps={{
            anchorOrigin: {
              vertical: "bottom",
              horizontal: "left",
            },
            transformOrigin: {
              vertical: "top",
              horizontal: "left",
            },
            getContentAnchorEl: null,
            PaperProps: {
              style: {
                marginTop: 4,
              },
            },
          }}
          renderValue={(selected) => {
            const displayItems = selecteds.slice(0, 1);
            const remainingCount = selecteds.length - displayItems.length;

            return (
              <div className={classes.chips}>
                {displayItems.map((conn) => (
                  <Chip
                    key={conn.id}
                    variant="outlined"
                    className={classes.chip}
                    label={
                      <span style={{ display: "flex", alignItems: "center" }}>
                        <span className={classes.connectionIcon}>
                          <ConnectionIcon connectionType={conn.channel} />
                        </span>
                        {conn.name}
                      </span>
                    }
                    size="small"
                  />
                ))}
                {remainingCount > 0 && (
                  <Chip
                    key="more"
                    variant="outlined"
                    label={`+${remainingCount}`}
                    size="small"
                    className={classes.chip}
                  />
                )}
              </div>
            );
          }}
        >
          {whatsapps.map((conn) => (
            <MenuItem
              key={conn.id}
              value={conn.id}
              className={classes.menuItem}
            >
              <span style={{ display: "flex", alignItems: "center" }}>
                <ConnectionIcon connectionType={conn.channel} />
                {conn.name}
              </span>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
