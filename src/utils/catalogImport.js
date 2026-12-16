export const CATALOG_TYPES = {
  intercity:{collection:'intercityData',label:'السفر وسوبر جيت',fields:['company','route','from','to','schedule','duration','url'],required:['company','route','from','to']},
  schools:{collection:'schoolsCatalog',label:'المدارس',fields:['name','gov','area','address','type','phone','fees','url','lat','lng'],required:['name','gov']},
  transit:{collection:'transitData',label:'المواصلات',fields:[
    // The shape a transit row really has, written out one by one. The whitelist refuses any key it does not name, so a
    // key missing here is a row the dashboard silently cannot import - which is what happened to every one of the 640
    // bus rows, and what tests/catalogTransitFields.test.mjs now fails on instead.
    'type','no','targetNo','from','to','source','sourcePage','sourceTier','sourceDocumentDate','trainClass','line','route','hub','dep','arr','fare','price','stops','stopTimes',
    // what the row says about its own provenance and its own absence
    'sourceTierNote','sourceDateUnrecorded','sourceDocumentTitle','sourceEdition','sourceCheckedAt','reviewedAt','note',
    'sources','verification','verificationNote','sourceStatus','mergedFromNote','routePrevious','routeNote',
    // what the row says about its fare, and where the fare came from
    'fareUnpublished','fareSource','fareSourceNote','fareSourceDocumentDate','fareSourceOfficial','fareDocument','fareSourceLabel','fareRestored','fareConfirmed','fareNote','fareWithheld',
    // whether it may be shown at all
    'hidden','hiddenReason','hiddenSourceReason',
    // the rest of the row
    'currentOperationConfirmed','routesStopsFaresConfirmed','unconfirmed','airConditioned','hours'
  ],required:['type']},
  // A service row carries its own source, exactly like the editor: the editor refuses to save a service without one,
  // so an import that could write rows with none would be the back door around that rule. `source` is the field the
  // editor's form uses; `note` stays a human note.
  services:{collection:'services',label:'الخدمات والأسعار',fields:['name','nameEn','online','channel','channelNote','where','office','duration','warning','source','sourceNote','link','note','docs','steps','fees'],required:['name','source']},
  products:{collection:'products',label:'المنتجات والبدائل',fields:['name','nameEn','gtin','brand','parent','origin','manufacture','ownership','category','classification','campaign','reason','campaignSource','alternatives','aliases','imageUrl'],required:['name']}
}

export function parseCatalogCSV(text) {
  const rows=[]
  let row=[],cell='',state='plain'
  for(let i=0;i<=text.length;i++){
    const char=i===text.length?'\n':text[i]
    if(state==='quoted'){
      if(char!=='"')cell+=char
      else if(text[i+1]==='"'){cell+='"';i++}
      else state='closed'
      continue
    }
    if(char===','||char==='\r'||char==='\n'){
      row.push(cell)
      cell='';state='plain'
      if(char!==','){
        if(char==='\r'&&text[i+1]==='\n')i++
        if(row.some(value=>value.trim()))rows.push(row)
        row=[]
      }
    }else if(state==='closed')throw new Error('راجع علامات الاقتباس في CSV.')
    else if(char==='"'){
      if(cell)throw new Error('راجع علامات الاقتباس في CSV.')
      state='quoted'
    }else cell+=char
  }
  if(state==='quoted'||!rows.length)throw new Error('ملف CSV غير مكتمل.')
  const heads=rows.shift().map(value=>value.replace(/^\uFEFF/,'').trim())
  if(heads.some(key=>!key)||new Set(heads).size!==heads.length)throw new Error('عناوين CSV ناقصة أو مكررة.')
  return rows.map((values,index)=>{
    if(values.length!==heads.length)throw new Error('عدد الأعمدة غلط عند الصف '+(index+2))
    return Object.fromEntries(heads.map((key,i)=>[key,values[i].trim()]).filter(([,value])=>value!==''))
  })
}

export function parseImport(text,format) {
  if(format==='csv')return parseCatalogCSV(text)
  const data=JSON.parse(text)
  if(data?.schemaVersion!==1||!Array.isArray(data.rows))throw new Error('ملف JSON لازم يحتوي على schemaVersion: 1 وقائمة rows.')
  return data.rows
}
