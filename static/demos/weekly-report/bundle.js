// Load the exact, gzip-compressed build. All code is hosted with the demo.
try{
  const r=await fetch(new URL('./bundle.js.gz',import.meta.url));
  if(!r.ok||!r.body)throw Error('Could not load the compiled demo.');
  const decompressed=r.body.pipeThrough(new DecompressionStream('gzip'));
  const url=URL.createObjectURL(new Blob([await new Response(decompressed).arrayBuffer()],{type:'text/javascript'}));
  try{await import(url);}finally{URL.revokeObjectURL(url);}
}catch(e){document.getElementById('status').textContent='Demo bundle could not load. See the proof in the article.';console.error(e);}
