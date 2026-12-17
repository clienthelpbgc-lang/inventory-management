export type ParsedSupplierRow = {
  rowNumber: number;
  companyName: string;
  contactPersonName?: string;
  email?: string;
  phone?: string;
  address?: string;
  description?: string;
  gst?: string;
  estimatedDeliveryPeriod?: number;
  paymentTerm?: string;
};
