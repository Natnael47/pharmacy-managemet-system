export async function apiFetch(endpoint: string, token: string) {
  const res = await fetch(`/api/admin/${endpoint}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Error fetching ${endpoint}`);
  }
  return res.json();
}
