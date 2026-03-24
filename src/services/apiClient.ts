import type { ApiResponse } from "../types/api";

type FetchMethod = "GET" | "POST" | "PATCH" | "DELETE";

type RequestOptions = {
  method?: FetchMethod;
  body?: unknown;
};

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(url, {
    method: options.method ?? "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json"
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const json = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !json.success || !json.data) {
    throw new Error(json.message ?? "请求失败");
  }

  return json.data;
}

export const apiClient = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: unknown) => request<T>(url, { method: "POST", body }),
  patch: <T>(url: string, body?: unknown) => request<T>(url, { method: "PATCH", body }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" })
};
