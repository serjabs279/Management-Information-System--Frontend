/**
 * Runs one Playwright workflow on a Browserless managed browser.
 *
 * Usage: put BROWSERLESS_TOKEN in .env (see .env.example), then run
 * `npm run browserless:check`. No local browser is needed: Chromium runs at Browserless.
 */
import { chromium } from 'playwright-core'

const DEFAULT_ENDPOINT = 'wss://production-sfo.browserless.io'
const TOKEN = (process.env.BROWSERLESS_TOKEN || '').trim()
const ENDPOINT = process.env.BROWSERLESS_ENDPOINT || DEFAULT_ENDPOINT
const TARGET_URL = process.env.BROWSERLESS_TARGET_URL || 'https://example.com/'

function buildBrowserlessEndpoint(token) {
  const url = new URL(ENDPOINT)
  url.searchParams.set('token', token)
  return url.toString()
}

// The token travels in the endpoint URL, so keep it out of every printed line.
function redact(text, token) {
  return String(text).split(token).join('***')
}

if (!TOKEN) {
  console.error('BROWSERLESS_TOKEN is not set. Copy the token from https://browserless.io/account/ into .env, then retry.')
  process.exitCode = 1
} else {
  let browser

  try {
    browser = await chromium.connectOverCDP(buildBrowserlessEndpoint(TOKEN))

    // connectOverCDP inherits the launch settings of the remote browser; use its default context.
    const context = browser.contexts()[0] ?? (await browser.newContext())
    const page = await context.newPage()

    await page.goto(TARGET_URL, { waitUntil: 'domcontentloaded' })

    console.log(`Browserless answered: "${await page.title()}" at ${page.url()}`)
  } catch (error) {
    console.error(`Browserless did not answer: ${redact(error?.message ?? error, TOKEN)}`)
    process.exitCode = 1
  } finally {
    await browser?.close()
  }
}