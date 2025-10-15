import {
  Chip,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
} from "@material-ui/core";
import React, { useEffect, useState } from "react";
import toastError from "../../errors/toastError";
import api from "../../services/api";
import { useToast } from "../../hooks/useToast";
import { makeStyles } from "@material-ui/core/styles";
import { i18n } from "../../translate/i18n";

const useStyles = makeStyles((theme) => ({
  formControl: {
    width: "100%",
    "& .MuiOutlinedInput-root": {
      borderRadius: 8,
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.05)"
          : "rgba(0, 0, 0, 0.02)",
      "&:hover": {
        backgroundColor:
          theme.palette.type === "dark"
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(0, 0, 0, 0.03)",
        borderColor: theme.palette.primary.main,
        boxShadow: `0 0 0 1px ${theme.palette.primary.main}20`,
      },
      "&.Mui-focused": {
        boxShadow: `0 0 0 2px ${theme.palette.primary.main}40`,
      },
    },
    "& .MuiOutlinedInput-notchedOutline": {
      borderColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.15)"
          : "rgba(0, 0, 0, 0.15)",
    },
    "& .MuiInputLabel-outlined": {
      fontSize: "0.75rem",
      transform: "translate(14px, 10px) scale(1)",
      "&.MuiInputLabel-shrink": {
        transform: "translate(14px, -6px) scale(0.75)",
      },
    },
    "& .MuiOutlinedInput-input": {
      padding: "8px 14px",
    },
  },
  select: {
    fontSize: "0.75rem",
  },
  menuPaper: {
    borderRadius: 8,
    marginTop: theme.spacing(0.5),
    boxShadow: theme.palette.shadow.medium,
  },
  menuItem: {
    borderRadius: 6,
    margin: theme.spacing(0.2),
    minHeight: "24px",
    fontSize: "0.75rem",
    padding: theme.spacing(0.5, 1),
    "&:hover": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.1)"
          : "rgba(0, 0, 0, 0.06)",
    },
    "&.Mui-selected": {
      backgroundColor:
        theme.palette.type === "dark"
          ? "rgba(255, 255, 255, 0.15)"
          : "rgba(0, 0, 0, 0.08)",
      "&:hover": {
        backgroundColor:
          theme.palette.type === "dark"
            ? "rgba(255, 255, 255, 0.2)"
            : "rgba(0, 0, 0, 0.12)",
      },
    },
  },
  chip: {
    margin: 0,
    fontWeight: 500,
    boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
    padding: 0,
    height: 18,
    fontSize: "0.65rem",
    "& .MuiChip-label": {
      padding: theme.spacing(0, 0.8),
    },
  },
  tagLabel: {
    fontWeight: 500,
    fontSize: "0.75rem",
    color: theme.palette.text.primary,
  },
}));

export function TagsKanbanContainer({ ticket }) {
  const classes = useStyles();
  const toast = useToast();

  const [tags, setTags] = useState([]);
  const [selected, setSelected] = useState("");

  useEffect(() => {
    const isMountedRef = { current: true };

    const loadTagsAndSetSelected = async () => {
      try {
        const { data } = await api.get(`/tags/list`, { params: { kanban: 1 } });
        if (isMountedRef.current) {
          setTags(data);
          if (ticket.tags && ticket.tags.length > 0) {
            setSelected(ticket.tags[0].id);
          }
        }
      } catch (err) {
        if (isMountedRef.current) {
          toastError(err);
        }
      }
    };

    loadTagsAndSetSelected();

    return () => {
      isMountedRef.current = false;
    };
  }, [ticket.tags]);

  const onChange = async (e) => {
    const value = e.target.value;
    if (ticket.tags.length > 0) {
      await api.delete(`/ticket-tags/${ticket.id}`);
    }
    if (value !== null && value !== "") {
      await api.put(`/ticket-tags/${ticket.id}/${value}`);
      toast.success("Status atualizado");
    }
    setSelected(value);
  };

  const renderSelectedValue = () => {
    const selectedTag = tags.find((tag) => tag.id === selected);
    if (!selectedTag) return null;

    return (
      <Chip
        style={{
          backgroundColor: selectedTag.color,
          color: "#FFF",
          marginRight: 1,
          fontWeight: "bold",
          borderRadius: 8,
          fontSize: "0.7rem",
          whiteSpace: "nowrap",
        }}
        label={selectedTag.name}
        size="small"
        className={classes.chip}
      />
    );
  };

  return (
    <FormControl
      variant="outlined"
      className={classes.formControl}
      size="small"
    >
      <InputLabel id="tag-kanban-id" className={classes.tagLabel}>
        {i18n.t("Etapa Kanban")}
      </InputLabel>
      <Select
        labelId="tag-kanban-id"
        value={selected}
        onChange={onChange}
        label={i18n.t("Etapa Kanban")}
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
            className: classes.menuPaper,
          },
        }}
        renderValue={renderSelectedValue}
      >
        <MenuItem value="" className={classes.menuItem}>
          <em>Nenhum</em>
        </MenuItem>
        {tags.map((tag) => (
          <MenuItem key={tag.id} value={tag.id} className={classes.menuItem}>
            <Chip
              style={{
                backgroundColor: tag.color,
                color: "#FFF",
                marginRight: 6,
                fontWeight: "bold",
              }}
              label={tag.name}
              size="small"
              className={classes.chip}
            />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
