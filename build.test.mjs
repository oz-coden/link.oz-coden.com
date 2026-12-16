import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {generate} from './build.mjs'
const load = () => JSON.parse(readFileSync('links.json','utf8'))
test('AtCoder uses a single repository destination',()=>{
  const {rules,rows}=generate(load())
  assert.match(rules,/^\/atcoder\/template https:\/\/github.com\/oz-coden\/AtCoder-Templates 302$/m)
  const repo = 'https://github.com/oz-coden/AtCoder-Templates'
  assert.deepEqual(rules.trim().split('\n').slice(-3), [
    '/atcoder/template/ '+repo+' 302',
    '/atcoder/template/2026_10_17 '+repo+' 302',
    '/atcoder/template/* '+repo+'/:splat 302'
  ])
  assert(!rules.includes('/tree/'))
  assert(!rows.includes('/atcoder/template/'))
  assert(!rows.includes('/twitter'))
  assert.match(rules,/^\/twitter https:\/\/x.com\/oz_coden 302$/m)
})
test('unlisted shortcuts stay out of HTML',()=>{
  const data=load()
  data.shortcuts.demo='https://example.org/'
  const {rules,rows}=generate(data)
  assert(rules.includes('/r/demo https://example.org/ 302'))
  assert(!rows.includes('demo'))
})
for (const path of ['r','r/name','github','twitter','../name','a b','a//b','404']) {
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
