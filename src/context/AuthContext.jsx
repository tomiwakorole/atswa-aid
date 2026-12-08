import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, getToken, setToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        api.me()
            .then((data) => active && setUser(data.user))
            .catch(() => {
                if (!active) return;
                // A stored token that no longer works must not block a fresh sign-in.
                if (getToken()) setToken("");
                setUser(null);
            })
            .finally(() => active && setLoading(false));
        return () => {
            active = false;
        };
    }, []);

    const login = useCallback(async (identifier, password) => {
        const data = await api.login(identifier, password);
        setUser(data.user);
        return data.user;
    }, []);

    const signup = useCallback(async (payload) => {
        const data = await api.signup(payload);
        setUser(data.user);
        return data.user;
    }, []);

    const logout = useCallback(async () => {
        await api.logout().catch(() => {});
        setUser(null);
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, signup, logout, setUser }),
        [user, loading, login, signup, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}
