import fs from 'node:fs'
import {compareOsmReviewSnapshots} from '../../server/_osmReview.js'
const [current,output,previous]=process.argv.slice(2)
if(!current||!output)throw Error('Usage: node scripts/data/compare-osm-government.mjs CURRENT_JSON OUTPUT_JSON [PREVIOUS_JSON]')
const result=compareOsmReviewSnapshots(previous?JSON.parse(fs.readFileSync(previous,'utf8')):null,JSON.parse(fs.readFileSync(current,'utf8')))
fs.writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify({comparisonKey:result.comparisonKey,...result.summary,output}))
