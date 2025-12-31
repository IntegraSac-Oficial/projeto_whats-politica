import CompaniesSettings from "../../models/CompaniesSettings";
import CryptoService from "../CryptoServices/CryptoService";

interface Request {
  companiesSettings: CompaniesSettings;
}

export default async function DecryptSensitiveSettingsOnCompanySettingsService({
  companiesSettings
}: Request): Promise<CompaniesSettings> {
  const encryptor = new CryptoService();

  if (companiesSettings.aiTranscriberOpenAiApiKey) {
    companiesSettings.aiTranscriberOpenAiApiKey = encryptor.decrypt(
      companiesSettings.aiTranscriberOpenAiApiKey
    );
  }
  if (companiesSettings.aiTranscriberGroqApiKey) {
    companiesSettings.aiTranscriberGroqApiKey = encryptor.decrypt(
      companiesSettings.aiTranscriberGroqApiKey
    );
  }
  if (companiesSettings.aiTranscriberGeminiApiKey) {
    companiesSettings.aiTranscriberGeminiApiKey = encryptor.decrypt(
      companiesSettings.aiTranscriberGeminiApiKey
    );
  }

  // Text Corrector API Keys
  if (companiesSettings.textCorrectorOpenAiApiKey) {
    companiesSettings.textCorrectorOpenAiApiKey = encryptor.decrypt(
      companiesSettings.textCorrectorOpenAiApiKey
    );
  }
  if (companiesSettings.textCorrectorGroqApiKey) {
    companiesSettings.textCorrectorGroqApiKey = encryptor.decrypt(
      companiesSettings.textCorrectorGroqApiKey
    );
  }
  if (companiesSettings.textCorrectorGeminiApiKey) {
    companiesSettings.textCorrectorGeminiApiKey = encryptor.decrypt(
      companiesSettings.textCorrectorGeminiApiKey
    );
  }

  return companiesSettings;
}


