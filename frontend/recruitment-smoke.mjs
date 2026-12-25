import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {chromium} from "playwright";

const baseURL = process.env.SITE_URL ?? "http://127.0.0.1:3000";
assert.match(baseURL, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/, "Use a local Rolewise instance");
const browser = await chromium.launch({channel: "chrome"});

try {
  const page = await browser.newPage({baseURL});
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const account = randomUUID();
  await page.goto("/signup");
  await page.fill("#company", "Synthetic QA workspace");
  await page.fill("#full_name", "Synthetic Recruiter");
  await page.fill("#email", `qa-${account}@example.test`);
  await page.fill("#password", `QA deployment test ${account}`);
  await page.fill("#confirmation", `QA deployment test ${account}`);
  await page.locator("button[type=submit]").click();
  await page.waitForURL("**/dashboard");
  await page.getByRole("heading", {name: "Recruitment overview"}).waitFor();
  const summary = async () => {
    const response = await page.request.get("/api/v1/dashboard/summary");
    assert.equal(response.status(), 200);
    return response.json();
  };
  assert.equal((await summary()).candidates, 0);
  await page.goto("/jobs");
  await page.fill("#job-title", "Synthetic backend engineer");
  await page.fill("#job-location", "Remote");
  await page.fill("#job-description", "We need a backend engineer for our product team.");
  await page.getByLabel("Technical skills").fill("Node.js | NodeJS\nTypeScript\nMySQL");
  await page.getByLabel("Target maximum years").fill("5");
  await page.getByRole("button", {name: "Save job", exact: true}).click();
  await page.getByRole("link", {name: "Manage candidates"}).click();
  const job = new URL(page.url()).searchParams.get("job");
  assert(job);
  await page.reload();
  await page.locator("input[type=file]").setInputFiles([
    "../sample-resumes/01-alex-rowan.pdf", "../sample-resumes/10-morgan-bell.pdf",
  ]);
  await page.getByRole("button", {name: "Upload 2 resumes"}).click();
  await page.getByRole("link", {name: "Review candidates", exact: true}).click();
  await page.getByRole("tabpanel").getByText("Use Start AI review to queue this resume.").waitFor();
  assert.equal(await page.getByRole("tab", {name: "Skills"}).count(), 0);
  await page.getByRole("button", {name: "Start AI review (2)", exact: true}).click();
  await page.getByText("100% coverage", {exact: true}).first().waitFor({timeout: 90000});
  await page.getByText("0% coverage", {exact: true}).first().waitFor({timeout: 90000});
  await page.getByRole("button", {name: /Alex Rowan/}).click();
  await page.getByRole("tab", {name: "Overview"}).focus();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("tabpanel").getByRole("heading", {name: "Requirement evidence"}).waitFor();
  await page.getByRole("tab", {name: "Skills"}).press("ArrowRight");
  await page.getByRole("heading", {name: "Experience in the resume"}).waitFor();
  await page.getByText("Target maximum 5 years.", {exact: false}).waitFor();
  await page.getByRole("button", {name: "Reviewer notes"}).click();
  await page.getByRole("dialog", {name: "Alex Rowan"}).getByRole("heading", {name: "Supporting excerpts"}).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({state: "hidden"});
  await page.getByRole("article").filter({hasText: "Alex Rowan"}).getByRole("button", {name: "Shortlist", exact: true}).click();
  await page.getByRole("link", {name: "Open interview", exact: true}).waitFor();
  await page.getByRole("tab", {name: "Interview"}).click();
  await page.getByRole("heading", {name: "Suggested interview question"}).waitFor();
  await page.getByRole("tab", {name: "Resume"}).click();
  const downloadUrl = await page.getByRole("link", {name: "Download resume"}).getAttribute("href");
  const resume = await page.request.get(downloadUrl);
  assert.equal(resume.status(), 200);
  assert.match(resume.headers()["content-disposition"], /^attachment;/);
  assert.equal((await resume.body()).subarray(0, 5).toString(), "%PDF-");
  await page.getByRole("link", {name: "Open interview", exact: true}).click();
  await page.getByText("Alex Rowan", {exact: true}).waitFor();
  assert.equal(await page.getByText("Morgan Bell", {exact: true}).count(), 0);
  assert.equal((await summary()).candidates, 2);
  assert.equal((await summary()).outcomes.shortlisted, 1);
  for (const route of ["/dashboard", `/candidates?job=${job}`, `/reviews?job=${job}`, `/interviews?job=${job}`]) {
    await page.goto(route);
    for (const width of (route.startsWith("/reviews") ? [320, 390, 768, 1280] : [390, 768, 1280])) {
      await page.setViewportSize({width, height: 850});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflows at ${width}px`);
    }
  }
  assert.deepEqual(errors, []);
  await page.getByRole("button", {name: "Sign out"}).click();
  await page.waitForURL("**/login");
  assert.equal((await page.request.get("/api/v1/reviews")).status(), 401);
  console.log("Recruitment smoke passed through shortlist and invitation preview. No email sent.");
} finally {
  await browser.close();
}
