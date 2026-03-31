import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Expense from "../../models/Expense";

interface Request {
  id: number | string;
  companyId: number | string;
  value?: number;
  status?: string;
  date?: string;
  category?: string;
  supplier?: string;
  notes?: string;
}

const UpdateExpenseService = async (data: Request): Promise<Expense> => {
  const { id, companyId, value, status, date, category, supplier, notes } = data;

  const schema = Yup.object().shape({
    value: Yup.number()
      .moreThan(0, "ERR_EXPENSE_VALUE_MUST_BE_POSITIVE")
      .required("ERR_EXPENSE_VALUE_REQUIRED"),
    supplier: Yup.string()
      .trim()
      .min(1, "ERR_EXPENSE_SUPPLIER_REQUIRED")
      .required("ERR_EXPENSE_SUPPLIER_REQUIRED"),
    date: Yup.string().required("ERR_EXPENSE_DATE_REQUIRED"),
    status: Yup.string()
      .oneOf(["paga", "pendente", "cancelada"])
      .nullable(),
    category: Yup.string().nullable(),
    notes: Yup.string().nullable()
  });

  try {
    await schema.validate({ value, supplier, date, status, category, notes });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const expense = await Expense.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!expense) {
    throw new AppError("ERR_NO_EXPENSE_FOUND", 404);
  }

  await expense.update({
    value,
    status,
    date,
    category: category || null,
    supplier,
    notes: notes || null
  });

  return expense;
};

export default UpdateExpenseService;
