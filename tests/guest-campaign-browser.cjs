const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  fs = require('node:fs')
;(async () => {
  const http = require('node:http').createServer((req, res) => {
    let f = new URL(req.url, 'http://localhost').pathname
    if (f.endsWith('/')) f += 'index.html'
    const file = path.resolve('dist', '.' + f)
    if (!file.startsWith(path.resolve('dist') + '/') || !fs.existsSync(file)) {
      res.writeHead(404)
      return res.end()
    }
    res.setHeader(
      'Content-Type',
      {
        js: 'text/javascript',
        html: 'text/html',
        css: 'text/css',
        json: 'application/json',
        svg: 'image/svg+xml',
        webp: 'image/webp',
        png: 'image/png',
      }[f.split('.').pop()] || 'application/octet-stream',
    )
    fs.createReadStream(file).pipe(res)
  })
  await new Promise((r) => http.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + http.address().port + '/'
  const b = await chromium.launch()
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  p.setDefaultTimeout(20000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  try {
    await p.goto(url)
    await p.waitForSelector('.route-stage')
    assert.match(await p.innerText('.route-stage'), /First Battle/i)
    // Settings alone do not mean the visitor has seen or dismissed training.
    await p.evaluate(() => {
      localStorage.removeItem('relay.first-visit-tutorial.v1')
      localStorage.setItem('relay.settings.v1', '{}')
    })
    await p.goto(url + 'campaign/')
    await p.waitForSelector('.route-stage')
    assert.match(await p.innerText('.route-stage'), /First Battle/i)
    await p.reload()
    await p.tap('#battle')
    await p.waitForSelector('#ferry-lesson:not([hidden])')
    await p.tap("#lesson-pause")
    await p.tap("#exit-tutorial")
    await p.waitForSelector(".route-stage")
    // Model a returning graduate using the real lesson completion markers.
    await p.evaluate(() => {
      localStorage.setItem('relay.school.1:guest:', JSON.stringify({
        seen: [1, 2, 3, 4].map(n => 'battle:' + n),
      }))
      localStorage.setItem('relay.first-visit-tutorial.v1', 'completed')
    })
    await p.goto(url)
    await p.tap('#battle')
    await p.tap('#play-create')
    await p.waitForURL('**/campaign/')
    await p.tap('[data-pick="0"]')
    await p.tap('[data-confirm]')
    await p.waitForSelector('.campaign-map')
    console.log('map')
    await p.reload()
    await p.tap('[data-rival]:enabled')
    await p.waitForURL('**/?campaign=battle')
    await p.waitForSelector('#battle-entry', { state: 'detached' })
    await p.locator('.deploy-card.ready').first().tap()
    await p.locator('[data-hex].available').first().tap()
    await p.waitForFunction(async () => {
      const { cabinet: c } = await (
        await import('/campaign/session.js')
      ).openCampaignSession()
      return c.resumeCampaign()?.state.history.length === 1
    })
    const state = () =>
      p.evaluate(async () => {
        const { cabinet: c } = await (
          await import('/campaign/session.js')
        ).openCampaignSession()
        return [
          c.campaign().starterFaction,
          c.resumeCampaign()?.state.history.length,
        ]
      })
    console.log(await state())
    await p.reload()
    await p.waitForSelector('#ff-readings .ff-hp')
    assert.deepEqual(await state(), ['robots', 1])
    console.log('deployment restored')
    await p.goto(url + 'campaign/')
    const proof = require(
      process.cwd() + '/tests/ultimate-campaign-wins.json',
    )[0][0]
    const won = await p.evaluate(async (proof) => {
      const { cabinet: c } = await (
        await import('/campaign/session.js')
      ).openCampaignSession()
      const active = c.resumeCampaign()
      await c.abandonCampaign(active.runId)
      const run = await c.startCampaign(proof.opponentId)
      let state = run.initial,
        i = 0
      for (let n = 0; n < 250 && state.phase !== 'ended'; n++) {
        const cmd = state.activeTeam === 'S' ? proof.commands[i++] : undefined
        state = (await c.campaignTurn(run.runId, cmd)).state
      }
      return [
        state.winner,
        c.snapshot().campaign.clears,
        c.snapshot().generals.mechanarch.xp,
      ]
    }, proof)
    console.log(won)
    assert.equal(won[0], 'S')
    assert.ok(won[2] > 0)
    await p.evaluate(() => {
      localStorage.removeItem('relay.first-visit-tutorial.v1')
      localStorage.setItem(
        'relay.settings.v1',
        JSON.stringify({ tutorialComplete: true }),
      )
    })
    await p.reload()
    await p.waitForSelector('.campaign-map')
    assert.deepEqual(
      await p.evaluate(async () => {
        const { cabinet: c } = await (
          await import('/campaign/session.js')
        ).openCampaignSession()
        return [c.snapshot().campaign.clears, c.snapshot().generals.mechanarch.xp]
      }),
      [[proof.opponentId], won[2]],
    )
    assert.deepEqual(errors, [])
    console.log('PASS saved win')
  } catch (e) {
    console.log(
      e.message.slice(0, 350),
      p.url(),
      (await p.innerText('body')).slice(-550),
    )
    process.exitCode = 1
  } finally {
    await b.close()
    http.close()
  }
})()
