import test from 'node:test'
import assert from 'node:assert/strict'
import {displayNameValue,hasProfileIdentity} from '../src/utils/profileIdentity.js'
import {profileUsername} from '../src/utils/usernames.js'
test('one short display name is accepted without a legal-name or five-letter requirement',()=>{for(const name of ['علي','عمر','مي','Li','أ'])assert.equal(displayNameValue(' '+name+' '),name);for(const name of ['', '   ','1234','😀','x'.repeat(41),'a\u200bb'])assert.equal(displayNameValue(name),null)})
test('identity needs both fields but preserves existing short/long usernames',()=>{assert.equal(hasProfileIdentity({displayName:'علي',username:'a'}),true);assert.equal(hasProfileIdentity({displayName:'علي',username:'long_'.repeat(10)}),true);assert.equal(hasProfileIdentity({displayName:' ',username:'existing'}),false);assert.equal(hasProfileIdentity({displayName:'علي',username:''}),false);assert.equal(profileUsername('a','a',5).ok,true)})
