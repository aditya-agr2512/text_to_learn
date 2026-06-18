import { useEffect, useState } from 'react';
import { Box, Text, Badge, Spinner, Link, AspectRatio } from '@chakra-ui/react';
import { useApi } from '../../hooks/useApi';

export default function VideoBlock({ query, url }) {
  const { get } = useApi();
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const searchQuery = query || url || '';

  useEffect(() => {
    if (!searchQuery) {
      setLoading(false);
      setError('No video search query provided');
      return;
    }

    let cancelled = false;

    const fetchVideo = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await get(`/api/youtube?query=${encodeURIComponent(searchQuery)}`);
        if (!cancelled) setVideo(data);
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load video');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVideo();
    return () => {
      cancelled = true;
    };
  }, [searchQuery, get]);

  if (loading) {
    return (
      <Box mb={4} p={4} bg="gray.50" borderRadius="md" textAlign="center">
        <Spinner size="sm" mr={2} />
        <Text as="span" fontSize="sm" color="gray.600">
          Finding video for: {searchQuery}
        </Text>
      </Box>
    );
  }

  if (error || !video) {
    return (
      <Box
        mb={4}
        p={4}
        bg="orange.50"
        borderRadius="md"
        border="1px dashed"
        borderColor="orange.200"
      >
        <Badge colorPalette="orange" mb={2}>
          Video
        </Badge>
        <Text fontSize="sm" color="gray.700" mb={1}>
          Could not load embed for: {searchQuery}
        </Text>
        <Text fontSize="sm" color="gray.500" mb={2}>
          {error}
        </Text>
        <Link
          href={`https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}`}
          target="_blank"
          rel="noopener noreferrer"
          color="blue.600"
          fontSize="sm"
        >
          Search on YouTube →
        </Link>
      </Box>
    );
  }

  return (
    <Box mb={4}>
      <Badge colorPalette="red" mb={2}>
        Video
      </Badge>
      <Text fontWeight="medium" mb={1}>
        {video.title}
      </Text>
      {video.channelTitle && (
        <Text fontSize="sm" color="gray.500" mb={3}>
          {video.channelTitle}
        </Text>
      )}
      <AspectRatio ratio={16 / 9} borderRadius="md" overflow="hidden" bg="black">
        <iframe
          src={video.embedUrl}
          title={video.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          style={{ border: 0 }}
        />
      </AspectRatio>
      <Link
        href={video.watchUrl}
        target="_blank"
        rel="noopener noreferrer"
        fontSize="sm"
        color="blue.600"
        mt={2}
        display="inline-block"
      >
        Open on YouTube
      </Link>
    </Box>
  );
}
