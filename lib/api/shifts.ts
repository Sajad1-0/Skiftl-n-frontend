import type {
  ApiError,
  ApiSuccess,
  BulkCreateShiftsBody,
  CreateShiftBody,
  PublicShift,
  UpdateShiftBody,
} from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function listShifts(params?: { from?: string; to?: string }): Promise<PublicShift[]> {
  const search = new URLSearchParams();
  if (params?.from) search.set('from', params.from);
  if (params?.to) search.set('to', params.to);
  const qs = search.toString();

  const response = await apiFetch(`/shifts${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicShift[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta pass');
  }

  return json.data;
}

export async function createShift(body: CreateShiftBody): Promise<PublicShift> {
  const response = await apiFetch(`/shifts`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa passet');
  }

  return json.data;
}

export async function createBulkShifts(body: BulkCreateShiftsBody): Promise<PublicShift[]> {
  const response = await apiFetch(`/shifts/bulk`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa passen');
  }

  return json.data;
}

export async function getShift(id: string): Promise<PublicShift> {
  const response = await apiFetch(`/shifts/${id}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta passet');
  }

  return json.data;
}

export async function updateShift(id: string, body: UpdateShiftBody): Promise<PublicShift> {
  const response = await apiFetch(`/shifts/${id}`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicShift> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera passet');
  }

  return json.data;
}

export async function deleteShift(id: string): Promise<void> {
  const response = await apiFetch(`/shifts/${id}`, {
    method: 'DELETE',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort passet');
  }
}
