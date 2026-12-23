function backupFile(name, workspace) {
  return { name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(workspace)) };
}

async function openComparison(tab, backup) {
  await tab.getByRole('button', { name: 'Release audit' }).click();
  await tab.getByText('Compare with an earlier backup', { exact: true }).click();
  await tab.locator('#comparison-file').setInputFiles(backupFile('baseline.json', backup));
  await tab.getByText('Comparison ready.', { exact: true }).waitFor();
}

async function downloadReport(tab) {
  const [download] = await Promise.all([
    tab.waitForEvent('download'),
    tab.getByRole('button', { name: 'Download change report' }).click()
  ]);
  const chunks = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString());
}

function summaryValue(tab, overview, label) {
  return tab.locator('#' + overview).getByText(label, { exact: true })
    .locator('xpath=following-sibling::dd').innerText();
}

export async function checkComparisonInBrowser(page, url = 'http://127.0.0.1:3000/') {
  const context = await page.context().browser().newContext({ acceptDownloads: true });
  try {
    const tab = await context.newPage();
    tab.setDefaultTimeout(8000);
    const backup = { version: 3, title: 'Review test', entries: [{
      id: 'test-a', title: 'Verify release', stage: 'Test', kind: 'Test', date: '2026-12-01', status: 'verified',
      artifact: { name: 'result.txt', size: 3, sha256: 'a'.repeat(64), state: 'pinned', checkedAt: '' }
    }] };
    await tab.addInitScript(workspace => {
      localStorage.setItem('proofdesk.workspace.v1', JSON.stringify(workspace));
      const read = File.prototype.arrayBuffer;
      // Hold the individual check until the backup comparison is visible.
      File.prototype.arrayBuffer = async function () {
        if (this.name === 'result.txt') await new Promise(resolve => { window.finishFileRead = resolve; });
        return read.call(this);
      };
    }, backup);
    await tab.goto(url);
    const [chooser] = await Promise.all([
      tab.waitForEvent('filechooser'),
      tab.getByRole('button', { name: 'Check proof file for Verify release' }).click()
    ]);
    await chooser.setFiles({ name: 'result.txt', mimeType: 'text/plain', buffer: Buffer.from('modified') });
    await tab.waitForFunction(() => typeof window.finishFileRead === 'function');
    await openComparison(tab, backup);
    await tab.evaluate(() => window.finishFileRead());
    await tab.waitForFunction(() =>
      JSON.parse(localStorage.getItem('proofdesk.workspace.v1')).entries[0].status === 'draft');

    const coverageLost = await summaryValue(tab, 'comparison-overview', 'Reviewed stage coverage lost');
    const pending = await summaryValue(tab, 'audit-overview', 'Claims pending review');
    const report = await downloadReport(tab);
    if (coverageLost !== 'Test' || pending !== '1' || report.lostStages.join() !== coverageLost) {
      throw new Error('Expected the audit and report to reflect the file mismatch. Got ' +
        JSON.stringify({ coverageLost, pending, exportedLostStages: report.lostStages }));
    }
    return { coverageLost, pending, exportedLostStages: report.lostStages };
  } finally {
    await context.close();
  }
}

export async function checkRestoreDuringComparison(page, url = 'http://127.0.0.1:3000/') {
  const context = await page.context().browser().newContext({ acceptDownloads: true });
  try {
    const tab = await context.newPage();
    tab.setDefaultTimeout(8000);
    const baseline = { version: 3, title: 'Original workspace', entries: [{
      id: 'test-a', title: 'Verify release', stage: 'Test', kind: 'Test', date: '2026-12-01',
      status: 'verified', proof: 'Sample result'
    }] };
    const replacement = { ...baseline, title: 'Restored workspace', entries: [] };
    await tab.addInitScript(workspace => {
      localStorage.setItem('proofdesk.workspace.v1', JSON.stringify(workspace));
      const read = File.prototype.text;
      // Hold the restore until the comparison has rendered against the original workspace.
      File.prototype.text = async function () {
        if (this.name === 'restore.json') await new Promise(resolve => { window.finishRestoreRead = resolve; });
        return read.call(this);
      };
    }, baseline);
    await tab.goto(url);
    await tab.getByText('Backup', { exact: true }).click();
    const [chooser] = await Promise.all([
      tab.waitForEvent('filechooser'),
      tab.locator('#import-backup').click()
    ]);
    await chooser.setFiles(backupFile('restore.json', replacement));
    await tab.waitForFunction(() => typeof window.finishRestoreRead === 'function');
    await openComparison(tab, baseline);
    tab.once('dialog', dialog => dialog.accept());
    await tab.evaluate(() => window.finishRestoreRead());
    await tab.waitForFunction(() =>
      JSON.parse(localStorage.getItem('proofdesk.workspace.v1')).title === 'Restored workspace');

    const projects = await tab.locator('#comparison-projects').innerText();
    const coverageLost = await summaryValue(tab, 'comparison-overview', 'Reviewed stage coverage lost');
    const removed = await summaryValue(tab, 'comparison-overview', 'Claims removed');
    const report = await downloadReport(tab);
    if (!projects.includes('Current: Restored workspace') || coverageLost !== 'Test' || removed !== '1' ||
        report.currentTitle !== replacement.title || report.lostStages.join() !== coverageLost ||
        String(report.counts.removed) !== removed) {
      throw new Error('Expected the audit and report to reflect the restored workspace. Got ' +
        JSON.stringify({ projects, coverageLost, removed, exportedTitle: report.currentTitle,
          exportedLostStages: report.lostStages, exportedRemoved: report.counts.removed }));
    }
    return { currentTitle: report.currentTitle, coverageLost, removed };
  } finally {
    await context.close();
  }
}
