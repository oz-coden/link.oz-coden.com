import assert from 'node:assert/strict'
import {readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

import {row,directory} from './vendor/ui/site.mjs'
import {createHash} from 'node:crypto'
export function generate({links, shortcuts}) {
  const routes = new Map()
  const prefixes = []
  function route(path, url, shortcut=false) {
    assert.match(path, /^[a-z0-9]+(?:[-/][a-z0-9]+)*$/)
    assert(!['404','index','assets'].includes(path.split('/')[0]))
    assert(shortcut || path.split('/')[0] !== 'r')
    const key = '/' + (shortcut ? 'r/' : '') + path
    assert(!routes.has(key), 'Duplicate path: '+key)
    assert(!/[\s*]/.test(url) && !url.slice(8).includes("/:") && url.startsWith('https://'))
    const dest = new URL(url)
    assert(!dest.username && !dest.password && !['link.oz-coden.com','oz-coden-link.pages.dev'].includes(dest.hostname.replace(/\.$/,'')))
    routes.set(key, dest.href)
  }
  const rows = links.map(({path,name,label,url,color,forwardPath=false})=>{
    route(path,url)
    assert.equal(typeof forwardPath, 'boolean')
    if (forwardPath) {
      const base = '/'+path
      const dest = routes.get(base)
      assert(!/[?#]/.test(dest), 'Forwarding requires a plain base URL')
      prefixes.push([base, dest.replace(/\/$/,'')])
    }
    assert(['blue','green','orange','violet'].includes(color))
    return row({href:'/'+path,title:name,description:label,group:'/'+path,color,copy:true})
  })
  for (const [key,url] of Object.entries(shortcuts)) route(key,url,true)
  // Existing public bookmarks use /twitter. Keep this exact path only.
  route('twitter', routes.get('/x'))
  // Keep exact matches ahead of wildcard rules. A legacy date is not a GitHub path.
  const base = '/atcoder/template'
  const repo = routes.get(base)
  assert.equal(repo, 'https://github.com/oz-coden/AtCoder-Templates')
  routes.set(base+'/2026_10_17', repo)
  prefixes.sort(([a],[b]) => b.length-a.length)
  for (const [prefix] of prefixes) routes.set(prefix+'/', routes.get(prefix))
  const counts = {static: routes.size, dynamic: prefixes.length}
  assert(counts.static <= 2000, 'Too many static redirects')
  assert(counts.dynamic <= 100, 'Too many dynamic redirects')
  for (const [prefix,dest] of prefixes) {
    // Avoid overlapping dynamic rules for the profile and the template repository.
    if (prefix === '/atcoder') routes.set(prefix+'/:page',dest+'/:page')
    else routes.set(prefix+'/*',dest+'/:splat')
  }
  const lines = [...routes].map(([key,url])=>key+' '+url+' 302')
  assert(lines.every(line=>line.length<=1000), 'Redirect exceeds 1000 characters')
  return {rows: rows.join('\n'), rules: lines.join('\n')+'\n', counts}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {rows,rules,counts}=generate(JSON.parse(readFileSync('links.json','utf8')))
  const decoys = readFileSync('decoys.txt','utf8')
  counts.dynamic += decoys.trim().split('\n').length
  assert(counts.dynamic <= 100, 'Too many dynamic redirects including decoys')
  console.log('Redirects: %d/2000 static, %d/100 dynamic', counts.static, counts.dynamic)
  rmSync('dist',{recursive:true,force:true})
  mkdirSync('dist/vendor/ui',{recursive:true})
  const {hashes}=JSON.parse(readFileSync('shared-ui.json','utf8'))
  for (const name of ['site.mjs','menus.mjs','ui.css','ui.js']) {
    const file='vendor/ui/'+name
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),hashes[name],file)
    if (!name.endsWith('.mjs')) copyFileSync(file,'dist/'+file)
  }
  writeFileSync('dist/_redirects',rules + decoys)
  const page={site:'link',title:'リンク集',rows,
    description:'oz-coden のプロフィールや開発プロジェクトへのリンクです。',
    notice:'行を選ぶとリンク先が開きます。右のボタンで短縮URLをコピーできます。'}
  for (const missing of [false,true]) {
    const html=directory({...page,missing}).replace(/vendor\/ui\/(ui\.(?:css|js))/g,
      (path,name)=>path+'?v='+hashes[name].slice(0,12))
    writeFileSync('dist/'+(missing?'404':'index')+'.html',html)
  }
}
