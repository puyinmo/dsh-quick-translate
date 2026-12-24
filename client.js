/**
 * Browser half of dsh-quick-translate.
 *
 * Entry points:
 * - conversation.chat.selection-actions: a "翻译" button in the text-selection pill.
 * - sidebar.right.pane.tab / guide: the "划词翻译" right-sidebar panel. It accepts
 *   manual text, translates automatically while visible, and has a "智能翻译"
 *   switch plus a reasoning-effort picker for model-backed translation.
 * - conversation.chat.reasoning.body: a "翻译这段思考" button inside an expanded
 *   reasoning block; it reuses the same sidebar panel and translation route.
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-quick-translate',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'quickTranslate'
    const TAB_ID = '@local/dsh-quick-translate'
    const TAB_KIND = 'quick-translate'
    const ROUTE = '/quick-translate/translate'
    const ROUTE_OPTIONS = '/quick-translate/options'
    const SMART_STORAGE_KEY = 'dsh-quick-translate:smart'
    const EFFORT_STORAGE_KEY = 'dsh-quick-translate:smart-effort'

    const zh = {
      'selection.label': '翻译',
      'tab.title': '划词翻译',
      'guide.title': '划词翻译',
      'guide.description': '选中文字一键翻译，也可粘贴文字',
      'status.loading': '翻译中…',
      'status.idle': '粘贴或输入文字后点击“翻译”。',
      'status.error': '翻译失败',
      'status.retry': '重试',
      'action.copy': '复制译文',
      'action.copied': '已复制',
      'action.copyFailed': '复制失败',
      'action.translate': '翻译',
      'action.another': '翻译另一段文字',
      'label.source': '原文',
      'label.result': '译文',
      'mode.auto': '自动',
      'mode.zh': '中文',
      'mode.en': 'English',
      'manual.placeholder': '粘贴或输入要翻译的文字…',
      'meta.took': '耗时',
      'meta.cached': '缓存',
      'meta.cacheHit': '缓存命中',
      'target.zh': '中文',
      'target.en': '英文',
      'hint.direction': '自动：中文译为英文，其余译为中文',
      'hint.autoOn': '已开启：选中对话文字即翻译',
      'smart.label': '智能翻译',
      'smart.hint': '用当前默认模型翻译，比在线机翻更通顺，稍慢',
      'effort.label': '推理等级',
      'effort.loading': '读取中…',
      'effort.none': '该模型没有可选推理等级',
      'effort.loadFailed': '读取推理等级失败',
      'reasoning.translate': '翻译这段思考',
    }
    const en = {
      'selection.label': 'Translate',
      'tab.title': 'Quick translate',
      'guide.title': 'Quick translate',
      'guide.description': 'Select text to translate, or paste it',
      'status.loading': 'Translating…',
      'status.idle': 'Paste or type text, then click “Translate”.',
      'status.error': 'Translation failed',
      'status.retry': 'Retry',
      'action.copy': 'Copy translation',
      'action.copied': 'Copied',
      'action.copyFailed': 'Copy failed',
      'action.translate': 'Translate',
      'action.another': 'Translate another passage',
      'label.source': 'Source',
      'label.result': 'Translation',
      'mode.auto': 'Auto',
      'mode.zh': 'Chinese',
      'mode.en': 'English',
      'manual.placeholder': 'Paste or type the text to translate…',
      'meta.took': 'took',
      'meta.cached': 'cached',
      'meta.cacheHit': 'cache hit',
      'target.zh': 'Chinese',
      'target.en': 'English',
      'hint.direction': 'Auto: Chinese to English, everything else to Chinese',
      'hint.autoOn': 'On: select conversation text to translate',
      'smart.label': 'Smart translate',
      'smart.hint': 'Use the current default model. More natural, a little slower.',
      'effort.label': 'Reasoning effort',
      'effort.loading': 'Loading…',
      'effort.none': 'This model offers no reasoning levels',
      'effort.loadFailed': 'Could not load reasoning levels',
      'reasoning.translate': 'Translate this thinking',
    }

    const CSS = `
.qt-sel {
  padding: 5px 10px;
  border: 0;
  border-inline-start: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xs-13);
  white-space: nowrap;
  cursor: pointer;
}
.qt-sel:focus-visible { background: var(--dsw-alias-button-floating-hover); }
@media (hover: hover) { .qt-sel:hover { background: var(--dsw-alias-button-floating-hover); } }
.qt-root {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  padding: 14px 16px;
  overflow: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
}
.qt-root:focus { outline: none; }
.qt-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.qt-title { margin: 0; font-size: 15px; font-weight: 600; }
.qt-sub { color: var(--dsw-alias-label-tertiary); font-size: 11px; white-space: nowrap; }
.qt-modes { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.qt-mode {
  padding: 3px 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.qt-mode[data-active="true"] {
  border-color: transparent;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.qt-mode:focus-visible { outline: 2px solid var(--dsw-alias-border-l3); outline-offset: 1px; }
.qt-effort { display: inline-flex; align-items: center; gap: 6px; }
.qt-select {
  padding: 3px 6px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
}
.qt-select:focus-visible { outline: 2px solid var(--dsw-alias-border-l3); outline-offset: 1px; }
.qt-reasoning-toolbar { display: flex; justify-content: flex-end; margin-bottom: 4px; }
.qt-reasoning-btn {
  padding: 2px 8px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 1.5;
  cursor: pointer;
}
.qt-reasoning-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.qt-reasoning-btn:focus-visible { outline: 2px solid var(--dsw-alias-border-l3); outline-offset: 1px; }
.qt-reasoning-btn:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.qt-hint { margin-left: 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.qt-box {
  padding: 9px 11px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
}
.qt-source { max-height: 30vh; overflow: auto; }
.qt-label { margin-bottom: 4px; color: var(--dsw-alias-label-tertiary); font-size: 11px; }
.qt-text { margin: 0; font-size: 13px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.qt-state { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
.qt-error { margin: 0; color: var(--dsw-alias-state-error-primary); font-size: 13px; line-height: 1.6; overflow-wrap: anywhere; }
.qt-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.qt-btn {
  padding: 4px 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.qt-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.qt-btn:disabled { color: var(--dsw-alias-label-dimmed); cursor: default; }
.qt-manual { display: flex; flex-direction: column; gap: 8px; }
.qt-input {
  box-sizing: border-box;
  width: 100%;
  min-height: 128px;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l4, var(--dsw-alias-border-l3));
  border-radius: var(--dsw-radius-lg);
  outline: none;
  resize: vertical;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.6;
}
.qt-input:focus { border-color: var(--dsw-alias-border-l2, var(--dsw-alias-border-l3)); }
.qt-footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 2px; }
`

    const cache = new Map()
    const CACHE_LIMIT = 80
    const autoTranslate = { visible: 0, lastText: null }

    function cacheKey(smart, mode, reasoningEffort, text) {
      return (smart ? 'smart' : 'machine') + '\u0000' + mode + '\u0000' + reasoningEffort + '\u0000' + text
    }
    function cacheGet(key) {
      const value = cache.get(key)
      if (value === undefined) return undefined
      cache.delete(key); cache.set(key, value)
      return value
    }
    function cacheSet(key, value) {
      cache.delete(key); cache.set(key, value)
      while (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value)
    }

    function formatElapsed(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return ''
      return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`
    }

    function TranslateIcon() {
      return h('svg', { width: 20, height: 20, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 6, y: 7, width: 16, height: 15, rx: 4, fill: '#3b6fd4' }),
        h('rect', { x: 14, y: 14, width: 16, height: 15, rx: 4, fill: '#eef4ff', stroke: '#3b6fd4', strokeWidth: 1.5 }),
        h('path', { d: 'M10.7 12.2h6.6M14 10.4v3.4c0 2.4-1.6 4.1-3.7 4.9M14.2 15.2c1 1.3 2.4 2.3 4.2 2.8', stroke: '#fff', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M18.6 25.7l2.6-6.1 2.6 6.1M19.7 23.7h3.1M25.8 19.6v6.1', stroke: '#3b6fd4', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
      )
    }

    function TranslateSelectionAction({ readText, clearSelection, dismiss, openTranslation, t }) {
      const label = t('selection.label')
      return h('button', {
        type: 'button',
        className: 'qt-sel',
        'aria-label': label,
        title: label,
        onPointerDown: (event) => { event.preventDefault() },
        onClick: () => {
          const text = readText()
          if (text === null || text.trim() === '') { dismiss(); return }
          openTranslation(text)
          clearSelection()
          dismiss()
        },
      }, label)
    }

    function ReasoningTranslateBody({ text, running, renderFactorySlot, translateReasoning, t }) {
      const canTranslate = typeof text === 'string' && text.trim() !== ''
      return h('div', { className: 'qt-reasoning', 'data-quick-translate-reasoning': '' },
        h('div', { className: 'qt-reasoning-toolbar' },
          h('button', {
            type: 'button',
            className: 'qt-reasoning-btn',
            disabled: !canTranslate,
            title: t('reasoning.translate'),
            'aria-label': t('reasoning.translate'),
            onClick: () => { if (canTranslate) translateReasoning(text) },
          }, t('reasoning.translate'))),
        renderFactorySlot('conversation.chat.reasoning.content', { text, running }),
      )
    }

    function TranslatePanel({ useTabInfo, t }) {
      const info = useTabInfo()
      const rootRef = React.useRef(null)
      const tabVisible = info.tab.visible === true
      const navigation = info.tab.navigation ?? {}
      const rawParams = navigation.params
      const params = rawParams !== null && typeof rawParams === 'object' ? rawParams : {}
      const navRevision = typeof navigation.revision === 'number' ? navigation.revision : 0
      const selectionText = typeof params.text === 'string' ? params.text : ''
      const defaultTarget = typeof params.target === 'string' ? params.target : 'auto'

      const [override, setOverride] = React.useState({ revision: -1, mode: null })
      const [draft, setDraft] = React.useState('')
      const [submitted, setSubmitted] = React.useState('')
      const [attempt, setAttempt] = React.useState(0)
      const [copyState, setCopyState] = React.useState('idle')
      const [state, setState] = React.useState({ status: 'idle' })
      const [smart, setSmart] = React.useState(() => {
        try { return window.localStorage.getItem(SMART_STORAGE_KEY) === '1' } catch { return false }
      })
      const [reasoningEffort, setReasoningEffort] = React.useState(() => {
        try { return window.localStorage.getItem(EFFORT_STORAGE_KEY) || 'off' } catch { return 'off' }
      })
      const [effortState, setEffortState] = React.useState({ status: 'idle', efforts: [], defaultEffort: '' })

      const targetMode = override.revision === navRevision && override.mode !== null
        ? override.mode
        : defaultTarget
      const source = selectionText !== '' ? selectionText : submitted

      React.useEffect(() => {
        setDraft('')
        setSubmitted('')
        setCopyState('idle')
      }, [navRevision, selectionText])

      React.useEffect(() => {
        if (!tabVisible) return
        autoTranslate.visible += 1
        autoTranslate.lastText = null
        return () => {
          autoTranslate.visible = Math.max(0, autoTranslate.visible - 1)
          autoTranslate.lastText = null
        }
      }, [tabVisible])

      React.useEffect(() => {
        if (selectionText === '') return
        const frame = window.requestAnimationFrame(() => { rootRef.current?.focus?.({ preventScroll: true }) })
        return () => { window.cancelAnimationFrame(frame) }
      }, [navRevision, selectionText])

      React.useEffect(() => { setCopyState('idle') }, [state.status, state.translation, targetMode, source, smart, reasoningEffort])

      React.useEffect(() => {
        try { window.localStorage.setItem(SMART_STORAGE_KEY, smart ? '1' : '0') } catch { /* storage unavailable */ }
      }, [smart])

      React.useEffect(() => {
        try { window.localStorage.setItem(EFFORT_STORAGE_KEY, reasoningEffort) } catch { /* storage unavailable */ }
      }, [reasoningEffort])

      React.useEffect(() => {
        if (!smart || effortState.status === 'loading' || effortState.status === 'ready') return
        const controller = new AbortController()
        setEffortState({ status: 'loading', efforts: [], defaultEffort: '' })
        fetch(ROUTE_OPTIONS, { signal: controller.signal })
          .then(async (response) => {
            let body = null
            try { body = await response.json() } catch { /* non-JSON error */ }
            if (!response.ok || body === null || body.ok !== true) {
              throw new Error((body !== null && typeof body.error === 'string' && body.error !== '') ? body.error : `HTTP ${response.status}`)
            }
            return body
          })
          .then((body) => {
            const efforts = Array.isArray(body.efforts)
              ? body.efforts.map((effort) => ({
                  id: String(effort.id), name: String(effort.name ?? effort.id),
                  description: typeof effort.description === 'string' ? effort.description : undefined,
                }))
              : []
            setEffortState({
              status: 'ready', efforts,
              defaultEffort: typeof body.defaultEffort === 'string' ? body.defaultEffort : '',
            })
            setReasoningEffort((current) => {
              if (efforts.some((effort) => effort.id === current)) return current
              if (efforts.some((effort) => effort.id === 'off')) return 'off'
              if (typeof body.defaultEffort === 'string' && efforts.some((effort) => effort.id === body.defaultEffort)) return body.defaultEffort
              return efforts[0]?.id ?? ''
            })
          })
          .catch((error) => {
            if (controller.signal.aborted) return
            setEffortState({ status: 'error', efforts: [], defaultEffort: '', error: String(error?.message ?? error) })
          })
        return () => { controller.abort() }
      }, [smart])

      React.useEffect(() => {
        if (source === '') { setState({ status: 'idle' }); return }
        const key = cacheKey(smart, targetMode, reasoningEffort, source)
        const hit = cacheGet(key)
        if (hit !== undefined) {
          setState({ status: 'done', translation: hit.translation, target: hit.target, provider: hit.provider, elapsedMs: hit.elapsedMs, cached: true, smart: hit.smart === true, reasoningEffort: hit.reasoningEffort ?? '' })
          return
        }
        const controller = new AbortController()
        setState({ status: 'loading' })
        fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: source, target: targetMode, smart, reasoningEffort }),
          signal: controller.signal,
        }).then(async (response) => {
          let body = null
          try { body = await response.json() } catch { /* non-JSON error */ }
          if (!response.ok || body === null || body.ok !== true) {
            throw new Error((body !== null && typeof body.error === 'string' && body.error !== '') ? body.error : `HTTP ${response.status}`)
          }
          const record = {
            translation: String(body.translation ?? ''),
            target: body.target === 'en' ? 'en' : 'zh',
            provider: typeof body.provider === 'string' ? body.provider : '',
            elapsedMs: typeof body.elapsedMs === 'number' ? body.elapsedMs : 0,
            smart: body.smart === true,
            reasoningEffort: typeof body.reasoningEffort === 'string' ? body.reasoningEffort : '',
          }
          cacheSet(key, record)
          setState({ status: 'done', ...record, cached: body.cached === true })
        }).catch((error) => {
          if (controller.signal.aborted) return
          setState({ status: 'error', error: String(error?.message ?? error) })
        })
        return () => { controller.abort() }
      }, [source, targetMode, smart, reasoningEffort, attempt, navRevision])

      const busy = state.status === 'loading'
      const setMode = (mode) => { setOverride({ revision: navRevision, mode }) }
      const retry = () => { setAttempt((value) => value + 1) }
      const copy = () => {
        const value = state.status === 'done' ? state.translation : ''
        if (value === '') return
        if (navigator.clipboard == null || typeof navigator.clipboard.writeText !== 'function') {
          setCopyState('failed')
          return
        }
        try {
          navigator.clipboard.writeText(value).then(
            () => { setCopyState('copied') },
            () => { setCopyState('failed') },
          )
        } catch { setCopyState('failed') }
      }

      const effortName = state.status === 'done' && typeof state.reasoningEffort === 'string' && state.reasoningEffort !== ''
        ? (effortState.efforts.find((effort) => effort.id === state.reasoningEffort)?.name ?? state.reasoningEffort)
        : ''
      const meta = state.status === 'done'
        ? [
          state.cached ? t('meta.cacheHit') : (state.elapsedMs > 0 ? `${t('meta.took')} ${formatElapsed(state.elapsedMs)}` : ''),
          state.smart === true ? t('smart.label') : '',
          state.provider !== '' ? state.provider : '',
          state.smart === true && effortName !== '' ? `${t('effort.label')} ${effortName}` : '',
        ].filter(Boolean).join(' · ')
        : ''

      const modeRow = h('div', { className: 'qt-modes' },
        ['auto', 'zh', 'en'].map((mode) => h('button', {
          key: mode,
          type: 'button',
          className: 'qt-mode',
          'data-active': targetMode === mode ? 'true' : 'false',
          'aria-pressed': targetMode === mode,
          onClick: () => { setMode(mode) },
        }, t('mode.' + mode))),
        targetMode === 'auto' ? h('span', { className: 'qt-hint' }, t('hint.direction')) : null,
        h('button', {
          type: 'button',
          role: 'switch',
          className: 'qt-mode qt-smart',
          'aria-checked': smart,
          'aria-label': t('smart.label'),
          title: t('smart.hint'),
          'data-active': smart ? 'true' : 'false',
          onClick: () => { setSmart((value) => !value) },
        }, t('smart.label')),
        smart ? h('span', { className: 'qt-hint' }, t('smart.hint')) : null,
      )

      let effortControl
      if (effortState.status === 'loading' || effortState.status === 'idle') {
        effortControl = h('span', { className: 'qt-hint' }, t('effort.loading'))
      } else if (effortState.status === 'error') {
        effortControl = h('span', { className: 'qt-error' }, `${t('effort.loadFailed')}：${effortState.error ?? ''}`)
      } else if (effortState.efforts.length === 0) {
        effortControl = h('span', { className: 'qt-hint' }, t('effort.none'))
      } else {
        effortControl = h('select', {
          className: 'qt-select',
          value: reasoningEffort,
          'aria-label': t('effort.label'),
          onChange: (event) => { setReasoningEffort(event.target.value) },
        }, effortState.efforts.map((effort) => h('option', {
          key: effort.id, value: effort.id, title: effort.description,
        }, effort.name)))
      }
      const effortRow = smart
        ? h('div', { className: 'qt-effort' },
            h('span', { className: 'qt-label' }, t('effort.label')),
            effortControl)
        : null

      const sourceBox = source !== ''
        ? h('div', { className: 'qt-box qt-source' },
            h('div', { className: 'qt-label' }, t('label.source')),
            h('p', { className: 'qt-text' }, source))
        : null

      let resultBox = null
      if (source === '') {
        resultBox = h('div', { className: 'qt-manual' },
          h('textarea', {
            className: 'qt-input',
            value: draft,
            placeholder: t('manual.placeholder'),
            'aria-label': t('manual.placeholder'),
            onChange: (event) => { setDraft(event.target.value) },
            spellCheck: false,
          }),
          h('div', { className: 'qt-actions' },
            h('button', {
              type: 'button',
              className: 'qt-btn',
              disabled: draft.trim() === '',
              onClick: () => {
                setSubmitted(draft.trim())
                setAttempt((value) => value + 1)
              },
            }, t('action.translate'))),
          h('p', { className: 'qt-state' }, t('status.idle')),
        )
      } else if (state.status === 'loading') {
        resultBox = h('div', { className: 'qt-box' },
          h('p', { className: 'qt-state', role: 'status' }, t('status.loading')))
      } else if (state.status === 'error') {
        resultBox = h('div', { className: 'qt-box' },
          h('p', { className: 'qt-error', role: 'alert' }, `${t('status.error')}：${state.error}`),
          h('div', { className: 'qt-actions' },
            h('button', { type: 'button', className: 'qt-btn', onClick: retry }, t('status.retry'))))
      } else if (state.status === 'done') {
        resultBox = h('div', { className: 'qt-box' },
          h('div', { className: 'qt-label' }, `${t('label.result')} · ${t('target.' + state.target)}`),
          h('p', { className: 'qt-text', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' }, state.translation))
      }

      const footer = source !== '' && state.status === 'done'
        ? h('div', { className: 'qt-footer' },
            h('span', { className: 'qt-sub' }, meta),
            h('div', { className: 'qt-actions' },
              h('button', { type: 'button', className: 'qt-btn', onClick: copy },
                copyState === 'copied' ? t('action.copied') : copyState === 'failed' ? t('action.copyFailed') : t('action.copy')),
              selectionText === ''
                ? h('button', { type: 'button', className: 'qt-btn', onClick: () => { setSubmitted('') } }, t('action.another'))
                : null))
        : null

      const header = h('div', { className: 'qt-head' },
        h('h2', { className: 'qt-title' }, t('tab.title')),
        tabVisible ? h('span', { className: 'qt-sub' }, t('hint.autoOn')) : null)

      return h('div', { className: 'qt-root', 'data-quick-translate': '', ref: rootRef, tabIndex: -1 },
        header,
        modeRow,
        effortRow,
        source !== '' ? sourceBox : null,
        resultBox,
        footer,
      )
    }

    function openTranslation(ctx, text) {
      try {
        ctx.sidebarRight.openContent(TAB_KIND, { text, target: 'auto' }, { key: 'selection', destination: 'sidebar' })
      } catch (error) {
        console.error('quick-translate: cannot open the sidebar tab', error)
      }
    }

    function apply(ctx) {
      for (const locale of ['zh', 'en', 'de', 'es', 'fr', 'ja', 'pt', 'ru']) {
        const dict = locale === 'zh' ? zh : en
        ctx.effect(() => ctx.locale.register(NS, locale, dict), 'quick-translate: dictionary ' + locale)
      }
      const t = ctx.locale.bind(NS)

      ctx.effect(() => {
        const style = document.createElement('style')
        style.setAttribute('data-dsh-quick-translate', '')
        style.textContent = CSS
        document.head.appendChild(style)
        return () => { style.remove() }
      }, 'quick-translate: styles')

      ctx.effect(() => ctx.sidebarRightTabs.register({
        id: TAB_ID,
        kind: TAB_KIND,
        title: () => t('tab.title'),
        guide: [{
          id: 'quick-translate',
          order: 55,
          title: () => t('guide.title'),
          description: () => t('guide.description'),
          icon: TranslateIcon,
        }],
      }), 'quick-translate: right sidebar tab type')

      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: TAB_ID,
        locale: NS,
      }, TranslatePanel)), 'quick-translate: right sidebar tab body')

      ctx.effect(() => ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({
        name: 'conversation.chat.selection-actions',
        id: 'quickTranslate.selection',
        order: 95,
        locale: NS,
        inject: () => ({ openTranslation: (text) => openTranslation(ctx, text) }),
      }, TranslateSelectionAction)), 'quick-translate: selection action')

      ctx.effect(() => ctx.slots.inject('conversation.chat.reasoning.body', () => ctx.slots.register({
        name: 'conversation.chat.reasoning.body',
        priority: 90,
        locale: NS,
        inject: () => ({ translateReasoning: (text) => openTranslation(ctx, text) }),
      }, ReasoningTranslateBody)), 'quick-translate: reasoning body action')

      // While the translation tab is visible, a finished text selection is translated
      // without another click. Only text from a conversation message source is
      // considered, so selecting text inside the translation panel does nothing.
      ctx.effect(() => {
        let timer
        const onSelectionChange = () => {
          if (autoTranslate.visible === 0) return
          window.clearTimeout(timer)
          timer = window.setTimeout(() => {
            const selection = window.getSelection?.()
            if (selection == null || selection.isCollapsed || selection.rangeCount === 0) {
              autoTranslate.lastText = null
              return
            }
            const text = selection.toString().trim()
            if (text === '') { autoTranslate.lastText = null; return }
            const anchor = selection.anchorNode
            const element = anchor == null
              ? null
              : anchor.nodeType === Node.ELEMENT_NODE ? anchor : anchor.parentElement
            if (element == null || element.closest?.('[data-text-interaction-source]') == null) return
            if (text === autoTranslate.lastText) return
            autoTranslate.lastText = text
            openTranslation(ctx, text)
          }, 220)
        }
        document.addEventListener('selectionchange', onSelectionChange)
        return () => {
          window.clearTimeout(timer)
          document.removeEventListener('selectionchange', onSelectionChange)
        }
      }, 'quick-translate: auto translate selected text')
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs'],
      apply,
    }
  },
})
