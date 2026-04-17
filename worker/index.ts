interface Env {
  SPOTIFY_CLIENT_ID: string;
  SPOTIFY_CLIENT_SECRET: string;
  EPISODES_CACHE: KVNamespace; // optional caching
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Only handle API routes
    if (!url.pathname.startsWith("/api/")) {
      return new Response("Not found", { status: 404 });
    }

    // Get Spotify access token (Client Credentials flow)
    const token = await getAccessToken(env);

    if (url.pathname === "/api/episodes") {
      const showId = "2KTJsBFty94aIGTyZ7Q1Ib"; // Only streaming MY podcast, thank you very much
      const limit = "20"; // If you need to see more than 20 episodes you're probably doing something fishy
      const offset = url.searchParams.get("offset") ?? "0";

      // Serve cached results if the cache is less than an hour old
      const cached = await env.EPISODES_CACHE.get(`episodes:${showId}:${offset}`, "json");
      if (cached) return Response.json(cached);

      const res = await fetch(
        `https://api.spotify.com/v1/shows/${showId}/episodes?limit=${limit}&offset=${offset}&market=US`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();

      // After fetching, cache for 1 hour:
      await env.EPISODES_CACHE.put(
        `episodes:${showId}:${offset}`,
        JSON.stringify(data),
        { expirationTtl: 3600 }
      );

      return Response.json(data);
    }

    if (url.pathname === "/api/show") {
      const showId = "2KTJsBFty94aIGTyZ7Q1Ib";
      const res = await fetch(
        `https://api.spotify.com/v1/shows/${showId}?market=US`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      return Response.json(data);
    }

    return new Response("Not found", { status: 404 });
  },
};

// Spotify Client Credentials — token cached for ~55 min
let tokenCache: { token: string; expires: number } | null = null;

async function getAccessToken(env: Env): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expires) {
    return tokenCache.token;
  }

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: env.SPOTIFY_CLIENT_ID,
      client_secret: env.SPOTIFY_CLIENT_SECRET,
    }),
  });

  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = { token: data.access_token, expires: Date.now() + (data.expires_in - 300) * 1000 };
  return data.access_token;
}
