const {chromium}=require('playwright-core')
;(async()=>{let b=await chromium.launch({channel:'chrome'});try{
let p=await b.newPage({viewport:{width:1360,height:810}})
p.on('pageerror',e=>console.log(e.message))
await p.goto('http://127.0.0.1:4321/');await p.waitForTimeout(1800)
console.log(await p.locator('body').innerText(),await p.locator('.tools').evaluate(el=>el.outerHTML.slice(0,700)))
await p.screenshot({path:'../../work/flux.png'})
await p.setViewportSize({width:390,height:844});await p.reload();await p.waitForTimeout(900);await p.screenshot({path:'../../work/fmobile.png'})
}finally{await b.close()}})()
