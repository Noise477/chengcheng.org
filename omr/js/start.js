// SPDX-License-Identifier: MIT
// Double-clicked files need a classic script. Web servers use native modules.
(() => {
  const entry = document.currentScript.src
  function failed() {
    const notice = document.getElementById('notice')
    notice.textContent = 'Cannot start OMR Processor. Extract the entire ZIP and keep the js folder next to index.html.'
    notice.hidden = false
  }
  if (location.protocol === 'file:') {
    const bundle = document.createElement('script')
    bundle.src = new URL('local.js', entry).href
    bundle.onerror = failed
    document.body.append(bundle)
  } else {
    // The hosted app uses a separate worker. Only the file-mode blob worker
    // needs the additional CDN and blob permissions declared in index.html.
    const policy = document.createElement('meta')
    policy.httpEquiv = 'Content-Security-Policy'
    policy.content = "script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'"
    document.head.append(policy)
    import(new URL('app.js', entry).href).catch(failed)
  }
})()
