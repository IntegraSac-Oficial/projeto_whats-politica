import React from "react";
import StandardModal from "../../ui/StandardModal";
import AiTextCorrector from "../AiTextCorrector";
import { Edit as EditIcon } from "lucide-react";

const AiTextCorrectorModal = ({ open, onClose, settings }) => {
  return (
    <StandardModal
      open={open}
      onClose={onClose}
      maxWidth="md"
      title="✏️ Configurações de Correção de Texto via IA"
      titleIcon={<EditIcon />}
      primaryButton={{
        text: "Fechar",
        onClick: onClose,
      }}
      secondaryButton={{
        text: "Cancelar",
        onClick: onClose,
        visible: false,
      }}
      showFooter={true}
    >
      <AiTextCorrector settings={settings} />
    </StandardModal>
  );
};

export default AiTextCorrectorModal;

