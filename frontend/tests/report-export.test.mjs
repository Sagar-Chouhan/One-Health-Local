import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import ExcelJS from "exceljs";

test("workbook downloads match the searched report", async t => {
  const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: "custom" });
  t.after(() => server.close());
  const { reportService, REPORT_OPTIONS, validateReport } = await server.ssrLoadModule(
    "/src/features/cohv-module/Report/report.service.js"
  );
  let blob, filename;
  t.mock.method(URL, "createObjectURL", value => { blob = value; return "blob:test"; });
  const previous = globalThis.document;
  t.after(() => { globalThis.document = previous; });
  globalThis.document = {
    body: { appendChild() {} },
    createElement: () => ({ click() { filename = this.download; }, remove() {} }),
  };
  const period = { from: "2026-11-01", to: "2026-11-03" };
  const read = async () => {
    assert.ok(filename.endsWith(".xlsx"));
    assert.ok(filename.includes(period.from) && filename.includes(period.to));
    return new ExcelJS.Workbook().xlsx.load(await blob.arrayBuffer());
  };
  const summary = { total_visits: 12, trainings_imparted: 4, trainings_attended: 8,
    referrals: 6, referrals_followup: 2, success_stories: 3 };
  await reportService.exportExcel(period.from, period.to, { name: "Team" }, summary);
  const book = await read();
  const counts = Object.fromEntries(book.worksheets[0].getSheetValues().slice(2).map(row => row.slice(1)));
  assert.equal(counts["Trainings imparted"], 4);
  assert.equal(counts["Trainings attended"], 8);
  assert.equal(counts["Completed follow-ups"], 4);
  assert.equal(counts["Success stories"], 3);
  for (const { value, label } of REPORT_OPTIONS.filter(option => option.module)) {
    const data = { report_type: value, period, title: label, columns: ["Record"],
      rows: [[value]], activity_columns: ["Count"], activity: [[1]],
      volunteer_columns: ["Volunteer"], volunteers: [["Volunteer A"]] };
    assert.throws(() => validateReport("wrong", data));
    await reportService.exportModuleExcel(validateReport(value, data));
    const workbook = await read();
    assert.equal(workbook.worksheets[0].name, value);
    assert.equal(workbook.worksheets[0].getCell("A2").value, value);
    assert.equal(workbook.getWorksheet("Activity").getCell("A2").value, 1);
    assert.equal(workbook.getWorksheet("Volunteers").getCell("A2").value, "Volunteer A");
  }
  await reportService.exportModuleExcel({ report_type: "event", period, columns: ["Event"],
    rows: [], activity_columns: ["Count"], activity: [], volunteer_columns: ["Volunteer"], volunteers: [] });
  assert.equal((await read()).worksheets[0].rowCount, 1);
});
