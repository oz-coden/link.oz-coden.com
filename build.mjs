import assert from 'node:assert/strict'
import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function generate({links, shortcuts}) {
  const routes = new Map()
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
  const rows = links.map(({path,name,label,url,color,aliases=[]})=>{
    route(path,url)
    for (const alias of aliases) route(alias,url)
    assert(['blue','green','orange','violet'].includes(color))
    return `<li><a href="/${path}" class="${color}"><span><strong>${escape(name)}</strong><small>${escape(label)}</small></span><span aria-hidden="true">↗</span></a>
      <button hidden data-path="/${path}" aria-label="${escape(name)} の短縮URLをコピー" title="短縮URLをコピー"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4q0-1-2-1H5Q3 3 3 5v9q0 2 2 2"/></svg></button></li>`
  })
  for (const [key,url] of Object.entries(shortcuts)) route(key,url,true)
  // Keep exact matches ahead of wildcard rules. A legacy date is not a GitHub path.
  const base = '/atcoder/template'
  const repo = routes.get(base)
  assert.equal(repo, 'https://github.com/oz-coden/AtCoder-Templates')
  routes.set(base+'/', repo)
  routes.set(base+'/2026_10_17', repo)
  routes.set(base+'/*', repo+'/:splat')
  return {rows: rows.join('\n'), rules: [...routes].map(([key,url])=>key+' '+url+' 302\n').join('')}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {rows,rules}=generate(JSON.parse(readFileSync('links.json','utf8')))
  const template=readFileSync('page.html','utf8')
  mkdirSync('dist',{recursive:true})
  for(const name of ['style.css','theme.js','page.js','LICENSE']) copyFileSync(name,'dist/'+name)
  writeFileSync('dist/_redirects',rules)
  for(const [file,title,content] of [
    ['index','Links','<ul>'+rows+'</ul>'],
    ['404','404','<p>この短縮URLは見つかりませんでした。</p><a href="/">リンク一覧に戻る →</a>']
  ]) writeFileSync('dist/'+file+'.html',template.replaceAll('{title}',title).replace('{content}',()=>content))
}
