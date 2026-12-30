import { test } from "@playwright/test";

import { testDevices } from "../support/devices";
import { inviteLink, password, sessionFile, signIn } from "./staff-helpers";

/** The admin tests share these two sessions, because an invitation works only once. */
for (const device of testDevices) {
  test(`the ${device} manager signs in`, async ({ page }) => {
    const address = `manager-${device}@example.com`;
    await page.goto(await inviteLink(address));
    await page.getByLabel("New password").fill(password);
    await page.getByRole("button", { name: "Save password" }).click();
    await page.waitForURL("**/login?reset=1");
    await signIn(page, address);
    await page.waitForURL("**/admin");
    await page.context().storageState({ path: sessionFile(device) });
  });
}
