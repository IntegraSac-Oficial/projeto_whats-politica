import React, { useMemo } from "react";
import Typography from "@material-ui/core/Typography";
import { HelpOutline } from "@material-ui/icons";

import StandardModal from "../ui/StandardModal";
import { i18n } from "../../translate/i18n";

const ConfirmationModal = ({
  title,
  children,
  open,
  onClose,
  onConfirm,
  confirmDisabled = false,
  confirmLoading = false,
  confirmText,
  cancelText,
  primaryButtonProps,
  secondaryButtonProps,
}) => {
  const primaryButton = useMemo(
    () => ({
      text: confirmText || i18n.t("confirmationModal.buttons.confirm"),
      color: "primary",
      visible: true,
      disabled: confirmDisabled || confirmLoading,
      loading: confirmLoading,
      ...primaryButtonProps,
    }),
    [confirmText, confirmDisabled, confirmLoading, primaryButtonProps]
  );

  const secondaryButton = useMemo(
    () => ({
      text: cancelText || i18n.t("confirmationModal.buttons.cancel"),
      color: "secondary",
      visible: true,
      disabled: confirmLoading,
      ...secondaryButtonProps,
    }),
    [cancelText, confirmLoading, secondaryButtonProps]
  );

  return (
    <StandardModal
      title={title}
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      titleIcon={<HelpOutline />}
      primaryButton={primaryButton}
      secondaryButton={secondaryButton}
    >
      <Typography component="div" variant="body2">
        {children}
      </Typography>
    </StandardModal>
  );
};

export default ConfirmationModal;
