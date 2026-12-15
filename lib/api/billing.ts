import type { ApiError, ApiSuccess } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function createBillingCheckout(options?: {
  successPath?: string;
  cancelPath?: string;
}): Promise<{ url: string }> {
  const response = await apiFetch(`/billing/checkout`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({
      ...(options?.successPath ? { successPath: options.successPath } : {}),
      ...(options?.cancelPath ? { cancelPath: options.cancelPath } : {}),
    }),
  });

  const json = await parseJson<ApiSuccess<{ url: string }> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte starta checkout');
  }

  return json.data;
}

export async function createBillingPortal(): Promise<{ url: string }> {
  const response = await apiFetch(`/billing/portal`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<{ url: string }> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte öppna portal');
  }

  return json.data;
}
