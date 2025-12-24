import AppError from "../../errors/AppError";
import Help from "../../models/Help";

interface Data {
  id: number | string;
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

const UpdateService = async (data: Data): Promise<Help> => {
  const { id } = data;

  const record = await Help.findByPk(id);

  if (!record) {
    throw new AppError("ERR_NO_HELP_FOUND", 404);
  }

  await record.update(data);

  return record;
};

export default UpdateService;
