export const CAMPAIGN_HISTORY_PAGE=25
export function campaignHistoryPage(documents){const page=documents.slice(0,CAMPAIGN_HISTORY_PAGE);return{rows:page.map(row=>({...row.data(),id:row.id})),cursor:page.at(-1)||null,more:documents.length>CAMPAIGN_HISTORY_PAGE}}
export const mergeCampaignHistory=(previous,next)=>[...new Map([...previous,...next].map(row=>[row.id,row])).values()]
