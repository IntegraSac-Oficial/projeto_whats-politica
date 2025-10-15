import { useToast as useToastContext } from "../context/Toast/ToastContext";

export const useToast = () => {
  const toast = useToastContext();

  const showToast = (message, type = "info", options = {}) => {
    return (
      toast[type]?.(message, options) || toast.addToast(message, type, options)
    );
  };

  return {
    success: toast.success,
    error: toast.error,
    warning: toast.warning,
    info: toast.info,

    showToast,

    removeToast: toast.removeToast,
    removeAllToasts: toast.removeAllToasts,

    toasts: toast.toasts,
  };
};

export default useToast;
