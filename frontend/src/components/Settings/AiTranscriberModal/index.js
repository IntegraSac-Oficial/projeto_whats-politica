import React from "react";
import StandardModal from "../../ui/StandardModal";
import AiTranscriber from "../AiTranscriber";
import { Mic as MicIcon } from "lucide-react";

const AiTranscriberModal = ({ open, onClose, settings }) => {
  return (
    <StandardModal
      open={open}
      onClose={onClose}
      maxWidth="md"
      title="🎤 Configurações de Transcrição de Áudio via IA"
      titleIcon={<MicIcon />}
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
      <AiTranscriber settings={settings} />
    </StandardModal>
  );
};

export default AiTranscriberModal;

