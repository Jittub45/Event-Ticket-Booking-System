import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import App from '../src/App';

const customer = { id: 1, name: 'Taylor', email: 'taylor@example.test', role: 'customer' };
const administrator = { id: 2, name: 'Avery', email: 'demo.admin@evently.example', role: 'admin' };
let returnedUser = customer;
let loginStatus = 200;

beforeEach(() => {
  returnedUser = customer;
  loginStatus = 200;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('/auth/login')) return {
      ok: loginStatus === 200, status: loginStatus,
      json: async () => loginStatus === 200
        ? { token: 'signed-token', user: returnedUser }
        : { error: 'Invalid credentials.' },
    };
    return { ok: true, status: 200, json: async () => [] };
  }));
});
afterEach(() => vi.unstubAllGlobals());

it('offers separate customer and administrator login choices', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: 'Customer Login' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Admin Login' })).toBeVisible();
});

it('shows public demo credentials and fills the administrator form', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Admin Login' }));
  expect(screen.getByText('Demo Administrator Credentials')).toBeVisible();
  expect(screen.getByText('demo.admin@evently.example')).toBeVisible();
  expect(screen.getByText('EventlyDemoAdmin2026!')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Use Demo Credentials' }));
  expect(screen.getByLabelText('Email')).toHaveValue('demo.admin@evently.example');
  expect(screen.getByLabelText('Password')).toHaveValue('EventlyDemoAdmin2026!');
  fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text');
});

it('clears credentials when switching login types', () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'prior-customer@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'PriorPassword123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Admin Login' }));
  expect(screen.getByLabelText('Email')).toHaveValue('');
  expect(screen.getByLabelText('Password')).toHaveValue('');
});

it('routes a customer to upcoming events', async () => {
  render(<App />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: customer.email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as Customer' }));
  expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeVisible();
});

it('routes an administrator to the admin dashboard', async () => {
  returnedUser = administrator;
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Admin Login' }));
  fireEvent.click(screen.getByRole('button', { name: 'Use Demo Credentials' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as Administrator' }));
  expect(await screen.findByRole('heading', { name: 'Admin dashboard' })).toBeVisible();
});

it('rejects a role mismatch using the backend role', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Admin Login' }));
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: customer.email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as Administrator' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('This account is a customer account. Choose Customer Login.');
  expect(screen.queryByRole('heading', { name: 'Admin dashboard' })).not.toBeInTheDocument();
});

it('shows invalid credentials without revealing the attempted password', async () => {
  loginStatus = 401;
  render(<App />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad@example.test' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'WrongPassword123!' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in as Customer' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials.'));
  expect(document.body).not.toHaveTextContent('WrongPassword123!');
});
