/* Run with npm run test:browser after installing a Playwright browser. */
const {chromium} = require('playwright');
const {createServer} = require('node:http');
const {readFile} = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = process.env.DEMO_ROOT ? path.resolve(process.env.DEMO_ROOT) : path.resolve(__dirname, '..');
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.gif':'image/gif', '.cur':'image/x-icon'};
const server = createServer(async (req, res) => {
  try {
    // Exercise a repository subpath, as well as the relative iframe and media URLs.
    const route = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (!route.startsWith('/adventurecode/')) throw new Error('Not found');
    let filename = path.resolve(root, '.' + route.slice('/adventurecode'.length));
    if (!filename.startsWith(root + path.sep)) throw new Error('Not found');
    if (route.endsWith('/')) filename = path.join(filename, 'index.html');
    const content = await readFile(filename);
    res.writeHead(200, {'Content-Type':mime[path.extname(filename)] || 'application/octet-stream'}); res.end(content);
  } catch (_) { res.writeHead(404); res.end('Not found'); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {}), args:['--no-proxy-server']});
    const context = await browser.newContext({viewport:{width:1200,height:950}, reducedMotion:'reduce'});
    const page = await context.newPage();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => { if(response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    // The recovered experience must work without reaching a CDN or external API.
    await context.route('**/*', route => route.request().url().startsWith(origin) ? route.continue() : route.abort());
    await page.goto(origin + '/adventurecode/demo/');
    await page.waitForFunction(() => !document.getElementById('run').disabled);
    await page.locator('#run').click();
    assert.match(await page.locator('#status').textContent(), /Drag an arrow/);
    const frame = page.frames().find(f => f.url().endsWith('/assets/demo-blockly.html'));
    // Verify an actual mouse drag from the legacy flyout into its workspace.
    const block = await frame.locator('.blocklyPath').first().boundingBox();
    assert.ok(block);
    await page.mouse.move(block.x + block.width/2, block.y + block.height/2);
    await page.mouse.down();
    await page.mouse.move(block.x + 230, block.y + 50, {steps:20});
    await page.mouse.up();
    assert.equal(await frame.evaluate(() => Blockly.mainWorkspace.getTopBlocks(false).length), 1);
    const stage = (await frame.evaluateHandle(() => Blockly.mainWorkspace.getTopBlocks(false)[0].getSvgRoot())).asElement();
    const stageBox = await stage.boundingBox();
    const before = await frame.evaluate(() => Blockly.mainWorkspace.getTopBlocks(false)[0].getRelativeToSurfaceXY());
    await page.mouse.move(stageBox.x+stageBox.width/2,stageBox.y+stageBox.height/2);
    await page.mouse.down();
    await page.mouse.move(stageBox.x+93,stageBox.y+80,{steps:15}); await page.mouse.up();
    const after = await frame.evaluate(() => Blockly.mainWorkspace.getTopBlocks(false)[0].getRelativeToSurfaceXY());
    assert.notDeepEqual(after,before);
    await page.locator('#clear').click();
    for (let i=0; i<3; i++) {
      await page.locator('#adventure').selectOption(String(i));
      await page.locator('#example').click();
      if(i===2) {
        await frame.evaluate(() => Blockly.mainWorkspace.getTopBlocks(false)[0].setFieldValue('abc','n'));
        await page.locator('#run').click();
        assert.match(await page.locator('#status').textContent(), /whole numbers/);
        await page.locator('#example').click();
      }
      await page.locator('#run').click();
      await page.waitForFunction(() => document.getElementById('status').textContent.includes('Great job'));
    }
    console.log('PASS: real block drag and all three tutorials, including repeat validation');
    await page.locator('#example').click(); await page.locator('#run').click();
    await page.locator('#reset').click();
    await page.waitForTimeout(1000);
    assert.equal(await page.locator('#board button[data-cell="20"] img').count(), 1);
    assert.match(await page.locator('#status').textContent(), /Hero reset/);
    console.log('PASS: reset cancels pending movement');
    await page.locator('#adventure').selectOption('custom');
    await page.locator('input[value="wall"]').check();
    await page.locator('#board button[data-cell="1"]').click();
    assert.ok(await page.locator('#board button[data-cell="1"]').evaluate(el => el.classList.contains('wall')));
    await page.locator('#save').click();
    await page.locator('#hero').selectOption('cat');
    await page.locator('#load').click();
    assert.equal(await page.locator('#hero').inputValue(), 'dog');
    assert.ok(await page.locator('#board button[data-cell="1"]').evaluate(el => el.classList.contains('wall')));
    await page.reload(); await page.waitForFunction(() => !document.getElementById('run').disabled);
    await page.locator('#adventure').selectOption('custom'); await page.locator('#load').click();
    assert.ok(await page.locator('#board button[data-cell="1"]').evaluate(el => el.classList.contains('wall')));
    const downloadPromise = page.waitForEvent('download'); await page.locator('#download').click();
    const downloaded = await downloadPromise;
    await page.locator('#hero').selectOption('cat');
    await page.locator('#upload').setInputFiles(await downloaded.path());
    await page.waitForFunction(() => document.getElementById('hero').value === 'dog');
    assert.match(await page.locator('#status').textContent(), /Maze loaded/);
    console.log('PASS: maze edits, local persistence across reload, and file-sharing round trip');
    await page.locator('#upload').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{bad')});
    await page.waitForFunction(() => document.getElementById('status').textContent.includes('not valid JSON'));
    const maze = {map:Array(25).fill(0),start:[0,0],goal:[0,2],hero:'dog',target:'dogbowl',setting:'forest'};
    async function uploadScene(value) {
      await page.locator('#upload').setInputFiles({name:'maze.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'adventurecode-maze',version:1,maze:value}))});
      await page.waitForFunction(() => document.getElementById('status').textContent.includes('Maze loaded'));
    }
    await uploadScene(maze);
    // Reload replaces the iframe, so find its current instance for the remaining checks.
    const activeFrame = page.frames().find(f => f.url().endsWith('/assets/demo-blockly.html'));
    async function currentProgram(directions) {
      await activeFrame.evaluate(directions => {
        const ws=Blockly.mainWorkspace; ws.clear(); let previous;
        for(const d of directions) { const b=Blockly.Block.obtain(ws,'move_'+d); b.initSvg(); b.render(); if(previous)previous.nextConnection.connect(b.previousConnection); previous=b; }
      },directions);
    }
    await currentProgram(['west']); await page.locator('#run').click();
    await page.waitForFunction(() => document.getElementById('status').textContent.includes('the edge'));
    maze.map[1]=1; await uploadScene(maze);
    await currentProgram(['east']); await page.locator('#run').click();
    await page.waitForFunction(() => document.getElementById('status').textContent.includes('a wall'));
    maze.map[1]=0; await uploadScene(maze);
    await currentProgram(['east','east']); await page.locator('#run').click();
    await page.waitForFunction(() => document.getElementById('status').textContent.includes('You reached the goal'));
    console.log('PASS: malformed files, destination walls, board edges, and row-zero win');
    await page.locator('#adventure').selectOption('0'); await page.locator('#example').click();
    await page.screenshot({path:'/tmp/adventurecode-desktop.png',fullPage:true});
    await page.setViewportSize({width:390,height:844});
    await page.locator('#adventure').selectOption('custom');
    await page.screenshot({path:'/tmp/adventurecode-mobile.png',fullPage:true});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    const sizes = await page.locator('#board button').evaluateAll(cells => cells.map(c => ({w:c.clientWidth,h:c.clientHeight})));
    assert.ok(sizes.every(s => Math.abs(s.w-s.h) < 2));
    const A = require('../demo/model.js');
    for(const [folder, names] of [['heroes',A.heroes],['goals',A.goals],['settings',A.settings]]) {
      for(const name of names) assert.equal((await page.request.get(origin+'/adventurecode/2.0/app/assets/images/'+folder+'/'+name+'.png')).status(),200);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: 390px layout, square maze cells, no page errors or failed asset requests');
    await context.close();
  } finally { if(browser)await browser.close(); await new Promise(resolve=>server.close(resolve)); }
})().catch(error=>{console.error(error);process.exitCode=1;});
