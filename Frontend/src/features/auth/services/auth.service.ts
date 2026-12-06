import { apiClient } from "@/lib/api-client";
import { apiGet, apiPost } from "@/services/api-helpers";
import type { ApiMessageResponse, ApiResponse } from "@/types/api";
import type {
  AuthMeData,
  AuthMutationData,
  LoginPayload,
  RegisterPayload,
} from "@/types/auth";

export const authQueryKeys = {
  all: ["auth"] as const,
  me: () => [...authQueryKeys.all, "me"] as const,
};

export async function fetchCurrentSession(): Promise<AuthMeData> {
  const response = await apiGet<AuthMeData>("/me");
  return response.data;
}

export async function loginAccount(
  payload: LoginPayload,
): Promise<ApiResponse<AuthMutationData>> {
  return apiPost<AuthMutationData, LoginPayload>("/login", payload);
}

export async function registerAccount(
  payload: RegisterPayload,
): Promise<ApiResponse<AuthMutationData>> {
  return apiPost<AuthMutationData, RegisterPayload>("/register", payload);
}

export async function logoutAccount(): Promise<ApiMessageResponse> {
  const { data } = await apiClient.post<ApiMessageResponse>("/logout");
  return data;
}
