import "server-only";

import { db } from "@/db";

import { companies } from "../schemas/company.schema";
import { CreateCompanyType } from "../types/company.type";
import { getInitialTrial } from "../utils/subscription";

export async function createCompany(
  data: CreateCompanyType
) {
  const [company] = await db
    .insert(companies)
    // Every new company starts on the free demo period.
    .values({ ...data, ...getInitialTrial() })
    .returning();

  return company;
}