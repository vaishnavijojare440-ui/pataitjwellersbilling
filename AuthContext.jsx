import { createContext, useContext, useState, useEffect } from 'react';
import { login as apiLogin, getMe } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('jewelbill_token');
        const saved = localStorage.getItem('jewelbill_user');
        if (token && saved) {
            setUser(JSON.parse(saved));
            getMe().then((res) => {
                setUser(res.data);
                localStorage.setItem('jewelbill_user', JSON.stringify(res.data));
            }).catch(() => {
                localStorage.removeItem('jewelbill_token');
                localStorage.removeItem('jewelbill_user');
                setUser(null);
            }).finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, []);

    const loginUser = async (email, password) => {
        const res = await apiLogin({ email, password });
        localStorage.setItem('jewelbill_token', res.data.token);
        localStorage.setItem('jewelbill_user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        return res.data;
    };

    const logout = () => {
        localStorage.removeItem('jewelbill_token');
        localStorage.removeItem('jewelbill_user');
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, loading, login: loginUser, logout, isAdmin: user?.role === 'admin' }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);