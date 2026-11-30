export const COMPANY_PLAN = {
  TRIAL: "trial",
  PAID: "paid",
} as const;

export type CompanyPlan = (typeof COMPANY_PLAN)[keyof typeof COMPANY_PLAN];
