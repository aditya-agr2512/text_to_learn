import { searchYouTubeVideo } from '../services/youtubeService.js';

export const getYouTubeVideo = async (req, res, next) => {
  try {
    const { query } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'query parameter is required' });
    }

    const video = await searchYouTubeVideo(query);
    res.json(video);
  } catch (err) {
    next(err);
  }
};
