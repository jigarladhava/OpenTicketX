import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('login page loads with email and password fields', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByPlaceholder('Email')).toBeVisible();
    await expect(page.getByPlaceholder('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: /Sign In/i })).toBeVisible();
  });

  test('shows validation error when submitting empty form', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByText('Please enter your email')).toBeVisible();
    await expect(page.getByText('Please enter your password')).toBeVisible();
  });

  test('redirects unauthenticated users from dashboard to login', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForURL('/login');
    await expect(page.getByPlaceholder('Email')).toBeVisible();
  });

  test('successful login navigates to dashboard', async ({ page }) => {
    // NOTE: This test requires the backend to be running with seed data.
    // Run: cd backend && npm run start:dev
    // and: docker compose up -d postgres redis minio minio-setup
    await page.goto('/login');
    await page.getByPlaceholder('Email').fill('admin@ticketsystem.com');
    await page.getByPlaceholder('Password').fill('Admin@123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await page.waitForURL('/dashboard');
    await expect(page.getByText(/Dashboard|Total Active|SLA Status/i).first()).toBeVisible();
  });
});
