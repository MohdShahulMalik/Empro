export interface RecordId {
  table: string;
  key: {
    String: string;
  };
}

export interface Name {
  first_name: string;
  last_name: string;
}

export interface Employees {
  id: RecordId;
  employee_id: number;
  name: Name;
  email: string;
  role: string;
}

export interface Policies {
  id: RecordId;
  name: Name;
  employee_id: number;
  plan: string;
  status: string;
  effective_date: string;
}
