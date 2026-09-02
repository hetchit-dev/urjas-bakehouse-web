import { useEffect, useState } from 'react'

export type AsyncState<T> =
  | { status: 'loading'; data: undefined; error: undefined }
  | { status: 'success'; data: T; error: undefined }
  | { status: 'error'; data: undefined; error: unknown }

const LOADING = { status: 'loading', data: undefined, error: undefined } as const

/**
 * Minimal async data hook.
 *
 * A deliberate placeholder for TanStack Query (see
 * docs/IMPLEMENTATION_PLAN.md §8). It exists so components can be written
 * against a real asynchronous data source now — with genuine loading and error
 * states — without pulling in a caching library before there is anything to
 * cache. When Query is introduced, calls to this hook become `useQuery` and the
 * repositories underneath stay exactly as they are.
 *
 * `loader` must be stable. Define it at module scope, or wrap it in
 * `useCallback`, or the effect will re-run on every render.
 */
export function useAsyncData<T>(loader: () => Promise<T>): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>(LOADING)

  /*
   * Reset to loading when the loader changes, during render rather than in an
   * effect. This is React's documented way to adjust state in response to a
   * changed input: doing it in an effect would first commit a frame showing the
   * previous request's data as though it belonged to the new one.
   */
  const [activeLoader, setActiveLoader] = useState(() => loader)
  if (activeLoader !== loader) {
    setActiveLoader(() => loader)
    setState(LOADING)
  }

  useEffect(() => {
    let active = true

    loader()
      .then((data) => {
        // Guards a resolved request from writing state after the component
        // unmounted, or after a newer request superseded it.
        if (active) setState({ status: 'success', data, error: undefined })
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', data: undefined, error })
      })

    return () => {
      active = false
    }
  }, [loader])

  return state
}
