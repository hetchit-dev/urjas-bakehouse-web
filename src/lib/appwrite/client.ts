import { Account, Client, Functions, Storage, TablesDB, Teams } from 'appwrite'

import { appwriteConfig, assertAppwriteConfigured, isAppwriteConfigured } from './config'

/**
 * The Appwrite SDK singletons.
 *
 * ## Why the services are lazy
 *
 * The application must boot with an unconfigured backend — that is the state
 * during development, and it is what lets the homepage render from fixtures
 * today. Constructing the client at module load would either throw at import
 * time (breaking every page) or silently create a client pointed at an empty
 * endpoint (failing later, somewhere unhelpful).
 *
 * Instead the client is built on first use and cached. Asking for a service
 * without configuration throws `AppwriteConfigError`, which names the missing
 * variable and the fix.
 *
 * ## Naming
 *
 * Appwrite 1.8 renamed Collections to Tables and Documents to Rows; the SDK
 * service is `TablesDB`, and the legacy `Databases` export is its deprecated
 * alias. We use `TablesDB` because it is the current API. The console may still
 * say "Collections" depending on version — same resources, same IDs.
 */

let clientInstance: Client | null = null
let accountInstance: Account | null = null
let tablesInstance: TablesDB | null = null
let storageInstance: Storage | null = null
let teamsInstance: Teams | null = null
let functionsInstance: Functions | null = null

/**
 * The configured Appwrite client.
 *
 * @throws {AppwriteConfigError} when the endpoint or project ID is missing.
 */
export function getAppwriteClient(): Client {
  assertAppwriteConfigured()

  clientInstance ??= new Client()
    .setEndpoint(appwriteConfig.endpoint)
    .setProject(appwriteConfig.projectId)

  return clientInstance
}

/** Authentication and the current session. */
export function getAccount(): Account {
  accountInstance ??= new Account(getAppwriteClient())
  return accountInstance
}

/**
 * Table (collection) reads and writes.
 *
 * Named `getTables` rather than `getDatabases` to match the current SDK. Row
 * operations are `listRows`, `getRow`, `createRow`, `updateRow`, `deleteRow`.
 */
export function getTables(): TablesDB {
  tablesInstance ??= new TablesDB(getAppwriteClient())
  return tablesInstance
}

/** File storage: product photography, CMS imagery, brand assets. */
export function getStorage(): Storage {
  storageInstance ??= new Storage(getAppwriteClient())
  return storageInstance
}

/**
 * Server-side Functions.
 *
 * The browser calls these where a table write would be unsafe. `create-order`
 * is the whole of it today: `orders` and `order_items` grant create permission
 * to nobody, so an order can only come from a function holding a server API
 * key. See `features/checkout/api/checkoutClient.ts`.
 */
export function getFunctions(): Functions {
  functionsInstance ??= new Functions(getAppwriteClient())
  return functionsInstance
}

/** Team membership — used to check the `admins` team. */
export function getTeams(): Teams {
  teamsInstance ??= new Teams(getAppwriteClient())
  return teamsInstance
}

/**
 * Resets the cached instances.
 *
 * Only needed by tests, which swap configuration between cases.
 */
export function resetAppwriteClient(): void {
  clientInstance = null
  accountInstance = null
  tablesInstance = null
  storageInstance = null
  teamsInstance = null
  functionsInstance = null
}

export { appwriteConfig, isAppwriteConfigured }
