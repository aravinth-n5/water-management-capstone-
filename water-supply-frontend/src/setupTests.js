import '@testing-library/jest-dom';
import React from 'react';

// Mock react-router-dom globally to avoid node_modules ESM resolution issues in Jest
jest.mock('react-router-dom', () => {
  const mockNavigate = jest.fn();
  return {
    BrowserRouter: ({ children }) => <div data-testid="browser-router">{children}</div>,
    HashRouter: ({ children }) => <div data-testid="hash-router">{children}</div>,
    Routes: ({ children }) => <div data-testid="routes">{children}</div>,
    Route: ({ element }) => element || null,
    Link: ({ children, to }) => <a href={to}>{children}</a>,
    NavLink: ({ children, to }) => <a href={to}>{children}</a>,
    Navigate: ({ to }) => <div data-testid="navigate" data-to={to}>Redirecting to {to}</div>,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/', search: '', hash: '', state: null }),
    useParams: () => ({}),
    useSearchParams: () => {
      const sp = new URLSearchParams();
      const mockSetSp = jest.fn();
      return [sp, mockSetSp];
    },
    Outlet: () => null,
  };
});

// Mock ResizeObserver for Recharts
class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = ResizeObserver;
