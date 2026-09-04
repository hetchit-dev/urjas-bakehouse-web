/**
 * Appwrite foundation.
 *
 * Import the SDK through this module rather than from `appwrite` directly, so
 * configuration, lazy construction and error mapping are never bypassed.
 */

export {
  appwriteConfig,
  assertAppwriteConfigured,
  checkAppwriteConfig,
  isAppwriteConfigured,
  AppwriteConfigError,
} from './config'
export type {
  AppwriteBucketIds,
  AppwriteConfig,
  AppwriteTableIds,
  ConfigCheckResult,
} from './config'

export {
  getAccount,
  getAppwriteClient,
  getFunctions,
  getStorage,
  getTables,
  getTeams,
  resetAppwriteClient,
} from './client'

export { isNotFound, toAppError } from './errors'
export type { AppError, AppErrorKind } from './errors'

export { buildAppwriteImageUrl, buildAppwriteSrcSet, imageBuckets } from './imageUrl'
export type { AppwriteImageOptions, ImageOutputFormat } from './imageUrl'
