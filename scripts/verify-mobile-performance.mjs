import { localBuild } from './performance-fixture.mjs';
import puppeteer from 'puppeteer-core';
import {startFlow} from 'lighthouse';
import {writeFile} from 'node:fs/promises';
const out=new URL('../docs/evidence/lighthouse-mobile.json', import.meta.url);
const results=[];
const base = process.env.FIGURE_CHECK_URL || await localBuild();
const launch=()=>puppeteer.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
// A runner's first Chrome start reads the browser from a cold disk, and that
// time counted against whichever page came first. Load one page unmeasured, in
// its own browser, so that every route below starts equal and uncached.
{
 const browser=await launch();
 try{await (await browser.newPage()).goto(new URL('/about/',base).href)}finally{await browser.close()}
}
for(const [route,selector] of [['/','.site-nav summary'],['/glp1-and-melanocortin/','.reading-nav summary'],['/binding-matrix/','.bind-narrow .matrix-hit'],['/pipeline/','a[href="#stage-setmelanotide"]']]){
 const browser=await launch();
 try {
 const page=await browser.newPage();
 const flow=await startFlow(page,{config:{extends:'lighthouse:default',settings:{onlyCategories:['performance'],throttlingMethod:'devtools',formFactor:'mobile',maxWaitForLoad:25000}}});
 await flow.navigate(new URL(route,base).href);
 await flow.startTimespan();
 await page.$eval(selector, element => element.focus());
 await page.keyboard.press(route.includes('matrix')?'ArrowRight':'Enter');
 await page.keyboard.press(route.includes('matrix')?'Enter':'Tab');
 await new Promise(r=>setTimeout(r,500));
 await flow.endTimespan();
 const result=await flow.createFlowResult();
 const [nav,span]=result.steps.map(s=>s.lhr);
 const metric=(report,key)=>({value:report.audits[key].numericValue,score:report.audits[key].score,unit:report.audits[key].numericUnit});
 const row={route,version:nav.lighthouseVersion,performance:nav.categories.performance.score,LCP:metric(nav,'largest-contentful-paint'),CLS:metric(nav,'cumulative-layout-shift'),INP:metric(span,'interaction-to-next-paint'),settings:nav.configSettings.throttling};
 results.push(row);console.log(row);await writeFile(out,JSON.stringify(results,null,2)+'\n');
 }finally{await browser.close()}
}

for (const {route, LCP, CLS} of results) {
  if (!Number.isFinite(LCP.value) || LCP.value >= 1500 || !Number.isFinite(CLS.value) || CLS.value >= 0.05) {
    console.error('Mobile budget missed on ' + route, { LCP: LCP.value, CLS: CLS.value });
    process.exitCode = 1;
  }
}
