import * as Yup from "yup";
import AppError from "../../errors/AppError";
import Donation from "../../models/Donation";

interface Request {
  id: number | string;
  companyId: number | string;
  value?: number;
  status?: string;
  date?: string;
  paymentMethod?: string;
  donor?: string;
  notes?: string;
}

const UpdateDonationService = async (data: Request): Promise<Donation> => {
  const { id, companyId, value, status, date, paymentMethod, donor, notes } = data;

  const schema = Yup.object().shape({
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
    await schema.validate({ value, donor, date, status, paymentMethod, notes });
  } catch (err: any) {
    throw new AppError(err.message);
  }

  const donation = await Donation.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!donation) {
    throw new AppError("ERR_NO_DONATION_FOUND", 404);
  }

  await donation.update({
    value,
    status,
    date,
    paymentMethod: paymentMethod || null,
    donor,
    notes: notes || null
  });

  return donation;
};

export default UpdateDonationService;
