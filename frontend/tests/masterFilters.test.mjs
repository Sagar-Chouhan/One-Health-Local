import test from "node:test";
import assert from "node:assert/strict";
import { apiUrl } from "../src/lib/http.js";

test("master search preserves all filters including false across pages", () => {
  const params = new URLSearchParams({ q: "A & B", page: "2", page_size: "25" });
  params.append("filters", "department_id:3");
  params.append("filters", "is_active:false");
  const { searchParams } = apiUrl("/api/masters/example", params);
  assert.deepEqual([...searchParams], [...params]);
});
