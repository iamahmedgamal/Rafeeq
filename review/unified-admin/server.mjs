import {createServer} from 'vite'
import react from '@vitejs/plugin-react'
const server=await createServer({configFile:false,plugins:[{name:'local-review-route',configureServer(server){server.middlewares.use((request,_response,next)=>{const path=new URL(request.url,'http://localhost').pathname;if(!path.includes('.')&&!path.startsWith('/@')&&!path.startsWith('/src/')&&!path.startsWith('/node_modules/')&&!path.startsWith('/review/'))request.url='/review/unified-admin/index.html';next()})}},react()],server:{host:'127.0.0.1',port:4178,strictPort:true},publicDir:'public'})
await server.listen()
server.printUrls()
