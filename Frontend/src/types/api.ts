export interface ApiResponse<T = undefined> {
  status: "success" | "fail" | "error";
  message?: string;
  data: T;
}

export interface ApiMessageResponse {
  status: "success" | "fail" | "error";
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface ApiErrorPayload {
  status?: "fail" | "error";
  message?: string;
  code?: string;
  errors?: Record<string, string[] | string> | Array<{ field?: string; message: string }>;
}
