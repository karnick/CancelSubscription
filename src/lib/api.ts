export type RegisterEmailResponse = {
  status: 'registered' | 'exists';
  exists: boolean;
};

export type RegisterEmailRequest = {
  email: string;
  firstName: string;
  lastName: string;
  product: string;
};

export async function registerEmail(payload: RegisterEmailRequest): Promise<RegisterEmailResponse> {
  // Call internal Next.js route handler to avoid CORS and external dependency
  const url = `/api/email/register`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const message = `Request failed with ${res.status}`;
    throw new Error(message);
  }

  return (await res.json()) as RegisterEmailResponse;
}


