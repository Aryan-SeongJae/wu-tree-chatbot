// Bilingual interaction checks against the deterministic browser_app fixture.
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(path.join(root, 'frontend/package.json'));
const { chromium, expect } = require('@playwright/test');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({ headless: true, executablePath: existsSync(chrome) ? chrome : undefined });
const output = path.join(root, 'state/improve-v5/browser');
await mkdir(output, { recursive: true });
const checks = [], errors = [];
const typography = locator => locator.evaluateAll(elements => elements.map(el => {
  const {fontFamily, fontSize, fontWeight, lineHeight, letterSpacing} = getComputedStyle(el);
  return {fontFamily, fontSize, fontWeight, lineHeight, letterSpacing};
}));
async function checkLegacyTreeQuestions(page) {
  // These two old catalog entries cover a single wisteria and a two-tree story.
  const api = /\/api\/(?:catalog|entries\/\d+)\?lang=/;
  await page.route(api, async route => {
    const response = await route.fetch();
    const data = await response.json();
    if (data.entries) data.entries = data.entries.filter(card => [2,96].includes(card.entry_no));
    for (const card of data.entries ?? [data.card]) {
      delete card.ask_question;
      delete card.item_questions;
    }
    await route.fulfill({response, json:data});
  });
  await page.goto('/');
  const button = name => page.getByRole('button', {name, exact:true});
  const composer = page.locator('.composer textarea');
  await button('下一棵树').click();
  await expect(page.locator('.showcase-caption strong')).toHaveText('龙柏');
  await page.locator('.showcase-story').click();
  await page.locator('.story-reading').getByRole('button',{name:'问问这棵树'}).click();
  await expect(composer).toHaveValue('介绍一下金庭镇三官殿的龙柏。');
  await button('返回问答').click();
  await button('古树目录').click();
  await page.getByRole('textbox',{name:'搜索古树目录'}).fill('小云栖寺');
  await page.locator('.catalog-card').click();
  await expect(page.locator('.tree-detail h2')).toHaveText('紫藤');
  await button('问问这棵树').click();
  await expect(composer).toHaveValue('介绍一下虞山街道小云栖寺的紫藤。');
  await expect(composer).toBeFocused();
  await expect(button('发送问题')).toBeEnabled();
  await button('EN').click();
  await expect(composer).toHaveValue('Tell me about the Chinese Wisteria at Xiaoyunqi Temple, Yushan Subdistrict, Changshu City.');
  await composer.fill('我的紫藤问题');
  await button('中').click();
  await expect(composer).toHaveValue('我的紫藤问题');
  await expect(page.locator('.tree-detail h2')).toHaveText('紫藤');
  await page.unrouteAll({behavior:'wait'});
}
try {
  for (const viewport of [{width:1440,height:1000},{width:390,height:844}]) {
    const context = await browser.newContext({ baseURL: process.env.TEST_BASE_URL || 'http://127.0.0.1:8124', viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const sent = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (r.method() === 'POST' && r.url().endsWith('/messages')) sent.push(r.postDataJSON()); });
    await checkLegacyTreeQuestions(page);
    expect(sent).toHaveLength(0);
    await page.goto('/');
    await expect(page.locator('.welcome h1')).toHaveText(/^一棵树，\s*一段吴中往事。$/);
    await expect(page.locator('.showcase-story')).toContainText('司徒庙');
    const welcomeType = page.locator('.welcome h1, .showcase-caption strong, .composer textarea');
    const chineseType = await typography(welcomeType);
    await page.getByRole('button', {name:'EN',exact:true}).click();
    await expect(page.locator('html')).toHaveAttribute('lang','en');
    await expect(page.locator('.welcome h1')).toHaveText(/^A tree,\s*a story of Wuzhong\.$/);
    await expect(page.locator('.showcase-story')).toContainText('Situ Temple');
    expect(await typography(welcomeType)).toEqual(chineseType);
    await page.screenshot({path:path.join(output,`welcome-en-${viewport.width}.png`)});
    await page.locator('.showcase-story').click();
    await expect(page.getByRole('heading',{name:'Qing, Qi, Gu and Guai'})).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button',{name:'EN',exact:true})).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.showcase-story')).toHaveCount(1);
    await page.getByRole('button',{name:'Open navigation'}).click();
    await page.locator('.catalog-nav').click();
    await expect(page.getByRole('dialog',{name:'Tree catalog'})).toBeVisible();
    const search = page.getByRole('textbox',{name:'Search the catalog'});
    await search.fill('Sanguan');
    await expect(page.locator('.catalog-card')).toHaveCount(1);
    await expect(page.locator('.catalog-hook')).toBeVisible();
    await page.locator('.catalog-card').click();
    await expect(page.locator('.tree-hook').first()).toBeVisible();
    await expect(page.locator('.tree-detail')).toContainText('Dragon Juniper');
    await page.screenshot({path:path.join(output,`card-en-${viewport.width}.png`)});
    const composer = page.locator('.composer textarea');
    await page.getByRole('button',{name:'Ask about this tree'}).click();
    await expect(composer).toHaveValue(/^Tell me about the Camphor Tree.*Dragon Juniper at Sanguan Hall/);
    expect(await composer.inputValue()).not.toMatch(/\p{Script=Han}/u);
    await page.getByRole('button',{name:'中',exact:true}).click();
    const bothTrees = '介绍一下金庭镇爱国村东湾井场的香樟和金庭镇三官殿的龙柏。';
    await expect(composer).toHaveValue(bothTrees);
    if(viewport.width < 600) await page.getByRole('button',{name:'打开原文出处'}).click();
    await expect(page.locator('.tree-detail h2')).toHaveText('香樟');
    await page.getByRole('button',{name:'问问这棵树'}).click();
    await expect(composer).toHaveValue(bothTrees);
    await composer.fill('我想自己问：这两棵树在哪里？');
    await page.getByRole('button',{name:'EN',exact:true}).click();
    await expect(composer).toHaveValue('我想自己问：这两棵树在哪里？');
    const input=page.getByRole('textbox',{name:'Ask Shuyu'});
    await input.fill('How old is the Dragon Juniper at Sanguan Hall?');
    await page.getByRole('button',{name:'Send question'}).click();
    await expect(page.locator('.answer-body')).toContainText('1,500');
    await expect(input).toBeEnabled();
    await expect(page.locator('.followup-chips button')).toHaveCount(3);
    expect(sent[0].lang).toBe('en');
    await page.locator('.citation').first().click();
    await expect(page.locator('.source-detail')).toContainText('Dragon Juniper');
    await expect(page.locator('.page-label')).toContainText('Book of Ancient Trees, p. 76');
    await expect(page.locator('.source-footer')).toHaveText('AI reviewed passage by passage · No human sign-off');
    await page.locator('.original-translation summary').click();
    await expect(page.locator('.original-translation')).toContainText('三官殿');
    if(viewport.width < 600) await page.getByRole('button',{name:'Close sources',exact:true}).click();
    const shown = new Set();
    for (let click = 0; click < 6; click++) {
      const chips = page.locator('.followup-chips button');
      const labels = (await chips.allTextContents()).map(x => x.trim());
      expect(labels.length).toBeGreaterThan(0);
      expect(labels.length).toBeLessThanOrEqual(3);
      for (const label of labels) {
        expect(shown.has(label)).toBe(false);
        shown.add(label);
      }
      const next = labels[0];
      await chips.first().click();
      await expect(page.locator('.message.assistant')).toHaveCount(click + 2);
      await expect(input).toBeEnabled();
      await expect(page.locator('.followup-chips')).toHaveCount(1);
      expect(sent[click + 1].text).toBe(next);
      expect(sent[click + 1].lang).toBe('en');
    }
    for (const label of await page.locator('.followup-chips button').allTextContents())
      expect(shown.has(label.trim())).toBe(false);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({path:path.join(output,`answer-en-${viewport.width}.png`)});
    const answerType = await typography(page.locator('.answer-body'));
    await page.getByRole('button',{name:'中',exact:true}).click();
    await expect(page.getByRole('textbox',{name:'向树语提问'})).toBeVisible();
    expect(await typography(page.locator('.answer-body'))).toEqual(answerType);
    await page.reload();
    await expect(page.getByRole('button',{name:'中',exact:true})).toHaveAttribute('aria-pressed','true');
    // A saved English answer contains its original evidence, with no composer templates.
    await expect(page.locator('.answer-body').last()).toContainText('1,500');
    await page.locator('.citation').last().click();
    await page.getByRole('button',{name:/^相关古树/}).click();
    await expect(page.locator('.tree-detail h2')).toHaveText('龙柏');
    await page.getByRole('button',{name:'问问这棵树'}).click();
    const focusedZh = '介绍一下金庭镇三官殿的龙柏。';
    const focusedEn = 'Tell me about the Dragon Juniper at Sanguan Hall, Jinting Town, Wuzhong District.';
    await expect(composer).toHaveValue(focusedZh);
    // Reject this send before acceptance. Its restored automatic draft can still change language.
    await page.route('**/api/conversations/*/messages', route => route.fulfill({
      status: 503, contentType: 'application/json', body: '{}',
    }), {times: 1});
    await page.getByRole('button',{name:'发送问题'}).click();
    await expect(composer).toHaveValue(focusedZh);
    await expect(composer).toBeEnabled();
    expect(sent.at(-1)).toMatchObject({lang:'zh',text:focusedZh});
    await page.getByRole('button',{name:'EN',exact:true}).click();
    await expect(composer).toHaveValue(focusedEn);
    await page.getByRole('button',{name:'Send question'}).click();
    await expect(page.locator('.user-bubble').last()).toHaveText(focusedEn);
    await expect(composer).toBeEnabled();
    expect(sent.at(-1)).toMatchObject({lang:'en',text:focusedEn});
    checks.push({width:viewport.width,languagePersistence:true,catalogAndHooks:true,staticBilingualSources:true,translationReviewLabel:true,followupClick:true,sixClicksNoRepeatedSuggestions:true,noOverflow:true,localizedTreeDrafts:true,legacyTreeDrafts:true,manualDraftPreserved:true,historicalItemFocus:true,consistentTypography:true});
    await context.close();
  }
  expect(errors).toEqual([]);
  await writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,checks,errors},null,2));
  console.log(JSON.stringify({passed:true,checks,errors}));
} finally { await browser.close(); }
