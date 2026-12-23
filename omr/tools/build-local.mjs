// SPDX-License-Identifier: MIT
// Developer utility. The site and the local reader run without Node.js.
// With esbuild 0.28.2 available, run node tools/build-local.mjs in the project.
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'

const dir = resolve(process.argv[2] || '.')
const load = name => readFile(join(dir,name),'utf8')
const common = {
  absWorkingDir:dir, bundle:true, write:false, platform:'browser',
  charset:'utf8', target:'es2022', legalComments:'inline'
}

function replace(source, pattern, replacement) {
  const result = source.replace(pattern, () => replacement)
  if (result === source) throw new Error('Check source pattern: ' + pattern)
  return result
}

// A file-mode blob worker inherits the page's CSP. Use plain closures for
// the two dynamic invokers in the verified OpenCV.js 4.11.0 wrapper.
function craftInvokerFunction(humanName,argTypes,classType,invoke,fn,isAsync) {
  if (isAsync) throw new Error('Async OpenCV bindings are unsupported.')
  const method = argTypes[1] !== null && classType !== null
  const stack = usesDestructorStack(argTypes)
  const returns = argTypes[0].name !== 'void'
  return createNamedFunction(humanName,function (...args) {
    if (args.length !== argTypes.length - 2) throwBindingError('Invalid argument count for ' + humanName)
    const destructors = stack ? [] : null
    const wired = []
    if (method) wired.push(argTypes[1].toWireType(destructors,this))
    for (let i=0; i<args.length; i++) wired.push(argTypes[i+2].toWireType(destructors,args[i]))
    const value = invoke(fn,...wired)
    if (stack) runDestructors(destructors)
    else for (let i=0; i<wired.length; i++) {
      const type = argTypes[i + (method ? 1 : 2)]
      if (type.destructorFunction !== null) type.destructorFunction(wired[i])
    }
    if (returns) return argTypes[0].fromWireType(value)
  })
}

function methodCaller(argCount,argTypes,kind) {
  const types = emval_lookupTypes(argCount,argTypes)
  const result = types.shift()
  return emval_addMethodCaller(function (obj,fn,destructors,ptr) {
    const args = []
    for (const t of types) {
      args.push(t.readValueFromPointer(ptr))
      ptr += t.argPackAdvance
    }
    const value = kind === 1 ? new fn(...args) : fn.apply(obj,args)
    if (!result.isVoid) return emval_returnValue(result,destructors,value)
  })
}

function adaptBindings(bytes) {
  const source = new TextDecoder().decode(bytes)
  const adapted = source
    .replace(/function newFunc\(constructor,argumentList\)[\s\S]*?(?=var heap32VectorToArray=)/,
      () => String(craftInvokerFunction))
    .replace(/var __emval_get_method_caller=[\s\S]*?(?=;var __emval_)/,
      () => 'var __emval_get_method_caller=' + methodCaller)
  if (!adapted.includes('function methodCaller(') || adapted.includes('newFunc(Function,'))
    throw new Error('Unsupported OpenCV.js bindings.')
  return adapted
}

const adapters = [craftInvokerFunction, methodCaller, adaptBindings].join('\n')
const localWorker = await build({
  ...common, entryPoints:['js/worker.js'],format:'esm',
  plugins:[{name:'local-worker',setup(builder) {
    builder.onLoad({filter:/[\\/]engines\.js$/},async()=>{
      const source = await load('js/engines.js')
      return {contents: replace(source,'verifiedScript(js, true)','verifiedScript(adaptBindings(js), true)'),loader:'js'}
    })
    builder.onLoad({filter:/[\\/]readers\.js$/},async()=>{
      const source = await load('js/readers.js')
      return {contents: replace(source,"new Worker(self.location.href, { type: 'module' })","new Worker(childURL())"),loader:'js'}
    })
  }}]
})

const license = (await load('LICENSE')).trim()
let main = await load('js/app.js')
main = replace(main,"new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })",'new Worker(localWorkerURL)')
main = replace(main,/const response = await fetch\(new URL\('\.\.\/licenses\.txt'[\s\S]*?await response\.text\(\)/,
  `pre.textContent = ${JSON.stringify(license)}
   const link = document.createElement('a')
   link.textContent = 'Full credits and third-party licences'
   link.href = './licenses.txt'
   link.target = '_blank'
   link.rel = 'noopener'
   pre.append('\\n\\n',link)`)
const localApp = await build({
  ...common, format:'iife', stdin:{contents:main,resolveDir:join(dir,'js'),sourcefile:'app.js'}
})

// File URLs have opaque origins. Create the child URL inside its parent worker.
const file = `// SPDX-License-Identifier: MIT
// Generated local-file entry. Edit the original JS modules, then rebuild.
// The zip implementation is fflate (MIT). See licenses.txt.
(() => {
  function runWorker() {
    let url
    function childURL() {
      return url ??= URL.createObjectURL(new Blob(
        ['(',runWorker.toString(),')()'], { type:'text/javascript' }
      ))
    }
    ${adapters}
    ${localWorker.outputFiles[0].text}
  }
  const localWorkerURL = URL.createObjectURL(new Blob(
    ['(',runWorker.toString(),')()'], { type:'text/javascript' }
  ));
  ${localApp.outputFiles[0].text}
})()
`
await writeFile(join(dir,'js/local.js'),file)
console.log('Generated js/local.js',Buffer.byteLength(file),'bytes')
