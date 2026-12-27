// A single local HTML file for judging, even when a web server is unavailable.
import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
const dist='dist'
const read=f=>readFileSync(join(dist,f),'utf8')
const uri=(file,mime)=>'data:'+mime+';base64,'+readFileSync(join(dist,file)).toString('base64')
const files=readdirSync(join(dist,'assets'))
const get=ext=>'assets/'+files.find(f=>f.endsWith(ext))
const art=Object.fromEntries(readdirSync(join(dist,'art')).map(f=>[f.split('.')[0],uri('art/'+f,'image/webp')]))
const css=read(get('.css'))
 .replaceAll('../art/cover.webp',()=>art.cover)
 .replace(/url\((?:\.\/)?([a-zA-Z0-9._-]+\.woff2)\)/g,(_,font)=>'url('+uri('assets/'+font,'font/woff2')+')')
delete art.cover
const js=read(get('.js')).replaceAll('./holi.mp3',()=>uri('holi.mp3','audio/mpeg')).replaceAll('</script','<\\/script')
const html=read('index.html')
 .replace(/<link rel="preload".*?>/,'')
 .replace(/<script type="module".*?<\/script>/,()=>'<script>window.gulaalArt='+JSON.stringify(art)+'</script><script type="module">'+js+'</script>')
 .replace(/<link rel="stylesheet".*?>/,()=>'<style>'+css+'</style>')
mkdirSync('release',{recursive:true})
writeFileSync('release/Gulaal.html',html.replace('</body>',()=>'<script type="text/plain" id="notices">'+read('NOTICES.txt')+'</script></body>'))
