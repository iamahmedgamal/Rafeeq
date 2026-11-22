import assert from 'node:assert/strict'
import test from 'node:test'
import { canUseCommunityAdmin } from '../src/utils/communityAdminAccess.js'

test('existing community moderators keep their intended history audience without a tickets-wide grant',()=>{
  assert.equal(canUseCommunityAdmin({role:'community_mod',perms:{tickets:true,analytics:true}}),true)
  assert.equal(canUseCommunityAdmin({role:'admin',perms:{tickets:true,analytics:true}}),false)
  assert.equal(canUseCommunityAdmin({role:'moderator',perms:{tickets:true}}),false)
  assert.equal(canUseCommunityAdmin({role:'editor',perms:{catalog:true}}),false)
  assert.equal(canUseCommunityAdmin({role:'community_mod',perms:{}}),false)
  assert.equal(canUseCommunityAdmin(null),false)
})
test('an explicit history restriction wins over the legacy role compatibility path',()=>{
  for(const value of [false,null,0,'true'])assert.equal(canUseCommunityAdmin({role:'community_mod',perms:{tickets:true,community:value}}),false)
  assert.equal(canUseCommunityAdmin({role:'admin',perms:{tickets:true,community:true}}),true)
  assert.equal(canUseCommunityAdmin({role:'admin',perms:{community:true}}),false)
  assert.equal(canUseCommunityAdmin({role:'owner'}),true)
  assert.equal(canUseCommunityAdmin({role:'superadmin',perms:{community:false}}),true)
})
