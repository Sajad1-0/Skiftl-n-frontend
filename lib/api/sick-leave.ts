import type { ApiError, ApiSuccess, CreateSickLeaveBody, PublicSickLeave } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function listSickLeave(params?: {
  from?: string;
  to?: string;
}): Promise<PublicSickLeave[]> {
  const search = new URLSearchParams();
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  const qs = search.toString();

  const response = await apiFetch(`/sick-leave${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicSickLeave[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta sjukanmälningar');
  }

  return json.data;
}

export async function createSickLeave(body: CreateSickLeaveBody): Promise<PublicSickLeave> {
  const response = await apiFetch(`/sick-leave`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicSickLeave> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa sjukanmälan');
  }

  return json.data;
}

export async function deleteSickLeave(id: string): Promise<void> {
  const response = await apiFetch(`/sick-leave/${id}`, {
    method: 'DELETE',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort sjukanmälan');
  }
}
