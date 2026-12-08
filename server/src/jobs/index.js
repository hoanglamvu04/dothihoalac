import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { publishScheduledContent } from './publishScheduledContent.job.js';
import { cleanupTokens } from './cleanupTokens.job.js';
import { cleanupMedia } from './cleanupMedia.job.js';
import { sendSavedSearchAlerts } from './savedSearchAlerts.job.js';
import {
  startSourceWatchWorker,
  stopSourceWatchWorker,
} from '../modules/sourceWatch/sourceWatch.worker.js';

let timer = null;

export function startJobs() {
  if (env.NODE_ENV === 'test') return;

  startSourceWatchWorker();

  if (!env.SCHEDULER_ENABLED) {
    logger.info('Source Watch worker started; scheduled maintenance jobs are disabled');
    return;
  }

  const run = async () => {
    try {
      // Archived listing/job records remain unchanged; only scheduled articles are published.
      await publishScheduledContent({ articleOnly: true });
      await cleanupTokens();
      await cleanupMedia();
      if (env.SAVED_SEARCH_ALERTS_ENABLED) await sendSavedSearchAlerts({ articleOnly: true });
    } catch (error) {
      logger.error({ err: error }, 'Scheduled jobs failed');
    }
  };

  timer = setInterval(run, 5 * 60 * 1000);
  timer.unref?.();
  setTimeout(run, 3000).unref?.();
  logger.info('Background jobs started');
}

export function stopJobs() {
  if (timer) clearInterval(timer);
  timer = null;
  stopSourceWatchWorker();
}
