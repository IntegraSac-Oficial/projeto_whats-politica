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

  return companiesSettings;
}


