import type {
  ApiError,
  ApiSuccess,
  AuthSuccessData,
  LoginBody,
  PublicUser,
  RegisterBody,
} from '../types';
import { apiFetch, jsonHeaders, parseJson } from './client';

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
