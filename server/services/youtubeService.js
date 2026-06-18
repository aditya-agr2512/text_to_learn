const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const cache = new Map();

function getCached(query) {
  const entry = cache.get(query.toLowerCase().trim());
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(query.toLowerCase().trim());
    return null;
  }
  return entry.data;
}

function setCache(query, data) {
  cache.set(query.toLowerCase().trim(), {
    data,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

export async function searchYouTubeVideo(query) {
  const normalized = query?.trim();
  if (!normalized) {
    const err = new Error('Search query is required');
    err.status = 400;
    throw err;
  }

  const cached = getCached(normalized);
  if (cached) return cached;

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey.includes('your-key')) {
    const err = new Error('YOUTUBE_API_KEY is not configured in server/.env');
    err.status = 503;
    throw err;
  }

  const params = new URLSearchParams({
    part: 'snippet',
    q: normalized,
    type: 'video',
    maxResults: '1',
    videoEmbeddable: 'true',
    safeSearch: 'strict',
    key: apiKey,
  });

  const response = await fetch(
    `https://www.googleapis.com/youtube/v3/search?${params.toString()}`
  );

  if (!response.ok) {
    const body = await response.text();
    const err = new Error(`YouTube API error: ${response.status} ${body.slice(0, 120)}`);
    err.status = response.status === 403 ? 503 : 502;
    throw err;
  }

  const data = await response.json();
  const item = data.items?.[0];

  if (!item?.id?.videoId) {
    const err = new Error('No embeddable videos found for this query');
    err.status = 404;
    throw err;
  }

  const result = {
    videoId: item.id.videoId,
    title: item.snippet?.title || 'Educational video',
    channelTitle: item.snippet?.channelTitle || '',
    embedUrl: `https://www.youtube.com/embed/${item.id.videoId}`,
    watchUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
  };

  setCache(normalized, result);
  return result;
}
