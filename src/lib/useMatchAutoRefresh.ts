import { useEffect } from 'react';
import { ensureRealtime } from './realtime';

/**
 * Hook to auto-refresh matches periodically
 * Checks every minute if any matches have completed
 * @param refreshCallback - Function to call to refresh data
 * @param intervalMs - Interval in milliseconds (default: 60000 = 1 minute)
 */
export function useMatchAutoRefresh(
  refreshCallback: () => void, 
  intervalMs: number = 60000
) {
  useEffect(() => {
    // Set up interval to check for completed matches (paused while tab hidden)
    const intervalId = setInterval(() => {
      if (document.hidden) return;
      console.log('🔄 Auto-checking for completed matches...');
      refreshCallback();
    }, intervalMs);
    const onVisible = () => {
      if (!document.hidden) refreshCallback();
    };
    document.addEventListener('visibilitychange', onVisible);

    // Cleanup interval on unmount
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshCallback, intervalMs]);
}

/**
 * Hook that combines manual event-driven refresh with periodic auto-refresh
 * @param refreshCallback - Function to call to refresh data
 * @param intervalMs - Interval in milliseconds for auto-refresh (default: 60000 = 1 minute)
 */
export function useCombinedMatchRefresh(
  refreshCallback: () => void,
  intervalMs: number = 60000
) {
  // Event-driven refresh (immediate when match operations occur)
  useEffect(() => {
    // Start realtime SSE and listen for server-driven updates
    ensureRealtime();

    const handleMatchEvent = () => {
      console.log('🔄 Match event detected, refreshing...');
      setTimeout(refreshCallback, 200);
    };

    window.addEventListener('match-created', handleMatchEvent);
    window.addEventListener('match-updated', handleMatchEvent);
    window.addEventListener('match-deleted', handleMatchEvent);
    window.addEventListener('match-stats-updated', handleMatchEvent);
    window.addEventListener('vote-updated', handleMatchEvent);
    window.addEventListener('votes-updated', handleMatchEvent);
    window.addEventListener('vote-submitted', handleMatchEvent);
    window.addEventListener('league-updated', handleMatchEvent);
    window.addEventListener('data-mutated', handleMatchEvent);
    window.addEventListener('xp-updated', handleMatchEvent);
    window.addEventListener('cache-cleared', handleMatchEvent);

    return () => {
      window.removeEventListener('match-created', handleMatchEvent);
      window.removeEventListener('match-updated', handleMatchEvent);
      window.removeEventListener('match-deleted', handleMatchEvent);
      window.removeEventListener('match-stats-updated', handleMatchEvent);
      window.removeEventListener('vote-updated', handleMatchEvent);
      window.removeEventListener('votes-updated', handleMatchEvent);
      window.removeEventListener('vote-submitted', handleMatchEvent);
      window.removeEventListener('league-updated', handleMatchEvent);
      window.removeEventListener('data-mutated', handleMatchEvent);
      window.removeEventListener('xp-updated', handleMatchEvent);
      window.removeEventListener('cache-cleared', handleMatchEvent);
    };
  }, [refreshCallback]);

  // Periodic auto-refresh (checks for completed matches) as a fallback.
  // SSE events above already refresh immediately on any match/league change,
  // so this is only a safety net; paused while the tab is hidden.
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (document.hidden) return;
      console.log('🔄 Auto-checking for completed matches...');
      refreshCallback();
    }, intervalMs);
    const onVisible = () => {
      if (!document.hidden) refreshCallback();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshCallback, intervalMs]);
}
