const pw = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')

const base = 'http://127.0.0.1:8147/'

function equalBits(a, b, label) {
  assert.equal(a.length, b.length, `${label}: length`)
  for (let i = 0; i < a.length; i++) {
    assert.equal(a[i], b[i], `${label}: index ${i}`)
  }
  console.log(`${label}: PASS (${a.length} values)`)
}

function readWav(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8)

  let format, channels, rate, bits, count, pcm

  for (let p = 12; p + 8 <= bytes.length;) {
    const tag = bytes.toString('ascii', p, p + 4)
    const size = bytes.readUInt32LE(p + 4)
    const start = p + 8

    assert.ok(start + size <= bytes.length)

    if (tag === 'fmt ') {
      format = bytes.readUInt16LE(start)
      channels = bytes.readUInt16LE(start + 2)
      rate = bytes.readUInt32LE(start + 4)
      bits = bytes.readUInt16LE(start + 14)
    }

    if (tag === 'fact') {
      count = bytes.readUInt32LE(start)
    }

    if (tag === 'data') {
      assert.equal(size % 4, 0)
      pcm = new Uint32Array(size / 4)
      for (let i = 0; i < pcm.length; i++) {
        pcm[i] = bytes.readUInt32LE(start + i * 4)
      }
    }

    p = start + size + (size % 2)
  }

  assert.equal(format, 3)
  assert.equal(channels, 1)
  assert.equal(bits, 32)
  assert.ok(pcm && pcm.length > 0)
  assert.equal(count, pcm.length)

  return {rate, pcm}
}

async function run(engine) {
  const chrome = engine === 'chromium'

  const browser = await pw[engine].launch(chrome ? {
    channel: 'chrome',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream'
    ]
  } : {})

  try {
    const page = await browser.newPage({
      permissions: ['microphone'],
      acceptDownloads: true
    })

    page.setDefaultTimeout(30000)

    const errors = []
    page.on('pageerror', e => errors.push(String(e)))

    // Observe the actual worker messages without changing app code.
    await page.addInitScript(() => {
      window.__audit = {
        input: [],
        output: []
      }

      const NativeWorker = window.Worker

      window.Worker = class extends NativeWorker {
        constructor(...args) {
          super(...args)

          this.addEventListener('message', ({data}) => {
            if (data.values) {
              window.__audit.output.push(
                Object.fromEntries(
                  Object.entries(data.values).map(
                    ([key, value]) => [key, Array.from(value)]
                  )
                )
              )
            }
          })
        }

        postMessage(data, ...args) {
          const entry = {
            cmd: data.cmd,
            rate: data.rate
          }

          if (data.pcm instanceof Float32Array) {
            entry.bits = Array.from(new Uint32Array(
              data.pcm.buffer,
              data.pcm.byteOffset,
              data.pcm.length
            ))
          }

          window.__audit.input.push(entry)

          return super.postMessage(data, ...args)
        }
      }
    })

    await page.goto(base)
    await page.waitForSelector('#pick:enabled')

    assert.equal(
      await page.locator('#download-wav').isVisible(),
      false
    )

    // Microphone -> streaming analysis.
    await page.click('#mic')
    await page.waitForSelector('#mic[data-active="true"]')
    await page.waitForTimeout(3000)
    await page.click('#mic')
    await page.waitForSelector('#pick:enabled')

    assert.equal(await page.innerText('#status'), '')
    assert.match(await page.innerText('#metrics'), /Live Stream/)

    const live = await page.evaluate(() => window.__audit)

    const begin = live.input.find(x => x.cmd === 'begin')
    assert.ok(begin)

    const captured = live.input
      .filter(x => x.cmd === 'push')
      .flatMap(x => x.bits)

    assert.ok(captured.length > 0)
    assert.equal(live.output.length, 1)

    console.log(`\n${engine}`)
    console.log(`Captured: ${captured.length} samples`)
    console.log(`Sample rate: ${begin.rate} Hz`)

    // Download the WAV through the actual UI.
    const button = page.locator('#download-wav')

    assert.ok(await button.isVisible())
    assert.ok(await button.isEnabled())

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button.click()
    ])

    assert.match(download.suggestedFilename(), /\.wav$/)

    const path = `build/${engine}-microphone.wav`
    await download.saveAs(path)

    const wav = readWav(await fs.readFile(path))

    assert.equal(wav.rate, begin.rate)

    equalBits(
      captured,
      wav.pcm,
      'Worker PCM / saved WAV'
    )

    // Reload the downloaded WAV through the file input.
    await page.evaluate(() => {
      window.__audit.input = []
      window.__audit.output = []
    })

    await page.setInputFiles('#file', path)
    await page.waitForSelector('#pick:enabled')

    assert.equal(await page.innerText('#status'), '')
    assert.equal(await button.isVisible(), false)

    const reloaded = await page.evaluate(() => window.__audit)
    const batch = reloaded.input.find(x => x.cmd === 'batch')

    assert.ok(batch)
    assert.equal(batch.rate, begin.rate)

    equalBits(
      captured,
      batch.bits,
      'Worker PCM / reloaded PCM'
    )

    // Compare all acoustic feature arrays.
    assert.equal(reloaded.output.length, 1)

    const a = live.output[0]
    const b = reloaded.output[0]

    assert.deepEqual(
      Object.keys(a).sort(),
      Object.keys(b).sort()
    )

    for (const key of Object.keys(a)) {
      assert.deepEqual(b[key], a[key], key)
      console.log(`Feature ${key}: PASS`)
    }

    assert.deepEqual(errors, [])

    console.log(`${engine}: ALL PASS`)
  } finally {
    await browser.close()
  }
}

;(async () => {
  await fs.mkdir('build', {recursive: true})

  for (const engine of ['chromium', 'webkit']) {
    try {
      await run(engine)
    } catch (e) {
      console.error(`${engine}: FAIL`, e)
      process.exitCode = 1
    }
  }
})()
