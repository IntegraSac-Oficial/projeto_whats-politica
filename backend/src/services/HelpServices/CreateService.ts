import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Help from "../../models/Help";

interface Data {
  title: string;
  description?: string;
  video?: string;
  link?: string;
  tags?: string;
  helpType?: 'general' | 'contextual';
  pageKey?: string;
  imageUrl?: string;
  textContent?: string;
  textItems?: Array<any>;
  imageItems?: Array<any>;
  videoItems?: Array<any>;
  contentBlocks?: Array<any>;
}

const CreateService = async (data: Data): Promise<Help> => {
  const { title, description } = data;

  const helpSchema = Yup.object().shape({
    title: Yup.string()
      .min(3, "ERR_HELP_INVALID_NAME")
      .required("ERR_HELP_REQUIRED"),
    description: Yup.string().min(3, "ERR_HELP_INVALID_NAME")
  });

  try {
    await helpSchema.validate({ title, description });
  } catch (err) {
    throw new AppError(err.message);
  }

  const record = await Help.create(data);

  return record;
};

export default CreateService;
