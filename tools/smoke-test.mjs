import fs from 'fs';
import { JSDOM } from 'jsdom';

const pages = {
  'index.html': { need: ['shieldReadout','processStepsGrid','processDetailBox','faqAccordion','requirementForm','serviceSelect','featuredSpotlight'],
                  js: ['config','data','core','app'], expect: w => w.document.querySelectorAll('#faqAccordion .faq-toggle-btn').length },
  'work/index.html': { need: ['projectFilters','projectsGrid','featuredSpotlight','projectModal'],
                  js: ['config','data','core','app'], expect: w => w.document.querySelectorAll('#projectsGrid article').length },
  'products/school-erp/index.html': { need: ['erpTabs','erpPreviewBox','erpForm'],
                  js: ['config','data','core','app'], expect: w => (w.document.getElementById('erpPreviewBox').textContent||'').trim().length },
  'products/shop-os/index.html': { need: ['shopItemsGrid','shopBillList','shopTotalAmt','shopForm'],
                  js: ['config','data','core','app'], expect: w => w.document.querySelectorAll('#shopItemsGrid .shop-add-btn').length },
  'contact/index.html': { need: ['requirementForm','userName','serviceSelect','copyBriefBtn'],
                  js: ['config','core','app'], expect: w => w.document.getElementById('serviceSelect').options.length },
  'products/ezuqori-browser/index.html': { need: [], js: ['config','core'], expect: w => w.document.querySelectorAll('details').length },
};

let fail = 0;
for (const [page, cfg] of Object.entries(pages)) {
  const html = fs.readFileSync(page, 'utf8');
  const dom = new JSDOM(html, { url: 'https://dksfq.superfastquiz.in/' + page.replace('index.html',''), runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  const missing = cfg.need.filter(id => !window.document.getElementById(id));
  const errors = [];
  window.addEventListener('error', e => errors.push(String(e.message)));
  for (const name of cfg.js) {
    try { window.eval(fs.readFileSync(`assets/js/${name}.js`, 'utf8')); }
    catch (e) { errors.push(name + ': ' + e.message); }
  }
  window.document.dispatchEvent(new window.Event('DOMContentLoaded', { bubbles: true }));
  let out;
  try { out = cfg.expect(window); } catch (e) { out = 'ERR ' + e.message; }
  const ok = missing.length === 0 && errors.length === 0;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${page.padEnd(34)} missingIds=[${missing}] jsErrors=[${errors.join(' | ')}] rendered=${out}`);
}
console.log(fail === 0 ? '\nALL SMOKE TESTS PASSED' : `\n${fail} page(s) failed`);
