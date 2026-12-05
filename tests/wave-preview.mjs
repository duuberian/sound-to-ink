import {chromium} from '@playwright/test';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:800}});
await page.clock.install();await page.goto(process.env.TEST_URL||'http://127.0.0.1:8765');
const {makeNotes,beat}=await import('../score.js');
const song={version:1,duration:18,events:Array.from({length:28},(_,i)=>makeNotes(i*beat,(i%5)/5,[.1,.5,.9][Math.floor(i/4)%3])).flat()};
await page.locator('#open').setInputFiles({name:'preview.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(song))});
await page.locator('#replay').click();await page.clock.runFor(17000);await page.locator('#play').click();
await page.screenshot({path:'/tmp/ink-wave-desktop.png'});await page.setViewportSize({width:390,height:844});await page.clock.runFor(100);await page.screenshot({path:'/tmp/ink-wave-mobile.png'});await browser.close();
