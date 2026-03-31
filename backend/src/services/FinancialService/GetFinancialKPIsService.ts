import { Op, fn, col } from "sequelize";
import Donation from "../../models/Donation";
import Expense from "../../models/Expense";

interface Request {
  companyId: number | string;
  dataInicial: string;
  dataFinal: string;
}

interface Response {
  totalDonations: number;
  totalExpenses: number;
  netBalance: number;
  totalPromises: number;
}

const GetFinancialKPIsService = async ({
  companyId,
  dataInicial,
  dataFinal
}: Request): Promise<Response> => {
  const dateFilter = {
    [Op.between]: [dataInicial, dataFinal] as [string, string]
  };

  const [donationsResult, expensesResult, promisesResult] = await Promise.all([
    Donation.findOne({
      attributes: [[fn("SUM", col("value")), "total"]],
      where: {
        companyId,
        status: "confirmada",
        date: dateFilter
      },
      raw: true
    }),
    Expense.findOne({
      attributes: [[fn("SUM", col("value")), "total"]],
      where: {
        companyId,
        status: "paga",
        date: dateFilter
      },
      raw: true
    }),
    Donation.findOne({
      attributes: [[fn("SUM", col("value")), "total"]],
      where: {
        companyId,
        status: "promessa",
        date: dateFilter
      },
      raw: true
    })
  ]);

  const totalDonations = Number((donationsResult as any)?.total) || 0;
  const totalExpenses = Number((expensesResult as any)?.total) || 0;
  const totalPromises = Number((promisesResult as any)?.total) || 0;
  const netBalance = totalDonations - totalExpenses;

  return {
    totalDonations,
    totalExpenses,
    netBalance,
    totalPromises
  };
};

export default GetFinancialKPIsService;
