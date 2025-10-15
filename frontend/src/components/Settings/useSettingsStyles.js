import { makeStyles } from "@material-ui/core";

const useSettingsStyles = makeStyles((theme) => ({
  rootLayout: {
    display: "flex",
    width: "100%",
    height: "100%",
    minHeight: 0,
  },
  sidebar: {
    display: "flex",
    flexDirection: "column",
    backgroundColor: "transparent",
    borderRight: "none",
  },
  sidebarHeader: {
    padding: theme.spacing(1.5),
    fontSize: 14,
    fontWeight: 600,
    color: theme.mode === "light" ? "#212121" : "#ffffff",
  },
  sidebarNav: {
    display: "flex",
    flexDirection: "column",
    padding: theme.spacing(0.5),
  },
  sidebarButton: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    width: "100%",
    textAlign: "left",
    background: "transparent",
    border: 0,
    padding: theme.spacing(1, 1.25),
    borderRadius: 8,
    color: theme.mode === "light" ? "#212121" : "#fff",
    cursor: "pointer",
  },
  sidebarButtonActive: {
    color: theme.palette.primary.main,
    fontWeight: 600,
  },
  sidebarIcon: {
    width: 20,
    height: 20,
    color: "inherit",
    flexShrink: 0,
  },
  sidebarLabel: {
    fontSize: 14,
    lineHeight: 1.2,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  contentArea: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
  },
  contentPaper: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    padding: theme.spacing(2),
    boxShadow:
      theme.mode === "light"
        ? "0 4px 14px 0 rgba(34,41,47,0.1)"
        : "0 4px 14px 0 rgba(0,0,0,0.3)",
    backgroundColor:
      theme.mode === "light" ? theme.palette.background.paper : "#1e1e1e",
    borderRadius: 10,
    "& h1, & h2, & h3, & h4, & h5, & h6": {
      margin: 0,
      color: theme.mode === "light" ? "#212121" : "#fff",
    },
    "& h2": { fontSize: 18, fontWeight: 700 },
    "& h3": { fontSize: 16, fontWeight: 600 },
    "& p": {
      fontSize: 14,
      color: theme.mode === "light" ? "#6e6b7b" : "#b4b7bd",
    },
    "& .MuiFormControl-root": {
      marginBottom: theme.spacing(1.5),
    },
    "& .MuiInputBase-root": {
      borderRadius: 10,
      fontSize: "0.9375rem",
    },
    "& .MuiButton-root": {
      borderRadius: 10,
      textTransform: "none",
      fontWeight: 600,
    },
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    color: theme.mode === "light" ? "#212121" : "#fff",
    marginBottom: theme.spacing(1.5),
  },
  sectionDescription: {
    fontSize: 13,
    color: theme.mode === "light" ? "#6e6b7b" : "#b4b7bd",
    marginBottom: theme.spacing(2),
  },
  tabScroll: {
    flex: 1,
    minHeight: 0,
    overflowY: "auto",
    overflowX: "hidden",
    paddingRight: theme.spacing(1),
    ...theme.scrollbarStyles,
  },
  control: {
    padding: theme.spacing(1),
  },
  fullWidth: {
    width: "100%",
  },
  textfield: {
    width: "100%",
    fontSize: "0.9375rem",
  },
}));

export default useSettingsStyles;
