import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

test('native card targeting rejects completely nav-occluded bills and scrolls to a visible target',()=>{
 const result=spawnSync(process.platform === 'win32' ? 'python' : 'python3',['-c',String.raw`
import ast,xml.etree.ElementTree as ET
source=open('scripts/test-android-native-smoke.py').read()
module=ast.parse(source)
names={'bounds','text','nav_top_of','find_card'}
selected=ast.Module(body=[node for node in module.body if isinstance(node,ast.FunctionDef) and node.name in names],type_ignores=[])
import re
ns={'re':re};exec(compile(selected,'native-targeting','exec'),ns)
def tree(bounds):
 root=ET.Element('hierarchy')
 ET.SubElement(root,'node',{'class':'android.view.View','text':'التنقل الرئيسي','bounds':'[0,585][320,640]'})
 ET.SubElement(root,'node',{'class':'android.widget.Button','text':'فواتيرك بكام؟','bounds':bounds})
 return root
assert ns['find_card'](tree('[166,590][304,640]'),'فواتيرك بكام؟') is None
assert ns['find_card'](tree('[166,570][304,640]'),'فواتيرك بكام؟') is None
assert ns['find_card'](tree('[166,540][304,620]'),'فواتيرك بكام؟') is None
assert ns['find_card'](tree('[166,533][304,640]'),'فواتيرك بكام؟') is None
assert ns['find_card'](tree('[166,350][304,470]'),'فواتيرك بكام؟') is not None
`],{encoding:'utf8'})
 assert.equal(result.status,0,result.stdout+result.stderr)
})
