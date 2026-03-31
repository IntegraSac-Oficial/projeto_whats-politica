import React, { Component } from "react";
import { Box, Button, Paper, Typography } from "@material-ui/core";
import { withStyles } from "@material-ui/core/styles";
import ErrorOutlineIcon from "@material-ui/icons/ErrorOutline";
import RefreshIcon from "@material-ui/icons/Refresh";

const styles = (theme) => ({
  root: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "60vh",
    padding: theme.spacing(3),
  },
  paper: {
    padding: theme.spacing(5),
    maxWidth: 480,
    textAlign: "center",
    borderRadius: 12,
  },
  icon: {
    fontSize: 64,
    color: theme.palette.error.main,
    marginBottom: theme.spacing(2),
  },
  message: {
    marginBottom: theme.spacing(3),
  },
});

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary] Erro capturado:", error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const { classes } = this.props;

    if (this.state.hasError) {
      return (
        <Box className={classes.root}>
          <Paper elevation={3} className={classes.paper}>
            <ErrorOutlineIcon className={classes.icon} />
            <Typography variant="h5" gutterBottom>
              Algo deu errado
            </Typography>
            <Typography
              variant="body1"
              color="textSecondary"
              className={classes.message}
            >
              Ocorreu um erro inesperado ao carregar esta página. Por favor,
              tente novamente.
            </Typography>
            <Button
              variant="contained"
              color="primary"
              startIcon={<RefreshIcon />}
              onClick={this.handleRetry}
              size="large"
            >
              Tentar novamente
            </Button>
          </Paper>
        </Box>
      );
    }

    return this.props.children;
  }
}

export default withStyles(styles)(ErrorBoundary);
