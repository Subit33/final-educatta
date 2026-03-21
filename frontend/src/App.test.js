import { render, screen } from '@testing-library/react';

jest.mock('react-router-dom', () => {
  const React = require('react');

  return {
    BrowserRouter: ({ children }) => <>{children}</>,
    Routes: ({ children }) => <>{children}</>,
    Route: ({ element }) => element || null,
    Navigate: ({ to }) => <div>Navigate:{to}</div>,
    Link: ({ children, to }) => <a href={to}>{children}</a>,
    useLocation: () => ({ pathname: '/login' }),
    useNavigate: () => jest.fn(),
    useSearchParams: () => [new URLSearchParams(), jest.fn()]
  };
}, { virtual: true });

jest.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }) => children,
  useAuth: () => ({
    user: null,
    loading: false,
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn()
  })
}));

jest.mock('./context/SiteSettingsContext', () => ({
  SiteSettingsProvider: ({ children }) => children,
  useSiteSettings: () => ({
    siteName: 'Educatta',
    siteDescription: 'Educational Management System',
    contactEmail: 'admin@educatta.com',
    refreshSettings: jest.fn()
  })
}));

import App from './App';

test('renders the application bootstrap screen', () => {
  render(<App />);

  expect(screen.getByText(/Loading application/i)).toBeInTheDocument();
});
