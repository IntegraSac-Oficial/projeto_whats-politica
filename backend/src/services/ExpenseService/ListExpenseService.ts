import { Op, Sequelize } from "sequelize";
import Expense from "../../models/Expense";
import { isEmpty } from "lodash";

interface Request {
  companyId: number | string;
  searchParam?: string;
  pageNumber?: string;
  dataInicial?: string;
  dataFinal?: string;
}

interface Response {
  records: Expense[];
  count: number;
  hasMore: boolean;
}

const ListExpenseService = async ({
  companyId,
  searchParam = "",
  pageNumber = "1",
  dataInicial,
  dataFinal
}: Request): Promise<Response> => {
  let whereCondition: any = {
    companyId
  };

  if (dataInicial && dataFinal) {
    whereCondition.date = {
      [Op.between]: [dataInicial, dataFinal]
    };
  } else if (dataInicial) {
    whereCondition.date = {
      [Op.gte]: dataInicial
    };
  } else if (dataFinal) {
    whereCondition.date = {
      [Op.lte]: dataFinal
    };
  }

  if (!isEmpty(searchParam)) {
    const searchTerm = searchParam.toLowerCase().trim();
    whereCondition = {
      ...whereCondition,
      [Op.or]: [
        { supplier: { [Op.iLike]: `%${searchTerm}%` } },
        { category: { [Op.iLike]: `%${searchTerm}%` } },
        { notes: { [Op.iLike]: `%${searchTerm}%` } },
        Sequelize.literal(`CAST("Expense"."value" AS TEXT) ILIKE '%${searchTerm}%'`)
      ]
    };
  }

  const limit = 10;
  const offset = limit * (+pageNumber - 1);

  const { count, rows: records } = await Expense.findAndCountAll({
    where: whereCondition,
    limit,
    offset,
    order: [["date", "DESC"]]
  });

  const hasMore = count > offset + records.length;

  return {
    records,
    count,
    hasMore
  };
};

export default ListExpenseService;
