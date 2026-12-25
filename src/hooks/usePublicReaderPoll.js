import { useCallback, useEffect, useState } from 'react';

import {
  getActiveReaderPoll,
  submitReaderPollVote,
} from '../services/user/publicContentService';

function normalizePoll(poll) {
  if (!poll) return null;

  return {
    ...poll,

    id: poll.id,
    question: poll.question,

    total_votes: Number(poll.total_votes || 0),

    has_voted: Boolean(poll.has_voted),

    voted_option_id:
      poll.voted_option_id == null
        ? null
        : Number(poll.voted_option_id),

    options: (poll.options || []).map((option) => ({
      ...option,

      id: Number(option.id),

      label:
        option.option_text ||
        option.label ||
        '',

      votes: Number(option.votes || 0),

      percentage: Number(option.percentage || 0),
    })),
  };
}

export default function usePublicReaderPoll() {
  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState('');

  const fetchPoll = useCallback(async (signal) => {
    try {
      setLoading(true);
      setError('');

      const response = await getActiveReaderPoll({ signal });

      const activePoll =
        response?.data?.data?.poll ??
        response?.data?.poll ??
        null;

      if (!signal?.aborted) {
        setPoll(normalizePoll(activePoll));
      }
    } catch (err) {
      if (
        signal?.aborted ||
        err?.code === 'ERR_CANCELED'
      ) {
        return;
      }

      console.error('Failed to load reader poll:', err);

      setPoll(null);
      setError(
        err?.response?.data?.message ||
        'Unable to load the reader poll.'
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchPoll(controller.signal);

    return () => controller.abort();
  }, [fetchPoll]);

  const vote = useCallback(async (optionId) => {
    if (!poll || voting || poll.has_voted) return;

    try {
      setVoting(true);
      setError('');

      const response = await submitReaderPollVote(optionId);

      const updatedPoll = response?.data?.data?.poll;

      if (updatedPoll) {
        setPoll(normalizePoll(updatedPoll));
      }

      return normalizePoll(updatedPoll);
    } catch (err) {
      // The API returns the latest poll when a reader
      // has already voted (HTTP 409).
      const latestPoll = err?.response?.data?.data?.poll;

      if (latestPoll) {
        setPoll(normalizePoll(latestPoll));
      }

      const message =
        err?.response?.data?.message ||
        'Unable to submit your vote. Please try again.';

      setError(message);

      throw err;
    } finally {
      setVoting(false);
    }
  }, [poll, voting]);

  return {
    poll,
    loading,
    voting,
    error,
    vote,
    refresh: () => fetchPoll(),
  };
}