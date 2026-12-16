const select = document.querySelector('select')
select.hidden = false
setTheme(document.documentElement.dataset.theme)
select.onchange = () => {
  setTheme(select.value)
  try { localStorage.setItem('oz-theme',select.value) } catch {}
}
const statusLine = document.querySelector('output')
let timer
for (const button of document.querySelectorAll('[data-path]')) {
  button.hidden = false
  button.onclick = async () => {
    const url = 'https://link.oz-coden.com' + button.dataset.path
    clearTimeout(timer)
    try {
      await navigator.clipboard.writeText(url)
      statusLine.textContent = button.dataset.path + ' のURLをコピーしました'
      timer = setTimeout(()=> statusLine.textContent = '',3500)
    } catch {
      statusLine.textContent = 'コピー用URL　' + url
    }
  }
}
const ice = document.querySelector('#ice')
const dialog = document.querySelector('dialog')
ice.hidden = false
ice.onclick = () => dialog.showModal()
dialog.onclick = e => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
}
