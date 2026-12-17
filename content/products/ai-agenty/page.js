(() => {
  const $ = sel => document.querySelector(sel)
  const all = sel => Array.from(document.querySelectorAll(sel))
  const root = document.documentElement
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const theme = $('#theme'), menu = $('#menu'), contents = $('#contents')
  function reveal(el) {
    if (!reduced.matches && el.animate) el.animate([{opacity:.55, transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:165,easing:'ease-out'})
  }
  function track(name, data) {
    if (typeof window.ym === 'function') window.ym(__METRIKA__, 'reachGoal', name, data)
  }
  const reflect = () => theme.setAttribute('aria-pressed',String(root.dataset.theme === 'dark'))
  reflect()
  theme.onclick = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    reflect()
    try { localStorage.setItem('theme',root.dataset.theme) } catch {}
  }
  function menuOpen(open) {
    contents.hidden = !open
    menu.setAttribute('aria-expanded',String(open))
    if (open) reveal(contents)
  }
  menu.onclick = () => menuOpen(contents.hidden)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !contents.hidden) { menuOpen(false); menu.focus() }
  })
  document.addEventListener('focusin', e => {
    if (!contents.hidden && !contents.contains(e.target) && !menu.contains(e.target)) menuOpen(false)
  })
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) menuOpen(false)
    const link = e.target.closest('a')
    if (!link) return
    const {channel,place,topic,read} = link.dataset
    if (channel) track('ai_contact',{channel,place,topic:topic||'general'})
    if (read) track('ai_case',{topic:read})
  })
  const bar = $('.vbar')
  const markScroll = () => bar.classList.toggle('scrolled',scrollY > 26)
  addEventListener('scroll',markScroll,{passive:true})
  markScroll()
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    for (const pane of all('.lens')) {
      pane.addEventListener('pointermove', e => {
        if (reduced.matches) return
        const rect = pane.getBoundingClientRect()
        pane.style.setProperty('--x', (e.clientX-rect.left)+'px')
        pane.style.setProperty('--y', (e.clientY-rect.top)+'px')
      }, {passive:true})
      pane.onpointerleave = () => { pane.style.removeProperty('--x'); pane.style.removeProperty('--y') }
    }
  }

  const topic = $('#topic'), toggle = $('#show-all'), tasklist = $('.tasklist')
  const groups = all('.task-group')
  let previous = groups[0].dataset.group
  function filter(announce) {
    const full = topic.value === 'all'
    if (!full) previous = topic.value
    groups.forEach(el => {el.hidden = !full && el.dataset.group !== topic.value})
    tasklist.classList.toggle('active',!full)
    toggle.textContent = full ? 'Свернуть список' : 'Показать все задачи'
    if (announce) {
      $('#group-status').textContent = topic.selectedOptions[0].textContent + '. Задач в списке ' + tasklist.querySelectorAll('section:not([hidden]) li').length
      if (tasklist.getBoundingClientRect().top < bar.offsetHeight) $('#zadachi').scrollIntoView({behavior:'instant'})
      reveal(tasklist)
    }
  }
  toggle.onclick = () => { topic.value = topic.value === 'all' ? previous : 'all'; filter(true) }
  topic.onchange = () => filter(true)
  filter(false)
  $('.switcher').hidden = false

  const tabs = all('.tabs button')
  const panels = tabs.map(btn => document.getElementById(btn.getAttribute('aria-controls')))
  const tablist = $('.tabs')
  tablist.setAttribute('role','tablist')
  function choose(n,interaction) {
    tabs.forEach((tab,i) => {
      tab.setAttribute('aria-selected',String(n === i))
      tab.tabIndex = n === i ? 0 : -1
      panels[i].hidden = i !== n
    })
    if (interaction) {
      reveal(panels[n])
      track('ai_demo',{topic:panels[n].dataset.case,action:'select'})
    }
  }
  tabs.forEach((tab,i) => {
    tab.setAttribute('role','tab')
    panels[i].setAttribute('role','tabpanel')
    panels[i].setAttribute('aria-labelledby',tab.id)
    tab.onclick = () => { if (panels[i].hidden) choose(i,true) }
    tab.onkeydown = e => {
      const n = {ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key]
      if (n === undefined) return
      e.preventDefault()
      tabs[n].focus()
      if (n !== i) choose(n,true)
    }
  })
  choose(0,false)
  tablist.hidden = false
  const viewer = $('#viewer'), image = viewer.querySelector('img')
  let trigger
  for (const zoom of all('.zoom')) {
    zoom.onclick = () => {
      trigger = zoom
      const original = zoom.querySelector('img')
      image.src = original.src
      image.alt = original.alt
      $('#viewer-label').textContent = zoom.nextElementSibling.textContent
      viewer.showModal()
      $('.paper').scrollTo(0,0)
      reveal(viewer)
      track('ai_demo',{topic:zoom.closest('.scene').dataset.case,action:'zoom'})
    }
  }
  viewer.querySelector('button').onclick = () => viewer.close()
  viewer.onclick = e => { if (e.target === viewer) viewer.close() }
  viewer.onclose = () => { if (trigger) trigger.focus({preventScroll:true}) }
})()
