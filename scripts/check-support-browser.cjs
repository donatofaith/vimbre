const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
(async () => {
  const { createServer } = await import("vite");
  const server = await createServer({
    server: { host: "127.0.0.1", port: 5173, strictPort: true },
  });
  await server.listen();
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
    });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const user = {
      id: randomUUID(),
      email: "handover@example.invalid",
      role: "authenticated",
      aud: "authenticated",
      email_confirmed_at: new Date().toISOString(),
      app_metadata: {},
      user_metadata: {},
    };
    const reviewer = {
      id: randomUUID(),
      full_name: "Sam Manager",
      role: "manager",
      department_id: null,
    };
    const company = {
      id: randomUUID(),
      name: "Operations company",
      created_by: user.id,
      team_mode: "small",
    };
    const profile = {
      id: user.id,
      company_id: company.id,
      full_name: "Alex Example",
      active: true,
      email: user.email,
      role: "hr_admin",
    };
    const fixture = require("./handover-fixture.cjs")(user, reviewer);
    const calls = [];
    let aiLimited = false;
    let aiCalls = 0;
    let failReply = false;
    let failDetail = false;
    let failSubmit = false;
    let approved = false,
      revoked = false;
    const now = new Date().toISOString();
    const tickets = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        ticket_number: 101,
        subject: "Invoice correction",
        category: "billing",
        status: "open",
        created_at: now,
        updated_at: now,
        first_reply_at: now,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        ticket_number: 102,
        subject: "Role cover dates",
        category: "how_to",
        status: "resolved",
        created_at: now,
        updated_at: now,
        first_reply_at: now,
      },
    ];
    const messages = [
      {
        id: "message-one",
        sender_kind: "customer",
        body: "Please check the invoice.",
        created_at: now,
      },
      {
        id: "message-two",
        sender_kind: "staff",
        body: "Which invoice needs a correction?",
        created_at: now,
      },
    ];
    await page.route("https://*.supabase.co/**", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      let args = {};
      try {
        args = req.postDataJSON() || {};
      } catch {}
      calls.push({ path: url.pathname, args });
      let body = {},
        status = 200;
      if (url.pathname.endsWith("/token"))
        body = {
          access_token: "fixture-token",
          refresh_token: "refresh",
          expires_in: 3600,
          token_type: "bearer",
          user,
        };
      else if (url.pathname.endsWith("/user")) body = user;
      else if (url.pathname.endsWith("/profiles"))
        body = req.headers().accept?.includes("vnd.pgrst.object")
          ? profile
          : [profile, reviewer];
      else if (url.pathname.endsWith("/companies")) body = company;
      else if (url.pathname.endsWith("/company_active_member_count")) body = 2;
      else if (url.pathname.endsWith("/my_invitation")) body = [];
      else if (url.pathname.endsWith("/console_customer_notices"))
        body = {
          ok: true,
          data: {
            unread: 1,
            items: [
              {
                id: "support-notice",
                title: "Support replied to your invoice request",
                body: "Open the request.",
                link: "/app/help?ticket=11111111-1111-4111-8111-111111111111",
                kind: "support",
                read_at: null,
              },
            ],
          },
        };
      else if (url.pathname.endsWith("/customer_support_access")) {
        const id = args.p_payload.ticket_id;
        if (args.p_action === "approve") approved = true;
        if (args.p_action === "revoke") revoked = true;
        body = {
          ok: true,
          data:
            id === tickets[0].id && !revoked
              ? [
                  {
                    id: "approval",
                    staff_name: "Taylor Support",
                    reason: "Check why reminder emails are not arriving.",
                    approved_at: approved ? now : null,
                    expires_at: approved
                      ? new Date(Date.now() + 1800000).toISOString()
                      : null,
                    revoked_at: null,
                  },
                ]
              : [],
        };
      } else if (url.pathname.endsWith("/customer_support")) {
        const action = args.p_action;
        if (action === "list") body = { ok: true, data: tickets };
        else if (action === "detail")
          body = failDetail
            ? { ok: false, code: "not_found" }
            : {
                ok: true,
                data: {
                  ticket: tickets.find(
                    (t) => t.id === args.p_payload.ticket_id,
                  ),
                  messages,
                },
              };
        else if (action === "reply") body = { ok: !failReply };
        else if (action === "submit") {
          body = failSubmit
            ? { ok: false, code: "rate_limited" }
            : { ok: true, ticket_number: 103 };
          if (!failSubmit)
            tickets.push({
              ...tickets[0],
              id: "ticket-three",
              ticket_number: 103,
              subject: args.p_payload.subject,
            });
        }
      } else if (url.pathname.endsWith("/handover_workspace")) {
        try {
          body = fixture.handle(args);
        } catch (e) {
          status = 500;
          body = { message: e.message };
        }
      } else if (url.pathname.endsWith("/handover_shared"))
        body =
          args.p_token === "fixture-share"
            ? {
                title: "Shared operations handover",
                sections: { summary: "Read-only report context" },
              }
            : null;
      else if (url.pathname.endsWith("/ai_allowance_summary"))
        body = {
          enabled: true,
          daily_requests: 1,
          daily_request_limit: 10,
          monthly_requests: 1,
          monthly_request_limit: 100,
        };
      else if (url.pathname.endsWith("/ai-run")) {
        aiCalls++;
        if (aiLimited) {
          status = 429;
          body = {
            ok: false,
            code: "limit_reached",
            message:
              "Your company has reached its AI limit. You can write manually.",
          };
        } else
          body = {
            ok: true,
            text: JSON.stringify({
              summary: "Keep reporting moving.",
              priorities: "Send the report first.",
              tasks: "Send report",
              decisions: "Keep monthly reviews",
              watch_outs: "Check the report deadline.",
            }),
            request_id: "fixture",
          };
      } else if (url.pathname.endsWith("/myday_preferences"))
        body = {
          timezone: "Africa/Lagos",
          reminder_time: "09:00",
          email_enabled: false,
          email_delivery_ready: false,
        };
      else if (
        url.pathname.endsWith("/myday_alerts") ||
        url.pathname.endsWith("/ai_models")
      )
        body = [];
      else if (url.pathname.endsWith("/myday_tasks"))
        body = {
          rows: [],
          count: 0,
          has_work: true,
          counts: {},
          context_waiting: [],
        };
      else if (url.pathname.endsWith("/work_notification_inbox"))
        body = { unread: 0, count: 0, items: [] };
      else if (url.pathname.endsWith("/chat_inbox"))
        body = { unread: 0, items: [] };
      else if (url.pathname.endsWith("/capture_notifications"))
        body = { count: 0, rows: [] };
      else if (url.pathname.endsWith("/role_workspace"))
        body =
          args.p_operation === "upcoming"
            ? { deadlines: [], review: false }
            : [];
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify(body),
      });
    });
    await page.goto("http://127.0.0.1:5173/login");
    await page
      .getByRole("button", { name: "Reject optional", exact: true })
      .click();
    await page.getByLabel("Email address", { exact: true }).fill(user.email);
    await page.getByLabel("Password", { exact: true }).fill("fixture-password");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page
      .getByRole("heading", { name: /^Good (morning|afternoon|evening),/ })
      .waitFor();
    await page.goto("http://127.0.0.1:5173/app/help");
    await page
      .getByRole("heading", { name: "Help and support", exact: true })
      .waitFor();
    assert.equal(
      await page
        .getByRole("heading", { name: "Help and support", exact: true })
        .evaluate((el) => getComputedStyle(el).color),
      "rgb(23, 36, 58)",
    );
    assert.equal(
      await page.getByRole("button", { name: "Help", exact: true }).count(),
      0,
    );
    await page.getByText("Contact by email", { exact: true }).click();
    assert.equal(
      await page
        .getByRole("link", { name: /Account and workspace support/ })
        .getAttribute("href"),
      "mailto:support@vimbre.com?subject=Vimbre%20support",
    );
    assert.equal(
      await page
        .getByRole("link", { name: /General enquiries/ })
        .getAttribute("href"),
      "mailto:hello@vimbre.com",
    );
    await page.getByText("Contact by email", { exact: true }).click();
    assert(await page.locator(".support-brand-icon svg").isVisible());
    await page.getByRole("button", { name: "View my requests" }).click();
    await page
      .getByRole("button", { name: /101.*Open.*Invoice correction/ })
      .click();
    await page
      .getByRole("heading", {
        name: "Support requests your approval",
        exact: true,
      })
      .waitFor();
    await page
      .getByRole("button", { name: "Allow for 30 minutes", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Account checks approved", exact: true })
      .waitFor();
    await page.getByText("Account checks approved", { exact: true }).click();
    await page
      .getByRole("button", { name: "Stop access now", exact: true })
      .click();
    await page
      .getByRole("heading", { name: "Account checks approved", exact: true })
      .waitFor({ state: "hidden" });
    await page
      .getByLabel("Reply to Vimbre Support")
      .fill("Invoice INV-2026-10");
    failReply = true;
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await page.getByRole("alert").waitFor();
    assert.equal(
      await page.getByLabel("Reply to Vimbre Support").inputValue(),
      "Invoice INV-2026-10",
    );
    await page
      .getByRole("button", { name: /102.*Closed.*Role cover dates/ })
      .click();
    await page.getByLabel("Reply to Vimbre Support").waitFor();
    assert.equal(
      await page.getByLabel("Reply to Vimbre Support").inputValue(),
      "",
    );
    await page
      .getByRole("button", { name: /101.*Open.*Invoice correction/ })
      .click();
    assert.equal(
      await page.getByLabel("Reply to Vimbre Support").inputValue(),
      "Invoice INV-2026-10",
    );
    failReply = false;
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await page.getByText("Reply sent to support.", { exact: true }).waitFor();
    await page.getByLabel("Reply to Vimbre Support").waitFor();
    assert.equal(
      await page.getByLabel("Reply to Vimbre Support").inputValue(),
      "",
    );
    await page.screenshot({
      path: "/tmp/vimbre-landing-support-desktop.png",
      fullPage: true,
    });
    await page
      .getByRole("button", { name: "New request", exact: true })
      .click();
    await page
      .getByLabel("Subject", { exact: true })
      .fill("Cannot submit handover");
    await page.getByLabel("Category", { exact: true }).selectOption("bug");
    await page
      .getByLabel("Message", { exact: true })
      .fill("The cover dates are not saving.");
    await page
      .getByRole("button", { name: "Back to requests", exact: true })
      .click();
    await page
      .getByRole("button", { name: "New request", exact: true })
      .click();
    assert.equal(
      await page.getByLabel("Subject", { exact: true }).inputValue(),
      "Cannot submit handover",
    );
    failSubmit = true;
    await page
      .getByRole("button", { name: "Send request", exact: true })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "three support tickets" })
      .waitFor();
    assert.equal(
      await page.getByLabel("Message", { exact: true }).inputValue(),
      "The cover dates are not saving.",
    );
    for (const width of [
      320, 360, 390, 430, 640, 768, 820, 834, 1024, 1180, 1280, 1366, 1440,
      1920,
    ]) {
      await page.setViewportSize({ width, height: 1000 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Support form overflow ${width}`,
      );
      const subject = await page
        .getByLabel("Subject", { exact: true })
        .boundingBox();
      assert(
        subject.width >= 180 && subject.x + subject.width <= width + 1,
        `Support field clipped ${width}`,
      );
    }
    await page.setViewportSize({ width: 360, height: 900 });
    const retryBounds = await page
      .getByRole("button", { name: "Retry", exact: true })
      .boundingBox();
    assert(
      retryBounds.width >= 64 &&
        retryBounds.height >= 40 &&
        retryBounds.height <= 72,
      "Support retry must remain a readable touch button",
    );
    await page.screenshot({
      path: "/tmp/vimbre-landing-support-form-360.png",
      fullPage: true,
    });
    assert.equal(await page.locator(".support-sidebar").isVisible(), false);
    assert(
      await page
        .getByLabel("Subject", { exact: true })
        .evaluate((el) => el.getBoundingClientRect().width > 200),
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    failSubmit = false;
    await page
      .getByRole("button", { name: "Send request", exact: true })
      .click();
    await page
      .getByText("Request received. Your ticket number is #103.", {
        exact: true,
      })
      .waitFor();
    await page
      .getByRole("button", { name: /101.*Open.*Invoice correction/ })
      .click();
    await page.getByLabel("Reply to Vimbre Support").waitFor();
    for (const width of [
      320, 360, 390, 430, 640, 768, 820, 834, 1024, 1180, 1280, 1366, 1440,
      1920,
    ]) {
      await page.setViewportSize({ width, height: 1000 });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Support conversation overflow ${width}`,
      );
    }
    await page.setViewportSize({ width: 360, height: 900 });
    await page.screenshot({
      path: "/tmp/vimbre-landing-support-chat-360.png",
      fullPage: true,
    });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page
      .getByRole("button", { name: "Back to messages", exact: true })
      .click();
    failDetail = true;
    await page
      .getByRole("button", { name: /102.*Closed.*Role cover dates/ })
      .click();
    await page
      .getByRole("alert")
      .filter({ hasText: "could not be found" })
      .waitFor();
    failDetail = false;
    await page
      .getByRole("button", { name: "Retry conversation", exact: true })
      .click();
    await page.getByLabel("Reply to Vimbre Support").waitFor();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: /Notifications/ }).click();
    await page
      .getByRole("dialog", { name: "Notifications", exact: true })
      .getByRole("link")
      .filter({ hasText: "Support replied to your invoice request" })
      .click();
    await page
      .getByRole("heading", { name: "Invoice correction", exact: true })
      .waitFor();
    assert(
      new URL(page.url()).searchParams.get("ticket") ===
        "11111111-1111-4111-8111-111111111111",
    );
    await page
      .getByRole("button", { name: "Back to messages", exact: true })
      .click();
    await page.getByRole("button", { name: /Notifications/ }).click();
    await page
      .getByRole("dialog", { name: "Notifications", exact: true })
      .getByRole("link")
      .filter({ hasText: "Support replied to your invoice request" })
      .click();
    await page
      .getByRole("heading", { name: "Invoice correction", exact: true })
      .waitFor();
    assert.equal(aiCalls, 0);
    assert.deepEqual(errors, []);
    console.log("Support inbox and same-page notification links passed");
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
