import React, { createContext, useContext, useState, useEffect } from 'react';
import API from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('placement_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const verifyToken = async () => {
    const token = localStorage.getItem('placement_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await API.get('/auth/verify-token.php');
      if (res.data.success) {
        setUser(res.data.data.user);
        localStorage.setItem('placement_user', JSON.stringify(res.data.data.user));
      } else {
        logout();
      }
    } catch (err) {
      console.error("Token verification failed:", err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    verifyToken();
  }, []);

  const adminLogin = async (username, password) => {
    const res = await API.post('/auth/admin-login.php', { username, password });
    if (res.data.success) {
      const { token, user } = res.data.data;
      localStorage.setItem('placement_token', token);
      localStorage.setItem('placement_user', JSON.stringify(user));
      setUser(user);
      return { success: true };
    }
    return { success: false, message: res.data.message };
  };

  const login = async (uniqueId, password) => {
    const res = await API.post('/auth/login.php', { unique_id: uniqueId, password });
    if (res.data.success) {
      const { token, user } = res.data.data;
      localStorage.setItem('placement_token', token);
      localStorage.setItem('placement_user', JSON.stringify(user));
      setUser(user);
      return { success: true, role: user.role };
    }
    return { success: false, message: res.data.message };
  };

  const logout = () => {
    localStorage.removeItem('placement_token');
    localStorage.removeItem('placement_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, adminLogin, login, logout, verifyToken }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
