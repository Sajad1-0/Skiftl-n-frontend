import type { ApiError, ApiSuccess, PublicAgreement } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function listCollectiveAgreements(): Promise<PublicAgreement[]> {
  const response = await apiFetch(`/collective-agreements`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicAgreement[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta kollektivavtal');
  }

  return json.data;
}
