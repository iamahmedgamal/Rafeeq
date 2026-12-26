// Compile the real dashboard source without the ordinary install-release network lookup.
// This is not the shipping dashboard build or a release verification.
process.env.VITE_DASHBOARD_ONLY='1'
process.env.VITE_UNIFIED_ADMIN_REVIEW='1'
const {default:config}=await import('../../vite.config.js')
const {build}=await import('vite')
const plugins=config.plugins.filter(plugin=>plugin.name!=='rafeeq-install-meta')
await build({...config,configFile:false,plugins,build:{...config.build,outDir:'../unified-admin-offline-build',emptyOutDir:true}})
