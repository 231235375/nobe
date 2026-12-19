"use client";

type HttpResponse<T = any> = { data: T; status: number };
type RequestConfig = {
  timeout?: number;
  params?: Record<string, string | number | boolean | undefined>;
  onUploadProgress?: (event: { loaded: number; total?: number }) => void;
};
type HttpError = Error & {
  isAxiosError: true;
  code?: string;
  response?: { status: number; data: any };
};

function request<T = any>(method: string, input: string, body?: unknown, config: RequestConfig = {}): Promise<HttpResponse<T>> {
  return new Promise((resolve, reject) => {
    const url = new URL(input, window.location.href);
    for (const [key, value] of Object.entries(config.params ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    const xhr = new XMLHttpRequest();
    xhr.open(method, url.toString(), true);
    if (config.timeout) xhr.timeout = config.timeout;
    if (body && !(body instanceof FormData)) xhr.setRequestHeader("Content-Type", "application/json");
    xhr.onload = () => {
      let data: any = xhr.responseText;
      try { data = data ? JSON.parse(data) : null; } catch { /* Keep non-JSON response text. */ }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve({ data: data as T, status: xhr.status });
        return;
      }
      const error = new Error(data?.error || data?.message || `Request failed with status code ${xhr.status}`) as HttpError;
      error.isAxiosError = true;
      error.response = { status: xhr.status, data };
      reject(error);
    };
    xhr.onerror = () => {
      const error = new Error("Network Error") as HttpError;
      error.isAxiosError = true;
      error.code = "ERR_NETWORK";
      reject(error);
    };
    xhr.ontimeout = () => {
      const error = new Error(`timeout of ${xhr.timeout}ms exceeded`) as HttpError;
      error.isAxiosError = true;
      error.code = "ECONNABORTED";
      reject(error);
    };
    xhr.onabort = () => {
      const error = new Error("Request aborted") as HttpError;
      error.isAxiosError = true;
      error.code = "ERR_CANCELED";
      reject(error);
    };
    if (config.onUploadProgress) {
      xhr.upload.onprogress = (event) => config.onUploadProgress?.({
        loaded: event.loaded,
        ...(event.lengthComputable ? { total: event.total } : {}),
      });
    }
    xhr.send(body instanceof FormData ? body : body === undefined ? null : JSON.stringify(body));
  });
}

const axios = {
  get: <T = any>(url: string, config?: RequestConfig) => request<T>("GET", url, undefined, config),
  delete: <T = any>(url: string, config?: RequestConfig) => request<T>("DELETE", url, undefined, config),
  post: <T = any>(url: string, body?: unknown, config?: RequestConfig) => request<T>("POST", url, body, config),
  isAxiosError: (error: unknown): error is HttpError =>
    typeof error === "object" && error !== null && "isAxiosError" in error && (error as HttpError).isAxiosError === true,
};

export default axios;
