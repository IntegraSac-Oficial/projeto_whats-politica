import ShowPromptService from "./ShowPromptService";

const DeletePromptService = async (promptId: number | string, companyId: number | string): Promise<void> => {
  try {
    const prompt = await ShowPromptService({ promptId, companyId });

    if (!prompt) {
      throw new Error('Prompt not found');
    }

    await prompt.destroy();
  } catch (error) {
    throw new Error(`Error deleting prompt: ${error.message}`);
  }
};

export default DeletePromptService;
