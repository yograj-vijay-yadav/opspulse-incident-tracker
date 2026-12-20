import { describe, test } from "node:test";
import assert from "node:assert/strict";

const API_URL = (process.env.API_URL || "http://localhost:5000/api").replace(/\/$/, "");
const FAKE_OBJECT_ID = "64b7f0c2a1b2c3d4e5f60718";

const request = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  return { status: response.status, body };
};

describe("OpsPulse API smoke tests", () => {
  test("1. GET /health reports API and database status", async () => {
    const { status, body } = await request("/health");

    assert.equal(status, 200);
    assert.equal(body.status, "ok");
    assert.equal(body.service, "OpsPulse API");
    assert.equal(
      body.database,
      "connected",
      "MongoDB must be running for these integration-style smoke tests"
    );
  });

  test("2. Creating an incident with invalid data returns 400 with structured errors", async () => {
    const { status, body } = await request("/incidents", {
      method: "POST",
      body: JSON.stringify({ title: "", service: "", description: "", severity: "P9" }),
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, "Validation failed");
    assert.ok(Array.isArray(body.errors));

    const fields = body.errors.map((error) => error.field);
    assert.ok(fields.includes("title"));
    assert.ok(fields.includes("service"));
    assert.ok(fields.includes("description"));
    assert.ok(fields.includes("severity"));
    for (const error of body.errors) {
      assert.equal(typeof error.message, "string");
    }
  });

  test("3. Updating an incident with invalid data returns 400", async () => {
    const { status, body } = await request(`/incidents/${FAKE_OBJECT_ID}`, {
      method: "PUT",
      body: JSON.stringify({ severity: "P9", status: "Closed" }),
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, "Validation failed");
    assert.ok(Array.isArray(body.errors));

    const fields = body.errors.map((error) => error.field);
    assert.ok(fields.includes("severity"));
    assert.ok(fields.includes("status"));
  });

  test("4. Invalid incident ObjectId returns 400", async () => {
    const getResult = await request("/incidents/not-a-valid-id");
    assert.equal(getResult.status, 400);
    assert.equal(getResult.body.success, false);
    assert.equal(getResult.body.message, "Invalid incident ID format");

    const deleteResult = await request("/incidents/not-a-valid-id", { method: "DELETE" });
    assert.equal(deleteResult.status, 400);
    assert.equal(deleteResult.body.success, false);
  });

  test("5. Unknown route returns 404", async () => {
    const { status, body } = await request("/this-route-does-not-exist");

    assert.equal(status, 404);
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/);
  });

  test("6. Adding an empty note returns 400", async () => {
    const { status, body } = await request(`/incidents/${FAKE_OBJECT_ID}/notes`, {
      method: "POST",
      body: JSON.stringify({ text: "   " }),
    });

    assert.equal(status, 400);
    assert.equal(body.success, false);
    assert.equal(body.message, "Validation failed");
    assert.equal(body.errors[0].field, "text");
  });
});
