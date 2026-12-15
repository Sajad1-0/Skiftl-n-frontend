import type { ApiError, ApiSuccess, SalaryGoal } from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

export async function getSalaryGoal(): Promise<SalaryGoal> {
  const response = await apiFetch(`/salary-goal`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<SalaryGoal> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta lönemål');
  }

  return json.data;
}

export async function upsertSalaryGoal(body: SalaryGoal): Promise<SalaryGoal> {
  const response = await apiFetch(`/salary-goal`, {
    method: 'PUT',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<SalaryGoal> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara lönemål');
  }

  return json.data;
}
