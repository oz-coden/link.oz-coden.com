function setTheme(value) {
  const theme = ['light','dark'].includes(value) ? value : 'auto'
  document.documentElement.dataset.theme = theme
  const select = document.querySelector('select')
  if (select) select.value = theme
}
try { setTheme(localStorage.getItem('oz-theme')) } catch { setTheme('auto') }
window.addEventListener('storage', event => {
  if (event.key === 'oz-theme' || event.key === null) setTheme(event.newValue)
})
