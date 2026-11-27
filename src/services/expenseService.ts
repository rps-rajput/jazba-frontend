import { apiRequest } from "./apiClient";
import type {
  Expense,
  ExpenseCategory,
  ExpenseCorrectPayload,
  ExpenseListData,
  ExpenseRecordPayload,
  ExpenseVoidPayload,
} from "../types/expenses";

export async function listExpenseCategories(gymId: string, signal?: AbortSignal) {
  return apiRequest<{ items: ExpenseCategory[] }>(
    `/api/v1/gyms/${gymId}/expense-categories/`,
    { method: "GET", signal },
  );
}

export async function createExpenseCategory(
  gymId: string,
  displayName: string,
) {
  return apiRequest<ExpenseCategory>(`/api/v1/gyms/${gymId}/expense-categories/`, {
    method: "POST",
    body: JSON.stringify({ display_name: displayName }),
  });
}

export async function renameExpenseCategory(
  gymId: string,
  categoryId: string,
  displayName: string,
) {
  return apiRequest<ExpenseCategory>(
    `/api/v1/gyms/${gymId}/expense-categories/${categoryId}`,
    {
      method: "PATCH",
      body: JSON.stringify({ display_name: displayName }),
    },
  );
}

export async function listExpenses(
  gymId: string,
  options: {
    categoryId?: string;
    status?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
  } = {},
  signal?: AbortSignal,
) {
  const params = new URLSearchParams();
  if (options.categoryId) params.set("category_id", options.categoryId);
  if (options.status) params.set("status", options.status);
  if (options.from) params.set("from", options.from);
  if (options.to) params.set("to", options.to);
  if (options.page) params.set("page", String(options.page));
  if (options.pageSize) params.set("page_size", String(options.pageSize));
  const query = params.toString();
  return apiRequest<ExpenseListData>(
    `/api/v1/gyms/${gymId}/expenses/${query ? `?${query}` : ""}`,
    { method: "GET", signal },
  );
}

export async function getExpense(gymId: string, expenseId: string, signal?: AbortSignal) {
  return apiRequest<Expense>(`/api/v1/gyms/${gymId}/expenses/${expenseId}`, {
    method: "GET",
    signal,
  });
}

export async function recordExpense(gymId: string, payload: ExpenseRecordPayload) {
  return apiRequest<Expense>(`/api/v1/gyms/${gymId}/expenses/`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function correctExpense(
  gymId: string,
  expenseId: string,
  payload: ExpenseCorrectPayload,
) {
  return apiRequest<Expense>(`/api/v1/gyms/${gymId}/expenses/${expenseId}/correct`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function voidExpense(
  gymId: string,
  expenseId: string,
  payload: ExpenseVoidPayload,
) {
  return apiRequest<Expense>(`/api/v1/gyms/${gymId}/expenses/${expenseId}/void`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function requestAttachmentUploadUrl(
  gymId: string,
  payload: {
    parent_type: "expense";
    parent_id: string;
    filename: string;
    content_type: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  },
) {
  return apiRequest<{
    id: string;
    upload_url: string;
    storage_path: string;
  }>(`/api/v1/gyms/${gymId}/attachments/upload-url`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function confirmAttachment(gymId: string, attachmentId: string) {
  return apiRequest(`/api/v1/gyms/${gymId}/attachments/${attachmentId}/confirm`, {
    method: "POST",
  });
}

export async function getAttachmentDownloadUrl(gymId: string, attachmentId: string) {
  return apiRequest<{ download_url: string }>(
    `/api/v1/gyms/${gymId}/attachments/${attachmentId}/download-url`,
    { method: "GET" },
  );
}
