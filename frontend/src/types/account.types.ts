export interface AccountRecord {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Staff" | "Customer";
  status: "Active" | "Inactive";
}

export interface CustomerAccount {
  username: string;
  email: string;
}

export type StaffAccount = CustomerAccount;
