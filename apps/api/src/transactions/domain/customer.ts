export interface Customer {
  fullName: string;
  email: string;
  /** With country code. */
  phoneNumber: string;
  legalIdType?: string;
  legalId?: string;
}
