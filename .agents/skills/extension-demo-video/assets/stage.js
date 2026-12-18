;(function () {
  var body = document.body
  var cursor = document.getElementById('cursor')
  var ring = document.getElementById('focus-ring')
  var extBtn = document.getElementById('ext-btn')
  var tooltip = document.getElementById('ext-tooltip')
  var subtitle = document.getElementById('subtitle')
  var subtitleTag = document.getElementById('subtitle-tag')
  var subtitleText = document.getElementById('subtitle-text')
  var chapter = document.getElementById('chapter')
  var toast = document.getElementById('toast')

  function restartClass(el, cls, ms) {
    el.classList.remove(cls)
    void el.offsetWidth
    el.classList.add(cls)
    if (ms) setTimeout(function () { el.classList.remove(cls) }, ms)
  }

  function text(id, value) {
    var el = document.getElementById(id)
    if (el) el.textContent = value == null ? '' : value
  }

  function html(id, value) {
    var el = document.getElementById(id)
    if (el) el.innerHTML = value == null ? '' : value
  }

  function fillList(id, items) {
    var el = document.getElementById(id)
    if (!el) return
    el.innerHTML = ''
    ;(items || []).forEach(function (item) {
      var li = document.createElement('li')
      li.innerHTML = item
      el.appendChild(li)
    })
  }

  var TICK_HTML =
    '<span class="tick"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4L19 7"/></svg></span>'

  function fillChecklist(id, items) {
    var el = document.getElementById(id)
    if (!el) return
    el.innerHTML = ''
    ;(items || []).forEach(function (item) {
      var li = document.createElement('li')
      li.innerHTML = TICK_HTML + '<span class="check-text">' + item + '</span>'
      el.appendChild(li)
    })
  }

  function applyCopy(copy) {
    document.documentElement.lang = copy.htmlLang || copy.lang || 'en'
    document.title = copy.meta && copy.meta.title ? copy.meta.title : document.title
    body.classList.toggle('lang-zh', /^zh/i.test(copy.lang || ''))
    body.classList.toggle('lang-ja', /^ja/i.test(copy.lang || ''))

    var s = copy.stage
    text('tab-title', s.tabTitle)
    text('omni-url', s.url)
    text('page-brand', s.brand)
    text('page-eyebrow', s.eyebrow)
    html('page-h1', s.h1)
    text('page-lead', s.lead)
    fillChecklist('page-checklist', s.checklist)
    text('cmp-label', s.compareLabel)
    text('cmp-path', s.comparePath)
    text('popup-label', s.popupLabel)
    text('popup-note', s.popupNote)
    text('ext-tooltip', s.tooltip)

    var o = copy.outro
    text('outro-brand', o.brand)
    text('outro-eyebrow', o.eyebrow)
    html('outro-h1', o.h1)
    text('outro-p', o.p)
    text('outro-cta-title', o.ctaTitle)
    text('outro-cta-sub', o.ctaSub)
    text('outro-free-title', o.freeTitle)
    text('outro-free-sub', o.freeSub)
    fillList('outro-free-list', o.freeItems)
    text('outro-pro-title', o.proTitle)
    text('outro-pro-sub', o.proSub)
    fillList('outro-pro-list', o.proItems)
    text('outro-foot-note', o.foot)
    text('outro-url', o.url)
  }

  extBtn.addEventListener('click', function () {
    body.classList.add('popup-open')
    tooltip.classList.remove('visible')
    extBtn.classList.remove('hover')
  })

  window.demo = {
    copy: null,
    applyCopy: applyCopy,
    showCursor: function () {
      cursor.classList.add('visible')
    },
    hideCursor: function () {
      cursor.classList.remove('visible')
      ring.classList.remove('visible')
    },
    pointTo: function (x, y, w, h) {
      cursor.classList.add('visible')
      cursor.style.transform = 'translate(' + x + 'px, ' + y + 'px)'
      if (w && h) {
        ring.style.left = x - w / 2 - 4 + 'px'
        ring.style.top = y - h / 2 - 4 + 'px'
        ring.style.width = w + 8 + 'px'
        ring.style.height = h + 8 + 'px'
        ring.classList.add('visible')
      } else {
        ring.classList.remove('visible')
      }
    },
    clickFx: function () {
      restartClass(cursor, 'clicking', 560)
      setTimeout(function () { ring.classList.remove('visible') }, 280)
    },
    clearFocus: function () {
      ring.classList.remove('visible')
    },
    resetCursor: function () {
      cursor.style.transition = 'none'
      cursor.style.transform = 'translate(760px, 380px)'
      cursor.classList.remove('visible')
      ring.classList.remove('visible')
      void cursor.offsetWidth
      cursor.style.transition = ''
    },
    showTooltip: function () {
      var r = extBtn.getBoundingClientRect()
      tooltip.classList.add('visible')
      var tw = tooltip.offsetWidth
      tooltip.style.left = Math.round(r.left + r.width / 2 - tw / 2) + 'px'
      tooltip.style.top = Math.round(r.bottom + 10) + 'px'
      extBtn.classList.add('hover')
    },
    hideTooltip: function () {
      tooltip.classList.remove('visible')
      extBtn.classList.remove('hover')
    },
    setScene: function (name) {
      body.classList.remove('scene-browser', 'scene-options', 'scene-outro')
      body.classList.add('scene-' + name)
      if (name !== 'browser') {
        body.classList.remove('popup-open')
        tooltip.classList.remove('visible')
        extBtn.classList.remove('hover')
      }
    },
    openPopup: function () {
      body.classList.add('popup-open')
    },
    closePopup: function () {
      body.classList.remove('popup-open')
    },
    // Single bottom overlay: subtitles carry the narration sentence, with an
    // optional Free/Pro tag chip so no second caption line is ever shown.
    subtitle: function (value, tag, tone) {
      if (!value) {
        subtitle.classList.remove('visible')
        return
      }
      if (tag) {
        subtitleTag.textContent = tag
        subtitleTag.style.display = 'inline-flex'
        subtitleTag.className = tone || 'free'
      } else {
        subtitleTag.style.display = 'none'
      }
      subtitleText.textContent = value
      subtitle.classList.add('visible')
    },
    hideSubtitle: function () {
      subtitle.classList.remove('visible')
    },
    chapter: function (opts) {
      document.getElementById('chapter-kicker').textContent = opts.kicker || ''
      document.getElementById('chapter-title').textContent = opts.title || ''
      document.getElementById('chapter-desc').textContent = opts.desc || ''
      chapter.classList.add('visible')
      var hold = opts.hold == null ? 1500 : opts.hold
      var fade = opts.fade == null ? 340 : opts.fade
      return new Promise(function (resolve) {
        setTimeout(function () {
          chapter.classList.remove('visible')
          setTimeout(resolve, fade)
        }, hold)
      })
    },
    toast: function (opts) {
      document.getElementById('toast-title').textContent = opts.title || ''
      document.getElementById('toast-sub').textContent = opts.sub || ''
      var thumb = document.getElementById('toast-thumb')
      thumb.innerHTML = ''
      if (opts.image) {
        var img = document.createElement('img')
        img.src = opts.image
        img.alt = ''
        thumb.appendChild(img)
      } else if (opts.badge) {
        var span = document.createElement('span')
        span.className = 'badge-svg'
        span.textContent = opts.badge
        thumb.appendChild(span)
      }
      toast.classList.add('visible')
    },
    hideToast: function () {
      toast.classList.remove('visible')
    }
  }

  window.demo.ready = fetch('demo-locale.json')
    .then(function (res) {
      if (!res.ok) throw new Error('demo-locale.json ' + res.status)
      return res.json()
    })
    .then(function (copy) {
      applyCopy(copy)
      window.demo.copy = copy
      return copy
    })
    .catch(function (error) {
      console.error('Failed to load demo locale:', error)
      throw error
    })
})()
