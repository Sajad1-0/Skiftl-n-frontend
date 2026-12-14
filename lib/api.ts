import type {
  ApiError,
  ApiSuccess,
  AuthSuccessData,
  CreateJobProfileBody,
  CreateSickLeaveBody,
  CreateShiftBody,
  BulkCreateShiftsBody,
  LoginBody,
  MonthlySummary,
  PublicUser,
  PublicJobProfile,
  PublicShift,
  PublicAgreement,
  PublicSickLeave,
  RegisterBody,
  SalaryGoal,
  UpdateJobProfileBody,
  UpdateShiftBody,
  PublicTaxSettings,
  UpsertTaxSettingsBody,
} from './types';
/**
 * Browser: same-origin `/api-proxy` (Next rewrite → Railway) så session-cookien är first-party.
 * SSR/build: direkt backend-URL när NEXT_PUBLIC_API_URL finns.
 */
function getApiUrl(): string {
  if (typeof window !== 'undefined') {
    return '/api-proxy';
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) throw new Error('NEXT_PUBLIC_API_URL saknas');
  return apiUrl;
}

async function parseJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

function jsonHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json' };
}

/** Session via httpOnly-cookie; credentials krävs för att skicka/ta emot Set-Cookie. */
async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`${getApiUrl()}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...jsonHeaders(),
      ...init.headers,
    },
  });
}

export async function register(body: RegisterBody): Promise<AuthSuccessData> {
  const response = await apiFetch(`/auth/register`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<AuthSuccessData> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Registrering misslyckades');
  }

  return json.data;
}

export async function login(body: LoginBody): Promise<AuthSuccessData> {
  const response = await apiFetch(`/auth/login`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<AuthSuccessData> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Inloggning misslyckades');
  }

  return json.data;
}

export async function logout(): Promise<void> {
  const response = await apiFetch(`/auth/logout`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  // 401 = session redan borta — behandla som lyckad utloggning
  if (response.status === 401) return;

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte logga ut');
  }
}

export async function forgotPassword(email: string): Promise<void> {
  const response = await apiFetch(`/auth/forgot-password`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ email }),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skicka återställningsmejl');
  }
}

export async function resetPassword(token: string, password: string): Promise<void> {
  const response = await apiFetch(`/auth/reset-password`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ token, password }),
    // Undvik att token i föregående URL hamnar i Referer-loggar
    referrerPolicy: 'no-referrer',
  });
  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återställa lösenordet');
  }
}

export async function getCurrentUser(): Promise<PublicUser> {
  const response = await apiFetch(`/auth/me`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta användare');
  }

  return json.data;
}

export async function exportMyData(password: string): Promise<Blob> {
  const response = await apiFetch(`/auth/me/export`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    let message = 'Kunde inte exportera data';
    try {
      const json = (await response.json()) as ApiError;
      if (!json.success && json.message) message = json.message;
    } catch {
      // Ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return response.blob();
}

export async function deleteAccount(password: string): Promise<void> {
  const response = await apiFetch(`/auth/me`, {
    method: 'DELETE',
    headers: jsonHeaders(),
    body: JSON.stringify({ password }),
  });
  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte radera kontot');
  }
}

export async function grantHealthConsent(): Promise<PublicUser> {
  const response = await apiFetch(`/auth/me/health-consent`, {
    method: 'POST',
    headers: jsonHeaders(),
  });
  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte spara samtycke');
  }
  return json.data;
}

export async function revokeHealthConsent(password: string): Promise<PublicUser> {
  const response = await apiFetch(`/auth/me/health-consent`, {
    method: 'DELETE',
    headers: jsonHeaders(),
    body: JSON.stringify({ password }),
  });
  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återkalla samtycke');
  }
  return json.data;
}

export async function updateMarketingEmails(optedOut: boolean): Promise<PublicUser> {
  const response = await apiFetch(`/auth/me/marketing-emails`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify({ optedOut }),
  });
  const json = await parseJson<ApiSuccess<PublicUser> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera mejlinställningar');
  }
  return json.data;
}

export async function unsubscribeMarketingEmails(token: string): Promise<void> {
  const response = await apiFetch(`/auth/marketing-emails/unsubscribe`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ token }),
  });
  const json = await parseJson<ApiSuccess<null> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte avregistrera');
  }
}

export async function listJobProfiles(params?: {
  includeArchived?: boolean;
}): Promise<PublicJobProfile[]> {
  const search = new URLSearchParams();
  if (params?.includeArchived) search.set('includeArchived', 'true');
  const qs = search.toString();

  const response = await apiFetch(`/job-profiles${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile[]> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta jobbprofiler');
  }

  return json.data;
}

export async function createJobProfile(body: CreateJobProfileBody): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte skapa jobbprofil');
  }

  return json.data;
}

export async function getJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta jobbprofil');
  }

  return json.data;
}

export async function updateJobProfile(
  id: string,
  body: UpdateJobProfileBody,
): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'PATCH',
    headers: jsonHeaders(),
    body: JSON.stringify(body),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte uppdatera jobbprofil');
  }

  return json.data;
}

export async function deleteJobProfile(id: string): Promise<void> {
  const response = await apiFetch(`/job-profiles/${id}`, {
    method: 'DELETE',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<null> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte ta bort jobbprofil');
  }
}

export async function archiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}/archive`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte arkivera profil');
  }

  return json.data;
}

export async function unarchiveJobProfile(id: string): Promise<PublicJobProfile> {
  const response = await apiFetch(`/job-profiles/${id}/unarchive`, {
    method: 'POST',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<PublicJobProfile> | ApiError>(response);
  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte återställa profil');
  }

  return json.data;
}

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

export async function getMonthlySummary(params: {
  from: string;
  to: string;
  jobProfileId?: string;
}): Promise<MonthlySummary> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.jobProfileId) search.set('jobProfileId', params.jobProfileId);

  const response = await apiFetch(`/summaries/monthly?${search}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  const json = await parseJson<ApiSuccess<MonthlySummary> | ApiError>(response);

  if (!response.ok || !json.success) {
    throw new Error(!json.success ? json.message : 'Kunde inte hämta månadssammanfattning');
  }

  return json.data;
}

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

export async function downloadMonthlySummaryPdf(params: {
  from: string;
  to: string;
  jobProfileId?: string;
}): Promise<Blob> {
  const search = new URLSearchParams();
  search.set('from', params.from);
  search.set('to', params.to);
  if (params.jobProfileId) search.set('jobProfileId', params.jobProfileId);

  const response = await apiFetch(`/summaries/monthly/pdf?${search}`, {
    method: 'GET',
    headers: jsonHeaders(),
  });

  if (!response.ok) {
    let message = 'kunde inte hämta PDF';
    try {
      const json = (await response.json()) as ApiError;
      if (!json.success && json.message) message = json.message;
    } catch {
      // Ignore
    }
    throw new Error(message);
  }

  return response.blob();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
