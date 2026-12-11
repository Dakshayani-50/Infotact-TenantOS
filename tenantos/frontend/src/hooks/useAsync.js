import { useCallback, useEffect, useRef, useState } from 'react';

// Runs an async API call whenever `deps` change and tracks loading / error state.
// `fn` must return the API envelope: { success, data, meta }.
export default function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, meta: null, loading: true, error: null });
  const counter = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    const id = ++counter.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    fn()
      .then((res) => {
        if (id === counter.current) setState({ data: res.data, meta: res.meta || null, loading: false, error: null });
      })
      .catch((error) => {
        if (id === counter.current) setState((s) => ({ ...s, loading: false, error }));
      });
  }, deps);

  useEffect(() => {
    run();
    return () => {
      counter.current += 1; // ignore results from stale requests
    };
  }, [run]);

  return { ...state, reload: run };
}
