import { expect, test } from "@playwright/test";

test("the media proxy route is outside the locale redirect", async ({
  request,
}) => {
  const response = await request.post("/api/media", {
    data: { url: "" },
    headers: { Accept: "application/json" },
    maxRedirects: 0,
    failOnStatusCode: false,
  });

  expect(response.status()).toBe(400);
  expect(response.headers()["content-type"]).toContain("application/json");
  await expect(response.json()).resolves.toMatchObject({
    status: "error",
    error: { code: "error.api.link.missing" },
  });
});
