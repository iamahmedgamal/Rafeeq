// Paste the contents of this file in DevTools on a rendered screen, or inject with
// page.addScriptTag({path: 'scripts/contrast-audit.js'}). No writes to app data.
// Collect separately in each theme, locale, viewport and interactive state.
(() => {
  const parse = s => {
    const m = /^rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/.exec(s);
    return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
  };
  const over = (a,b) => [...a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3])),1];
  const lum = a => a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
  const ratio = (a,b) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  const bg = el => {
    const layers=[]; let unknown=false;
    for(let p=el;p;p=p.parentElement){
      const s=getComputedStyle(p), c=parse(s.backgroundColor);
      if(+s.opacity!==1 || s.mixBlendMode!=='normal' || s.filter!=='none') unknown=true;
      if(s.backgroundImage!=='none') unknown=true;
      if(c) layers.push(c);
      if(c?.[3]===1) break;
    }
    return unknown?null:layers.reverse().reduce((b,a)=>over(a,b),[255,255,255,1]);
  };
  const label=el=>[el.tagName.toLowerCase(),el.id&&'#'+el.id,el.getAttribute('data-testid')].filter(Boolean).join(' ');
  window.rfContrastAudit=()=>{
    const rows=[];
    const add=(el,kind,fg,b,threshold)=>{
      const a=parse(fg), r=a&&b?ratio(over(a,b),b):null;
      rows.push({element:label(el),kind,foreground:fg,background:b?.map(Math.round).slice(0,3).join(',')??'unresolved',ratio:r===null?null:+r.toFixed(2),threshold,status:r===null?'manual':r>=threshold?'pass':'fail'});
    };
    for(const el of document.querySelectorAll('body *')){
      const s=getComputedStyle(el), rect=el.getBoundingClientRect();
      if(!rect.width||!rect.height||s.visibility!=='visible'||s.display==='none'||el.closest('[hidden],[aria-hidden="true"]:not(svg)'))continue;
      const b=bg(el), large=parseFloat(s.fontSize)>=24 || (parseFloat(s.fontSize)>=18.6667&&parseInt(s.fontWeight)>=700);
      if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))add(el,'text',s.color,b,large?3:4.5);
      if(el.matches('input:not([type=hidden]),textarea,select')){
        if(el.value)add(el,'value',s.color,b,large?3:4.5);
        if(el.placeholder&&!el.value)add(el,'placeholder',getComputedStyle(el,'::placeholder').color,b,large?3:4.5);
      }
      if(el.matches('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=checkbox],[role=radio]')){
        const outer=bg(el.parentElement);
        for(const side of ['Top','Right','Bottom','Left'])if(parseFloat(s['border'+side+'Width'])>0&&s['border'+side+'Style']!=='none')add(el,'border '+side,s['border'+side+'Color'],outer,3);
      }
      if(el.matches('svg path,svg circle,svg rect,svg line,svg polyline,svg polygon,svg ellipse')){
        for(const prop of ['fill','stroke'])if(s[prop]!=='none')add(el,'svg '+prop,s[prop],b,3);
      }
      if(el.matches('svg text'))add(el,'svg text',s.fill,b,large?3:4.5);
    }
    const result={path:location.pathname,screen:document.querySelector('[data-admin-tab]')?.dataset.adminTab??null,language:document.documentElement.lang,viewport:[innerWidth,innerHeight],rows};
    console.table(rows);console.log('Contrast audit', {pass:rows.filter(x=>x.status==='pass').length,fail:rows.filter(x=>x.status==='fail').length,manual:rows.filter(x=>x.status==='manual').length});return result;
  };
})();
