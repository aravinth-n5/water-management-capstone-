import { render, screen } from '@testing-library/react';
import App from './App';

test('renders App without crashing', () => {
  render(<App />);
  // The login component is rendered by default route redirect
  expect(screen.getByTestId('routes')).toBeInTheDocument();
});
