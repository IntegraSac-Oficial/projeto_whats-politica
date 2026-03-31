import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Expense from "../../models/Expense";

interface Request {
  companyId: number;
  value: number;
  status?: string;
  date: string;
  category?: string;
  supplier: string;
  notes?: string;
}

const CreateExpenseService = async (data: Request): Promise<Expense> => {
  const {
    companyId,
    value,
    status = "pendente",
    date,
    category,
    supplier,
    notes
  } = data;

  const schema = Yup.object().shape({
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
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
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const expense = await Expense.create({
    companyId,
    value,
    status,
    date,
    category: category || null,
    supplier,
    notes: notes || null
  });

  return expense;
};

export default CreateExpenseService;
