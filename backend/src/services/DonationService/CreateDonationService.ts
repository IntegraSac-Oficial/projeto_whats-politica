import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Donation from "../../models/Donation";

interface Request {
  companyId: number;
  value: number;
  status?: string;
  date: string;
  paymentMethod?: string;
  donor: string;
  notes?: string;
}

const CreateDonationService = async (data: Request): Promise<Donation> => {
  const {
    companyId,
    value,
    status = "confirmada",
    date,
    paymentMethod,
    donor,
    notes
  } = data;

  const schema = Yup.object().shape({
    companyId: Yup.number().required("ERR_COMPANY_ID_REQUIRED"),
    value: Yup.number()
      .moreThan(0, "ERR_DONATION_VALUE_MUST_BE_POSITIVE")
      .required("ERR_DONATION_VALUE_REQUIRED"),
    donor: Yup.string()
      .trim()
      .min(1, "ERR_DONATION_DONOR_REQUIRED")
      .required("ERR_DONATION_DONOR_REQUIRED"),
    date: Yup.string().required("ERR_DONATION_DATE_REQUIRED"),
    status: Yup.string()
      .oneOf(["confirmada", "promessa", "cancelada"])
      .nullable(),
    paymentMethod: Yup.string().nullable(),
    notes: Yup.string().nullable()
  });

  try {
    await schema.validate(data);
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const donation = await Donation.create({
    companyId,
    value,
    status,
    date,
    paymentMethod: paymentMethod || null,
    donor,
    notes: notes || null
  });

  return donation;
};

export default CreateDonationService;
