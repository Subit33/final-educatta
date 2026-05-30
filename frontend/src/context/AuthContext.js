import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [teacherStatus, setTeacherStatus] = useState(() => localStorage.getItem('teacherStatus') || null);

  const updateUser = (partialUser) => {
    setUser((currentUser) => currentUser ? { ...currentUser, ...partialUser } : currentUser);
  };

  const updateTeacherStatus = (status) => {
    localStorage.setItem('teacherStatus', status);
    setTeacherStatus(status);
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // Fetch user data
      api.get('/auth/me')
        .then(response => {
          const u = response.data.user;
          if (u && u.role === 'student' && u.sign_up_status) {
            localStorage.setItem('studentStatus', u.sign_up_status);
          }
          setUser(u);

          if (u?.role === 'teacher') {
            api.get('/teachers/me')
              .then((teacherResponse) => {
                const status = teacherResponse.data?.application_status || 'pending';
                localStorage.setItem('teacherStatus', status);
                setTeacherStatus(status);
                localStorage.setItem(
                  `teacherModuleQuizPassed:${u.id}`,
                  teacherResponse.data?.module_quiz_passed ? 'true' : 'false'
                );
              })
              .catch(() => {
                // Keep auth bootstrap resilient if teacher profile call fails.
              });
          }
          // Don't redirect here, let the component handle it
        })
        .catch(error => {
          console.error('Auth error:', error);
          localStorage.removeItem('token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      // Clear teacher status so it gets fetched fresh from the API
      localStorage.removeItem('teacherStatus');
      setTeacherStatus(null);
      if (user && user.role === 'student' && user.sign_up_status) {
        localStorage.setItem('studentStatus', user.sign_up_status);
      }
      setUser(user);
      toast.success(`Welcome back, ${user.first_name || 'there'}! 👋`, { duration: 2500 });
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await api.post('/auth/register', userData);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      // New teachers always start as pending
      if (user && user.role === 'teacher') {
        localStorage.setItem('teacherStatus', 'pending');
        setTeacherStatus('pending');
      }
      setUser(user);
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = async (options = {}) => {
    const { silent = false } = options;

    try {
      // Call backend logout endpoint if token exists
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await api.post('/auth/logout');
        } catch (error) {
          // Even if logout API fails, continue with client-side cleanup
          console.warn('Backend logout failed, proceeding with client-side cleanup:', error);
        }
      }
    } catch (error) {
      console.error('Logout error:', error);
    }

    // Clear all local data
    localStorage.removeItem('token');
    localStorage.removeItem('studentStatus');
    localStorage.removeItem('profileCompleted');
    localStorage.removeItem('teacherStatus');
    setTeacherStatus(null);
    setUser(null);
    
    if (!silent) {
      toast('Logged out. See you soon!', { icon: '👋', duration: 2500 });
    }
    
    // Trigger storage event for other tabs
    window.dispatchEvent(new Event('storage'));
    window.localStorage.setItem('logout', Date.now());
    window.localStorage.removeItem('logout');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, teacherStatus, updateTeacherStatus, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};