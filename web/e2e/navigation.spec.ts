import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('can navigate between pages from sidebar', async ({ page }) => {
    // NOTE: Requires backend running and a logged-in session.
    // Log in first
    await page.goto('/login');
    await page.getByPlaceholder('Email').fill('admin@ticketsystem.com');
    await page.getByPlaceholder('Password').fill('Admin@123');
    await page.getByRole('button', { name: /Sign In/i }).click();
    await page.waitForURL('/dashboard');

    // Tickets
    await page.getByText(/Tickets/i).first().click();
    await page.waitForURL(/\/tickets/);
    await expect(page.getByText(/Ticket Number|Subject|Priority/i).first()).toBeVisible();

    // Contracts
    await page.getByText(/Contracts/i).first().click();
    await page.waitForURL(/\/contracts/);
    await expect(page.getByText(/Contract Number|Contract Name/i).first()).toBeVisible();

    // Vendors
    await page.getByText(/Vendors/i).first().click();
    await page.waitForURL(/\/vendors/);
    await expect(page.getByText(/Vendor Code|Vendor Name/i).first()).toBeVisible();
  });
});
