import { isString } from 'lodash-es';

// ==============================|| TOAST ERROR HANDLER ||============================== //

const toastError = (err, enqueueSnackbar) => {
  try {
    const backendError = err?.response?.data?.error;
    const message = backendError || (isString(err) ? err : null);

    if (enqueueSnackbar) {
      if (message) {
        enqueueSnackbar(message, { variant: 'error' });
      } else {
        enqueueSnackbar('Ocorreu um erro!', { variant: 'error' });
      }
      return;
    }

    if (message) {
      console.error('toastError:', message, err);
    } else {
      console.error('toastError: An unknown error occurred', err);
    }
  } catch (e) {
    console.error('toastError handler failure:', e, err);
  }
};

export default toastError;
