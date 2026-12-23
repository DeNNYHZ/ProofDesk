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
    await tab.getByRole('button', { name: 'Release audit' }).click();
    await tab.getByText('Compare with an earlier backup', { exact: true }).click();
    await tab.locator('#comparison-file').setInputFiles({
      name: 'baseline.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))
    });
    await tab.getByText('Comparison ready.', { exact: true }).waitFor();
    await tab.evaluate(() => window.finishFileRead());
    await tab.waitForFunction(() =>
      JSON.parse(localStorage.getItem('proofdesk.workspace.v1')).entries[0].status === 'draft');

    const coverageLost = await tab.locator('#comparison-overview dt').filter({ hasText: 'Reviewed stage coverage lost' })
      .locator('xpath=following-sibling::dd').innerText();
    const pending = await tab.locator('#audit-overview dt').filter({ hasText: 'Claims pending review' })
      .locator('xpath=following-sibling::dd').innerText();
    const [download] = await Promise.all([
      tab.waitForEvent('download'),
      tab.getByRole('button', { name: 'Download change report' }).click()
    ]);
    const chunks = [];
    for await (const chunk of await download.createReadStream()) chunks.push(chunk);
    const report = JSON.parse(Buffer.concat(chunks).toString());
    if (coverageLost !== 'Test' || pending !== '1' || report.lostStages.join() !== coverageLost) {
      throw new Error('Expected the audit and report to reflect the file mismatch. Got ' +
        JSON.stringify({ coverageLost, pending, exportedLostStages: report.lostStages }));
    }
    return { coverageLost, pending, exportedLostStages: report.lostStages };
  } finally {
    await context.close();
  }
}
