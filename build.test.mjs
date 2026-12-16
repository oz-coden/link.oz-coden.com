import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate} from './build.mjs'
const load = () => JSON.parse(readFileSync('links.json','utf8'))
test('AtCoder uses a single repository destination',()=>{
  const {rules,rows}=generate(load())
  assert.match(rules,/^\/atcoder\/template https:\/\/github.com\/oz-coden\/AtCoder-Templates 302$/m)
  const repo = 'https://github.com/oz-coden/AtCoder-Templates'
  const lines=rules.trim().split('\n')
  assert(lines.includes('/atcoder/template/ '+repo+' 302'))
  assert(lines.includes('/atcoder/template/2026_10_17 '+repo+' 302'))
  assert(lines.includes('/atcoder/template/* '+repo+'/:splat 302'))
  assert(!rules.includes('/atcoder/*'))
  assert(lines.includes('/atcoder/:page https://atcoder.jp/users/oz_coden/:page 302'))
  assert(!rules.includes('/tree/'))
  assert(!rows.includes('/atcoder/template/'))
  assert(!rows.includes('/twitter'))
  assert.deepEqual(lines.filter(line=>line.startsWith('/twitter')), ['/twitter https://x.com/oz_coden 302'])
})
test('forwarding is opt-in and static rules precede wildcards',()=>{
  const data=load()
  data.links.push({path:'other',name:'Test',label:'Test',url:'https://example.org',color:'blue'})
  const {rules,counts}=generate(data)
  assert(!rules.includes('/other/*'))
  const lines=rules.trim().split('\n')
  assert(lines.slice(0,counts.static).every(line=>!line.includes('*')))
  for(const {path,url,forwardPath} of data.links) if(forwardPath && path!=='atcoder')
    assert(lines.includes('/'+path+'/* '+url.replace(/\/$/,'')+'/:splat 302'))
})
for(const kind of ['static','dynamic']) test(kind+' redirect limit',()=>{
  const data=load()
  const limit=kind==='static'?2000:100
  const add=i=>kind==='static' ? data.shortcuts['s'+i]='https://example.org/' :
    data.links.push({...data.links[0],path:'item'+i})
  for(let i=generate(data).counts[kind];i<limit;i++) add(i)
  assert.equal(generate(data).counts[kind],limit)
  add(limit)
  assert.throws(()=>generate(data),new RegExp('Too many '+kind))
})
test('unlisted shortcuts stay out of HTML',()=>{
  const data=load()
  data.shortcuts.demo='https://example.org/'
  const {rules,rows}=generate(data)
  assert(rules.includes('/r/demo https://example.org/ 302'))
  assert(!rows.includes('demo'))
})
for (const path of ['r','r/name','github','x','twitter','../name','a b','a//b','404']) {
  test('reject path '+path,()=>{
    const data=load()
    data.links.push({...data.links[0],path})
    assert.throws(()=>generate(data))
  })
}
for(const url of ['http://example.org','https://link.oz-coden.com/github','https://example.org/ 301','https://u:p@example.org']) {
  test('reject destination '+url,()=>{
    const data=load()
    data.shortcuts.demo=url
    assert.throws(()=>generate(data))
  })
}

test('each displayed link uses the common row and an independent copy action',()=>{
  const data=load()
  const {rows}=generate(data)
  assert.equal(rows.match(/class="ui-item link-card"/g).length,data.links.length)
  for(const {path} of data.links) {
    assert(rows.includes('href="/'+path+'"'))
    assert(rows.includes('data-path="/'+path+'"'))
  }
  data.links[0].name='<test "label">'
  assert(!generate(data).rows.includes('<test'))
})

test('directory and missing pages link to the shared games site',async()=>{
  const {directory}=await import('./vendor/ui/site.mjs')
  for (const missing of [false,true]){
    const html=directory({site:'link',title:'Link',description:'リンク集',rows:'',missing})
    assert(html.includes('href="https://tools.oz-coden.com/errors/"'))
    assert.equal(html.includes('href="https://tools.oz-coden.com/errors/404/"'),missing)
    assert(!html.includes('id="freezer"'))
  }
})
