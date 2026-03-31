import AppError from "../../errors/AppError";
import Donation from "../../models/Donation";

interface Request {
  id: number | string;
  companyId: number | string;
}

const DeleteDonationService = async (data: Request): Promise<Donation> => {
  const { id, companyId } = data;

  const donation = await Donation.findOne({
    where: {
      id,
      companyId
    }
  });

  if (!donation) {
    throw new AppError("ERR_NO_DONATION_FOUND", 404);
  }

  await donation.destroy();

  return donation;
};

export default DeleteDonationService;
