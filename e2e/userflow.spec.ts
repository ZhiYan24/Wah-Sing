import { expect, test } from "@playwright/test";

import { signIn } from "./auth.ts";
import { adminUser, resetDb, seedAdmin, seedAlice } from "./db.ts";

test.beforeEach(async () => {
  await resetDb();
});

test("a guest can see the app shell", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Welcome to WAH SING" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
  await expect(page.getByText("WahSing")).toHaveCount(0);
  await expect(page.getByText("Home")).toHaveCount(0);
});

test("an admin can open the orders dashboard", async ({ page, context }) => {
  await seedAlice();
  await seedAdmin();
  await signIn(context, adminUser.sessionToken);
  await page.goto("/dashboard");

  await expect(page.getByRole("heading", { name: "Orders" })).toBeVisible();
  await expect(page.getByText("WAH SING")).toBeVisible();
  await expect(page.getByText("No active orders.")).toBeVisible();
});
