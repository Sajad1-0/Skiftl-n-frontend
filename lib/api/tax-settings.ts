import type { ApiError, ApiSuccess, PublicTaxSettings, UpsertTaxSettingsBody } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function getTaxSettings(): Promise<PublicTaxSettings | null> {
  const response = await apiFetch(`/tax-settings`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicTaxSettings | null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta skatteinställningar');
  }

  return json.data;
}

export async function upsertTaxSettings(body: UpsertTaxSettingsBody): Promise<PublicTaxSettings> {
  const response = await apiFetch(`/tax-settings`, {
    method: 'PUT',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicTaxSettings> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara skatteinställningar');
  }

  return json.data;
}
