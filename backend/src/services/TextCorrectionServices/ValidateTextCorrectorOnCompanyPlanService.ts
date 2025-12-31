import Company from "../../models/Company";
import Plan from "../../models/Plan";

export default async function ValidateTextCorrectorOnCompanyPlanService({
  companyId
}: {
  companyId: number;
}): Promise<boolean> {
  const company = await Company.findByPk(companyId);

  if (!company) {
    throw new Error("Company not found");
  }

  const plan = await Plan.findByPk(company.planId);

  if (!plan) {
    throw new Error("Plan not found");
  }

  return plan.useTextCorrector || false;
}

