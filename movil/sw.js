'use strict'
// La copia sin conexión contiene únicamente el acceso público y el paquete cifrado.
const root=self.registration.scope
const hashed={"index.html":"RREcuBc+GEfPH6c0pVnzytXhR9l4yD0OoC1lRDcNyuk=","abrir.html":"RREcuBc+GEfPH6c0pVnzytXhR9l4yD0OoC1lRDcNyuk=","manifest.webmanifest":"oxu6dfW/BfGIFOGbQ0lyWBghuEGxRgCP5KBMcT1RXt4=","icons/icon-180.png":"UDHy2x2RLUnwu7Oqr/YRUsIf1d+pvYWPTlJR/K/7xkw=","icons/icon-192.png":"LqwJQnUrwZxwC0pmcNetaWZZyKUyuRGOq20QWw5hRv4=","icons/icon-512.png":"LiGEta3CVcJWVL2Nzk+CJLSut13hdxPdvcf3QhJtk/Q=","fonts/dm.woff2":"n+pgipR+ZwIMM8rZpv49YMVBGd+4z/h3aKgRehXtdUM=","fonts/space.woff2":"BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=","licenses.txt":"KC3UAhXPW6kZiXRl5j2KiSvB3vdF5lv7s1joF6c9RwI=","paso-bae12db42e04e968.bin":"uuEttC4E6WgXNY2i3G2hPiRGp/9jIqlGf5IghUxKYJ4="}
const store='paso-movil-4de3393ffe7c90cf'
const urls=new Map(Object.keys(hashed).map(f=>[new URL(f,root).href,f]))
const edition={store,version:'16.1.1',file:Object.keys(hashed).find(name=>name.endsWith('.bin'))}
self.addEventListener('message',e=>{
  if (e.data==='paso:edition' && e.source?.url?.startsWith(root)) e.ports[0]?.postMessage(edition)
})
async function install(){
  // No se escribe ni se reemplaza una copia hasta que se hayan recibido y validado todos los archivos.
  const verified=await Promise.all([...urls].map(async ([url,path])=>{
    const response=await fetch(url,{cache:'reload',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
    if(!response.ok) throw Error('Falta un archivo')
    const content=await response.clone().arrayBuffer()
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',content))
    if(btoa(String.fromCharCode(...digest))!==hashed[path]) throw Error('Falta una actualización')
    return [url,response]
  }))
  const existed=await caches.has(store)
  const target=await caches.open(store)
  try {
    await Promise.all(verified.map(([url,response])=>target.put(url,response)))
  }catch(error){
    if (!existed) await caches.delete(store)
    throw error
  }
  return self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for (const k of await caches.keys()) if (k.startsWith('paso-movil-') && k!==store) await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const r=event.request
  if (r.method!=='GET'||!r.url.startsWith(root)) return
  const path=new URL(r.url)
  path.search=''
  path.hash=''
  const url=path.href===root ? new URL('index.html',root).href : path.href
  if(!urls.has(url))return
  event.respondWith((async()=>{
    try {
      const current=await caches.open(store)
      const cached=await current.match(url)
      if(cached) return cached
    }catch{}
    return fetch(r)
  })())
})

