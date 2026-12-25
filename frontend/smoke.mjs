import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const browser = await chromium.launch({channel:"chrome"});
try {
  const page = await browser.newPage({baseURL:process.env.SITE_URL ?? "http://127.0.0.1:3000"});
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const fit = async () => {
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:840});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url()+" overflows at "+width);
    }
  };
  await page.goto("/");
  await fit();
  await page.getByRole("link",{name:"Get started"}).click();
  await page.waitForURL("**/signup");
  await fit();
  await page.fill("#company","Sample company");
  await page.fill("#full_name","Test Recruiter");
  await page.fill("#email","hr@example.test");
  await page.fill("#password","sample passphrase for testing");
  await page.fill("#confirmation","mismatch passphrase for testing");
  await page.click("button[type=submit]");
  await page.getByText(/Passwords don’t match/).waitFor();
  await page.fill("#confirmation","sample passphrase for testing");
  await page.click("button[type=submit]");
  await page.getByText(/Unable to register/).waitFor();
  await page.getByRole("link",{name:"Sign in",exact:true}).click();
  await page.waitForURL("**/login");
  await page.getByRole("link",{name:"Sign up",exact:true}).click();
  await page.waitForURL("**/signup");
  await page.goto("/");
  await page.screenshot({path:"../.local/landing.png"});
  assert.equal((await page.request.get("/api/jobs")).status(),401);
  await page.goto("/jobs");
  await page.waitForURL("**/login");
  await fit();
  await page.fill("#email","hr@example.test");
  await page.fill("#password","incorrect");
  await page.click("button[type=submit]");
  await page.getByText(/Check your work email/).waitFor();
  await page.fill("#password", readFileSync("../.local/login-password","utf8").trim());
  await page.click("button[type=submit]");
  await page.waitForURL("**/dashboard");
  await fit();
  assert.equal((await page.request.get("/api/v1/jobs")).status(),200);
  await page.getByText("Sign out").click();
  await page.waitForURL("**/login");
  assert.equal((await page.request.get("/api/jobs")).status(),401);
  assert.deepEqual(errors,[]);
  console.log("Responsive layouts, invalid login, sign in, protected jobs and logout passed.");
} finally {
  await browser.close();
}
