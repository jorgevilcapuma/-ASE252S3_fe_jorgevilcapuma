export interface Person {
  personId?: number;
  name: string;
  document: string;
  phoneNumber?: string | null;
  address?: string | null;
  status?: number; // 1 = activo, 0 = eliminado
}
