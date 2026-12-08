import { useCallback, useEffect, useState } from "react";

export function useResource(loader, deps = []) {
    const [state, setState] = useState({ data: null, error: "", loading: true });

    const load = useCallback(async () => {
        setState((prev) => ({ ...prev, loading: true, error: "" }));
        try {
            const data = await loader();
            setState({ data, error: "", loading: false });
            return data;
        } catch (error) {
            setState({ data: null, error: error.message, loading: false });
            return null;
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    useEffect(() => {
        load();
    }, [load]);

    return { ...state, reload: load };
}
