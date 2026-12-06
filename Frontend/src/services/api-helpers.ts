import type { AxiosRequestConfig } from "axios";
import { apiClient } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";

export async function apiGet<T>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<ApiResponse<T>> {
  const { data } = await apiClient.get<ApiResponse<T>>(url, config);
  return data;
}

export async function apiPost<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig,
): Promise<ApiResponse<TResponse>> {
  const { data } = await apiClient.post<ApiResponse<TResponse>>(url, payload, config);
  return data;
}

export async function apiPut<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig,
): Promise<ApiResponse<TResponse>> {
  const { data } = await apiClient.put<ApiResponse<TResponse>>(url, payload, config);
  return data;
}

export async function apiPatch<TResponse, TPayload = unknown>(
  url: string,
  payload?: TPayload,
  config?: AxiosRequestConfig,
): Promise<ApiResponse<TResponse>> {
  const { data } = await apiClient.patch<ApiResponse<TResponse>>(url, payload, config);
  return data;
}

export async function apiDelete<TResponse = null>(
  url: string,
  config?: AxiosRequestConfig,
): Promise<ApiResponse<TResponse>> {
  const { data } = await apiClient.delete<ApiResponse<TResponse>>(url, config);
  return data;
}
