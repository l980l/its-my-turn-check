export const SUPABASE_URL = "https://ganvrpzlsmvbmcilerpq.supabase.co";
export const SUPABASE_KEY = "sb_publishable_9VAPG9uz4EonoI_naGXemw_PCGDqOc4";
export const SUPABASE_HEADERS = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  "Content-Type": "application/json",
};

// The server function that hands out run tickets and checks submitted scores.
export async function leaderboardFunction(body, failure = "Leaderboard verification failed") {
  const response = await fetch(`${SUPABASE_URL}/functions/v1/leaderboard`, {
    method: "POST",
    headers: SUPABASE_HEADERS,
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || failure);
  return result;
}
