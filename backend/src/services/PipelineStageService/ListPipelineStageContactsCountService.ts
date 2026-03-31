import { Sequelize } from "sequelize";
import PipelineStage from "../../models/PipelineStage";

interface Request {
  companyId: number;
}

interface StageContactCount {
  id: number;
  name: string;
  color: string;
  order: number;
  contactsCount: number;
}

const ListPipelineStageContactsCountService = async ({
  companyId
}: Request): Promise<StageContactCount[]> => {
  const stages = await PipelineStage.findAll({
    where: {
      companyId,
      status: true
    },
    attributes: [
      "id",
      "name",
      "color",
      "order",
      [
        Sequelize.literal(
          `(SELECT COUNT(*) FROM "Opportunities" WHERE "Opportunities"."stageId" = "PipelineStage"."id" AND "Opportunities"."companyId" = ${Number(companyId)})`
        ),
        "contactsCount"
      ]
    ],
    order: [["order", "ASC"]],
    raw: true
  });

  return (stages as any[]).map(stage => ({
    id: stage.id,
    name: stage.name,
    color: stage.color,
    order: stage.order,
    contactsCount: Number(stage.contactsCount) || 0
  }));
};

export default ListPipelineStageContactsCountService;
