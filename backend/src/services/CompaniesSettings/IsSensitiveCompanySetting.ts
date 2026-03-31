interface IProps {
  column: string;
}

export default function IsSensitiveCompanySetting({ column }: IProps): boolean {
  switch (column) {
    // Ai Transcriber
    case "aiTranscriberOpenAiApiKey":
      return true;
    case "aiTranscriberGroqApiKey":
      return true;
    case "aiTranscriberGeminiApiKey":
      return true;

    // Text Corrector
    case "textCorrectorOpenAiApiKey":
      return true;
    case "textCorrectorGroqApiKey":
      return true;
    case "textCorrectorGeminiApiKey":
      return true;

    // SMTP
    case "smtpPass":
      return true;

    default:
      return false;
  }
}


