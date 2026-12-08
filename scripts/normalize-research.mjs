import fs from 'node:fs'
const L = f => JSON.parse(fs.readFileSync('/downloads/' + f + '.json', 'utf8'))
const b1 = L('gaps-batch1-result-7402ac2a'), b2 = L('gov-services-batch2-45caa3f0'), b3 = L('gaps-batch3-research-fb94cd2f'), b4 = L('gaps-batch4-filled-b8f81545'), b5 = L('gaps-batch5-results-0486895a')
const out = []
const push = (batch, e) => out.push({ batch, ...e })
for (const e of b1.entries) push(1, { id: e.serviceId, type: e.requestType, channel: e.channel, options: e.options || [], docs: e.docs || [], steps: e.steps || [], where: e.where || '', warning: '', notes: e.notes || '' })
for (const e of b2.entries) push(2, { id: e.serviceId, type: e.requestType, channel: e.channel, options: e.options || [], docs: e.docs || [], steps: e.steps || [], where: e.where || '', warning: e.safetyWarning || '', notes: (e.stillUnknown || []).join(' | ') })
for (const e of b3.entries) push(3, { id: e.serviceId, type: e.requestTypeName || e.requestType, channel: e.channel, options: e.options || [], docs: e.docs || [], steps: e.steps || [], where: e.where || '', warning: e.warning || '', notes: (e.unknown || []).join(' | '), sources: e.sources || [] })
for (const s of b4.services) for (const r of s.requests || []) push(4, { id: s.service_id, type: r.type, channel: r.channel || s.channel, options: r.options || [], docs: r.docs || [], steps: r.steps || [], where: r.where || '', warning: r.warning || s.warning || '', notes: s.notes || '' })
for (const s of b5.services) for (const r of s.requestTypes || []) push(5, { id: s.id, type: r.type, channel: r.channel, options: r.options || [], docs: r.docs || [], steps: r.steps || [], where: r.where || '', warning: r.warning || '', notes: r.notes || '' })
export default out
