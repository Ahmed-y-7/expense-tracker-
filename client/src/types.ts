export type TxType = "income" | "expense";

export interface Category {
  id: number;
  name: string;
  type: TxType;
}

export interface Transaction {
  id: number;
  type: TxType;
  amount: number | string; // pg returns NUMERIC as a string
  description: string | null;
  occurred_on: string; // "YYYY-MM-DD"
  category_id: number | null;
  category_name: string | null;
}
