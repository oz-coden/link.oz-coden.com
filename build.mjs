import assert from 'node:assert/strict'
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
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
    return `<li><a href="/${path}" class="${color}"><span><strong>${escape(name)}</strong><small>${escape(label)}</small></span><span aria-hidden="true">↗</span></a>
      <button hidden data-path="/${path}" aria-label="${escape(name)} の短縮URLをコピー" title="短縮URLをコピー"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4q0-1-2-1H5Q3 3 3 5v9q0 2 2 2"/></svg></button></li>`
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
  console.log('Redirects: %d/2000 static, %d/100 dynamic', counts.static, counts.dynamic)
  const template=readFileSync('page.html','utf8')
  mkdirSync('dist',{recursive:true})
  for(const name of ['style.css','theme.js','page.js','LICENSE']) copyFileSync(name,'dist/'+name)
  writeFileSync('dist/_redirects',rules)
  for(const [file,title,content] of [
    ['index','Links','<ul>'+rows+'</ul>'],
    ['404','404','<p>この短縮URLは見つかりませんでした。</p><a href="/">リンク一覧に戻る →</a>']
  ]) writeFileSync('dist/'+file+'.html',template.replaceAll('{title}',title).replace('{content}',()=>content))
}
