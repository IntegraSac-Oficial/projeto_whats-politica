import React from "react";
import Skeleton from "@material-ui/lab/Skeleton";
import Paper from "@material-ui/core/Paper";
import { makeStyles } from "@material-ui/core";

const useStyles = makeStyles((theme) => ({
  content: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
    flex: 1,
    overflowY: "auto",
    padding: theme.spacing(1),
    gap: theme.spacing(1),
    ...theme.scrollbarStyles,
    backgroundColor: theme.palette.background.paper,
  },
  profileSection: {
    position: "relative",
    padding: 0,
    borderRadius: 12,
    overflow: "visible",
    backgroundColor: theme.palette.background.contrast,
    boxShadow: theme.palette.shadow.light,
    flexShrink: 0,
    border: `1px solid ${theme.palette.divider}`,
  },
  profileHeader: {
    height: "60px",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    background: theme.palette.gradients.primary,
    position: "relative",
  },
  avatarContainer: {
    display: "flex",
    justifyContent: "center",
    position: "relative",
    top: "-36px",
    marginBottom: "-22px",
  },
  profileInfo: {
    padding: theme.spacing(4.5, 1.5, 1.5, 1.5),
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  sectionContainer: {
    borderRadius: 10,
    overflow: "hidden",
    backgroundColor: theme.palette.background.contrast,
    boxShadow: theme.palette.shadow.light,
    display: "flex",
    flexDirection: "column",
    border: `1px solid ${theme.palette.divider}`,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    padding: theme.spacing(1, 1.5),
    backgroundColor: theme.palette.type === "dark" ? "rgba(0, 0, 0, 0.2)" : "rgba(0, 0, 0, 0.05)",
    borderBottom: `1px solid ${theme.palette.divider}`,
    justifyContent: "space-between",
  },
  sectionContent: {
    padding: theme.spacing(0.5),
    minHeight: 0,
    flex: 1,
  },
  skeletonItem: {
    marginBottom: theme.spacing(1),
    borderRadius: 8,
    backgroundColor: theme.palette.type === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
  },
  contactLinks: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    gap: theme.spacing(0.7),
    marginBottom: theme.spacing(1.5),
  },
  contactLink: {
    height: 36,
    borderRadius: 8,
    backgroundColor: theme.palette.type === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
  },
  buttonContainer: {
    display: "flex",
    gap: theme.spacing(1),
    marginTop: theme.spacing(0.5),
    width: "100%",
  },
  button: {
    height: 32,
    borderRadius: 8,
    backgroundColor: theme.palette.type === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
  },
  notesSection: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  extraInfoSection: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minHeight: 0,
  },
  tagsContainer: {
    flexShrink: 0,
  }
}));

const ContactDrawerSkeleton = () => {
  const classes = useStyles();

  return (
    <div className={classes.content}>
      {/* Perfil */}
      <Skeleton
        animation="wave"
        variant="rect"
        width="100%"
        height={1}
        style={{ marginBottom: 8 }}
      />

      <Paper className={classes.profileSection} elevation={0}>
        <div className={classes.profileHeader}></div>

        <div className={classes.profileInfo}>
          <div className={classes.avatarContainer}>
            <Skeleton animation="wave" variant="circle" width={72} height={72} />
          </div>

          <Skeleton animation="wave" height={24} width={150} />
          <Skeleton animation="wave" height={22} width={100} style={{ marginBottom: 12 }} />

          <div className={classes.contactLinks}>
            <Skeleton animation="wave" className={classes.contactLink} width="100%" />
            <Skeleton animation="wave" className={classes.contactLink} width="100%" />
          </div>

          <div className={classes.buttonContainer}>
            <Skeleton animation="wave" className={classes.button} width="50%" />
            <Skeleton animation="wave" className={classes.button} width="50%" />
          </div>
        </div>
      </Paper>

      {/* Tags */}
      <Paper className={classes.sectionContainer} style={{ flex: 0 }} elevation={0}>
        <div className={classes.sectionHeader}>
          <Skeleton animation="wave" height={20} width={120} />
        </div>
        <div className={classes.sectionContent} style={{ padding: 8 }}>
          <Skeleton animation="wave" height={35} width="100%" />
        </div>
      </Paper>

      {/* Notas */}
      <Paper className={`${classes.sectionContainer} ${classes.notesSection}`} elevation={0}>
        <div className={classes.sectionHeader}>
          <Skeleton animation="wave" height={20} width={100} />
          <Skeleton animation="wave" variant="circle" width={24} height={24} />
        </div>
        <div className={classes.sectionContent}>
          <Skeleton animation="wave" className={classes.skeletonItem} height={50} width="100%" />
          <Skeleton animation="wave" className={classes.skeletonItem} height={50} width="100%" />
          <Skeleton animation="wave" className={classes.skeletonItem} height={50} width="100%" />
        </div>
      </Paper>

      {/* Informações extras */}
      <Paper className={`${classes.sectionContainer} ${classes.extraInfoSection}`} elevation={0}>
        <div className={classes.sectionHeader}>
          <Skeleton animation="wave" height={20} width={120} />
        </div>
        <div className={classes.sectionContent}>
          <Skeleton animation="wave" className={classes.skeletonItem} height={80} width="100%" />
          <Skeleton animation="wave" className={classes.skeletonItem} height={80} width="100%" />
        </div>
      </Paper>
    </div>
  );
};

export default ContactDrawerSkeleton;
