import React, { useEffect, useState } from "react";
import { makeStyles } from "@material-ui/core/styles";
import InputLabel from "@material-ui/core/InputLabel";
import MenuItem from "@material-ui/core/MenuItem";
import FormControl from "@material-ui/core/FormControl";
import Select from "@material-ui/core/Select";
import Chip from "@material-ui/core/Chip";
import { Box } from "@material-ui/core";
import toastError from "../../errors/toastError";
import api from "../../services/api";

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
    color: "#FFF",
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
  selectDefault: {
    backgroundColor: theme.palette.background.paper,
    borderRadius: "8px",
    "& .MuiOutlinedInput-notchedOutline": {
      borderRadius: "8px",
    },
    "&.MuiOutlinedInput-root": {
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
  tagColor: {
    display: "inline-block",
    width: 14,
    height: 14,
    borderRadius: 4,
    marginRight: 8,
  },
}));

export function TagsFilter({
  onFiltered,
  size = "small",
  margin = "dense",
  compact = true,
}) {
  const classes = useStyles();
  const [tags, setTags] = useState([]);
  const [selecteds, setSelecteds] = useState([]);

  useEffect(() => {
    async function fetchData() {
      await loadTags();
    }
    fetchData();
  }, []);

  const loadTags = async () => {
    try {
      const { data } = await api.get(`/tags/list`);
      setTags(data);
    } catch (err) {
      toastError(err);
    }
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setSelecteds(value);
    onFiltered(value);
  };

  return (
    <Box>
      <FormControl
        fullWidth
        margin={margin}
        variant="outlined"
        size={size}
        style={{ marginTop: 2, marginBottom: 2 }}
      >
        <InputLabel className={classes.inputLabel}>Filtro por Tags</InputLabel>
        <Select
          multiple
          labelWidth={80}
          value={selecteds}
          onChange={handleChange}
          className={compact ? classes.select : classes.selectDefault}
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
            const displayItems = selected.slice(0, 1);
            const remainingCount = selected.length - displayItems.length;

            return (
              <div className={classes.chips}>
                {displayItems.map((tag) => (
                  <Chip
                    key={tag.id}
                    style={{ backgroundColor: tag.color || "#666" }}
                    variant="outlined"
                    label={tag.name}
                    size="small"
                    className={classes.chip}
                  />
                ))}
                {remainingCount > 0 && (
                  <Chip
                    key="more"
                    variant="outlined"
                    label={`+${remainingCount}`}
                    size="small"
                    className={classes.chip}
                    style={{ backgroundColor: "#666" }}
                  />
                )}
              </div>
            );
          }}
        >
          {tags.map((tag) => (
            <MenuItem key={tag.id} value={tag} className={classes.menuItem}>
              <div style={{ display: "flex", alignItems: "center" }}>
                <div
                  className={classes.tagColor}
                  style={{ backgroundColor: tag.color || "#666" }}
                />
                {tag.name}
              </div>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
