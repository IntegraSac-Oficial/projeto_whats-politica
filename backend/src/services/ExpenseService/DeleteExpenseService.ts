import AppError from "../../errors/AppError";
import Expense from "../../models/Expense";

interface Request {
  id: number | string;
  companyId: number | string;
}

const DeleteExpenseService = async (data: Request): Promise<Expense> => {
  const { id, companyId } = data;

  const expense = await Expense.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!expense) {
    throw new AppError("ERR_NO_EXPENSE_FOUND", 404);
  }

  await expense.destroy();

  return expense;
};

export default DeleteExpenseService;
