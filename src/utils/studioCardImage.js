import { toLatinDigits } from './fees.js'
import { SITE_HOST } from './apiBase.js'
import { CARD_FORMATS, CARD_KINDS, CARD_PALETTES, skinColors, studioCardCopy } from './cardsStudio.js'
import { cardTextBox, cardTextTop, cardTypeFill } from './cardLayout.js'

const font = "Alexandria, system-ui, sans-serif"
// خط الآيات: Alexandria ناقصها علامات الوقف والسكون الصغيرة (U+06D6…U+06ED)، فالآية بالرسم العثماني
// بتطلع مربعات فاضية. بطاقات الآيات بس بتترسم بخط قرآني، والملف بيتحمّل عند أول بطاقة آية (مش في الحزمة
// الأساسية)، والصورة بتفشل بدل ما تطلع بعلامات ناقصة، لأن البطاقة بتتشارك برّه التطبيق.
const QURAN_FONT = "'Amiri Quran'"
const quranFont = `${QURAN_FONT}, ${font}`
let quranFontLoaded = null
function ensureQuranFont(sample) {
  if (!quranFontLoaded) {
    quranFontLoaded = (async () => {
      const url = `${import.meta.env.BASE_URL}fonts/amiri-quran-arabic.woff2`
      const face = new FontFace('Amiri Quran', `url("${url}")`, { weight: '700', style: 'normal', display: 'block' })
      await face.load()
      document.fonts.add(face)
      return true
    })().catch(() => false)
  }
  return quranFontLoaded.then(ok => ok && document.fonts.check(`700 86px ${QURAN_FONT}`, sample))
}
const kindColors = {
  devotional:['#092E2D','#176457','#FFF9E9','#D9BC7F'],
  hadith:['#092E2D','#176457','#FFF9E9','#D9BC7F'],
  information:['#F9FCF9','#D4ECE1','#123F46','#168B78'],
  family:['#FFF9EB','#EDDCC2','#263D37','#85613D'],
  community:['#183A45','#27576A','#F5FBFA','#A9E1D0'],
  product:['#F8FBF7','#E1EFE6','#123F46','#4B7965'],
  promo:['#0B2529','#095D53','#F7F8F4','#F4B942']
}
const textDirection=value=>/\p{Script=Arabic}/u.test(value.match(/\p{L}/u)?.[0]||'')?'rtl':'ltr'

// 27 Dec 2026 (Ahmed, through main): the source under a verse was 22px on a 1080px card and read as a smudge on a
// phone. The line that says where the words come from has to be readable, so its size follows the verse's own size
// and its ink is picked by measured contrast, not by taste.
const hexToRgb = hex => {
  const h = String(hex || '').replace('#', '')
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16))
}
const luminance = rgb => {
  const [r, g, b] = rgb.map(v => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// WCAG 2.1 contrast ratio between two hex colours: 1 means invisible, 21 is black on white.
export function contrastRatio(a, b) {
  const la = luminance(hexToRgb(a))
  const lb = luminance(hexToRgb(b))
  const [light, dark] = la > lb ? [la, lb] : [lb, la]
  return (light + 0.05) / (dark + 0.05)
}
// The first candidate ink that clears 4.5:1 on this background, or the best one when none does. A card is shared
// outside the app, so a line nobody can read is a line that is not there.
export function readableSourceInk(background, candidates) {
  const scored = candidates.map(ink => ({ ink, ratio: contrastRatio(ink, background) }))
  const ok = scored.find(entry => entry.ratio >= 4.5)
  return ok ? ok.ink : scored.sort((x, y) => y.ratio - x.ratio)[0].ink
}
// The source line's size: at least 60% of the verse's own size, never below 36px on a 1080px card, never above 60.
export function cardSourceSize(bodySize, devotional) {
  if (!devotional) return 24
  return Math.max(36, Math.min(60, Math.round(Number(bodySize || 0) * 0.6)))
}

export function studioCardKind(template) {
  if (Object.hasOwn(CARD_KINDS,template.kind)) return template.kind
  return /^https:\/\/quran\.com\//.test(template.source||'')?'devotional':'information'
}

function wrap(ctx,text,maxWidth) {
  const lines=[]
  for(const paragraph of toLatinDigits(text).split('\n')){
    let line=''
    for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
      const candidate=line?line+' '+word:word
      if(line&&ctx.measureText(candidate).width>maxWidth){
        lines.push(line)
        line=word
      }else line=candidate
    }
    if(line)lines.push(line)
  }
  return lines
}

function block(ctx,text,width,height,max,weight,family=font) {
  for(let size=max;size>=18;size-=2){
    ctx.font=`${weight} ${size}px ${family}`
    const lines=wrap(ctx,text,width)
    if(lines.length*size*1.58<=height) return {lines,size,weight,family,height:lines.length*size*1.58}
  }
  throw new Error('Card copy does not fit this format')
}

function drawBlock(ctx,copy,x,y,width) {
  ctx.font=`${copy.weight} ${copy.size}px ${copy.family||font}`
  copy.lines.forEach((line,index)=>{
    ctx.direction=textDirection(line)
    ctx.fillText(line,x,y+copy.size/2+index*copy.size*1.58,width)
  })
}

async function officialLogo() {
  const logo=new Image()
  logo.src='/icon.svg'
  await logo.decode()
  return logo
}

export async function generateStudioCardPng(template, format='square', { skin='', isPro=false } = {}) {
  const kind=studioCardKind(template)
  const [w,h]=CARD_FORMATS[format]||CARD_FORMATS.square
  const devotional=kind==='devotional'
  // 27 ديسمبر 2026: الحديث نص شرعي على البطاقة، فبياخد نفس الإطار والتمركز وقاعدة سطر المصدر،
  // بس مش نص قرآني: بيتكتب بخط العلامة مش بالخط القرآني، ومش محتاج الخط القرآني يتحمّل عشان يرسم.
  const hadith=kind==='hadith'
  const scripture=devotional||hadith
  // الخط القرآني لازم يكون محمّل قبل ما الكانفس يرسم حرف واحد، وإلا الصورة تطلع بمربعات فاضية.
  if(devotional&&!(await ensureQuranFont(template.body))) return null
  const logo=await officialLogo()
  // قرار 10 ديسمبر 2026: فشل تحميل خط Alexandria (أول تشغيل، نت بطيء، أو ملف الخط نفسه) ما يوقفش البطاقة.
  // ${font} فيه system-ui في آخره، فالكانفس بيرسم بخط النظام لو الخط مش متحمّل. بنمسك الرفض وبنرفع علم
  // صغير عشان شاشة المعاينة تقول للمستخدم إن ده خط بديل، بدل ما الصورة كلها تفشل.
  let fontFallback=false
  try {
    await Promise.all([document.fonts?.load(`700 44px ${font}`,template.body),document.fonts?.load(`500 32px ${font}`,template.body)])
  } catch { fontFallback=true }
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d')
  const [start,end,ink,accent]=skinColors(skin,isPro)||kindColors[kind]
  // الباليتة الغامقة (ليلي) بتتطبّق على السطح والنص مع بعض، عشان البطاقة ما تطلعش خلفية غامقة
  // بحروف غامقة. الشكل المدفوع بيغلبها زي ما بيغلب ألوان التصنيف.
  const palette=CARD_PALETTES[template.palette]
  const darkPalette=!skinColors(skin,isPro)&&!!palette?.dark
  const surfaceStart=darkPalette?palette.background:start
  const surfaceEnd=darkPalette?palette.background:end
  const surfaceInk=darkPalette?palette.accent:ink
  const surfaceAccent=darkPalette?palette.accent:accent
  const gradient=ctx.createLinearGradient(0,0,w,h)
  gradient.addColorStop(0,kind==='information'&&!skinColors(skin,isPro)&&!darkPalette?(palette?.background||start):surfaceStart)
  gradient.addColorStop(1,surfaceEnd)
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,w,h)

  ctx.strokeStyle=surfaceAccent
  ctx.lineWidth=2
  ctx.globalAlpha=.32
  if(scripture){
    ctx.strokeRect(36,36,w-72,h-72)
    ctx.strokeRect(47,47,w-94,h-94)
    for(const x of [95,w-95]){
      for(const y of [95,h-95]){
        ctx.save()
        ctx.translate(x,y)
        for(let quarter=0;quarter<2;quarter++){
          ctx.rotate(Math.PI/4)
          ctx.strokeRect(-22,-22,44,44)
        }
        ctx.restore()
      }
    }
  }else{
    ctx.fillStyle=surfaceAccent
    if(kind==='information')ctx.fillRect(w-60,64,10,h-164)
    if(kind==='family')ctx.strokeRect(42,42,w-84,h-84)
    if(kind==='product')ctx.strokeRect(60,60,w-120,h-180)
    if(kind==='promo')ctx.fillRect(w*.38,63,w*.24,7)
    if(kind==='community'){
      ctx.fillRect(54,52,92,6)
      ctx.fillRect(54,69,54,6)
    }
  }
  ctx.globalAlpha=1

  const copy=studioCardCopy({...template,kind})
  const rtl=textDirection(copy.title||copy.body)==='rtl'
  const centered=scripture||kind==='family'||kind==='promo'
  const margin=w*.12
  const textWidth=w-2*margin
  const x=centered?w/2:rtl?w-margin:margin
  ctx.direction=rtl?'rtl':'ltr'
  ctx.textAlign=centered?'center':rtl?'right':'left'
  ctx.textBaseline='middle'
  // المساحة اللي النص بيتحرك فيها: من الحد العلوي لسطر المصدر.
  const {available,target}=cardTextBox(h)
  // قياس أول بالمقاسات الأساسية: النص محتاج قد إيه، عشان الخط يكبر بنسبة الفرق (fit-to-fill).
  const naturalHeading=copy.title?block(ctx,copy.title,textWidth,target,62,700):null
  const naturalGap=naturalHeading?24:0
  const bodySize=devotional?86:hadith?68:44
  const naturalBody=block(ctx,copy.body,textWidth,target-(naturalHeading?.height||0)-naturalGap,bodySize,devotional?700:500,devotional?quranFont:font)
  const fill=cardTypeFill({natural:(naturalHeading?.height||0)+naturalGap+naturalBody.height,target,devotional:scripture})
  const heading=copy.title?block(ctx,copy.title,textWidth,Math.round(target*.5),Math.round(62*fill),700):null
  const gap=heading?24:0
  const body=block(ctx,copy.body,textWidth,target-(heading?.height||0)-gap,devotional?86:hadith?bodySize:Math.round(44*fill),devotional?700:500,devotional?quranFont:font)
  const height=(heading?.height||0)+gap+body.height
  // والنص بيتوسّط في المساحة، فالفراغ فوق قد اللي تحت.
  const top=cardTextTop({available,height})
  ctx.fillStyle=surfaceInk
  if(heading)drawBlock(ctx,heading,x,top,textWidth)
  drawBlock(ctx,body,x,top+(heading?.height||0)+gap,textWidth)

  const host=!scripture&&template.source?new URL(template.source).hostname:''
  const source=template.attribution||(host===SITE_HOST?'':host)
  // The devotional frame runs to 36px from the edge, so the footer as drawn for the other kinds put the logo badge
  // on top of the frame's bottom line: the badge's lower edge landed 2px below it and the card looked cut at the
  // corner. Lifting the footer inside the frame keeps the badge clear of the line without touching the frame itself.
  const footerLift=scripture?26:0
  if(source){
    const sourceSize=cardSourceSize(body.size,scripture)
    // The gradient runs start -> end down the card, so the ink is chosen against the colour it will actually sit on.
    const sourceY=scripture?Math.min(h-134-footerLift,top+height+Math.round(sourceSize*.95)):h-134
    const t=Math.max(0,Math.min(1,sourceY/h))
    const bgAtSource=`#${hexToRgb(surfaceStart).map((v,i)=>Math.round(v+(hexToRgb(surfaceEnd)[i]-v)*t).toString(16).padStart(2,'0')).join('')}`
    ctx.fillStyle=scripture?readableSourceInk(bgAtSource,['#FFF9E9','#F4E4BC','#FFFFFF',surfaceInk]):surfaceInk
    ctx.direction=textDirection(source)
    ctx.font=`500 ${sourceSize}px ${font}`
    ctx.fillText(toLatinDigits(source),x,sourceY,textWidth)
  }
  ctx.strokeStyle=surfaceAccent
  ctx.globalAlpha=.48
  ctx.beginPath()
  ctx.moveTo(margin,h-105-footerLift)
  ctx.lineTo(w-margin,h-105-footerLift)
  ctx.stroke()
  ctx.globalAlpha=1
  // اللوك-أب: العلامة الأول، بعدها فاصل، وبعدها الاسمين مع بعض على ناحية واحدة.
  // قبل كده كان النص 'رفيق | Rafeeq' والعلامة على يمينه، فالفاصل وقع بين العربي
  // واللاتيني: الاسمين اتقروا كأنهم لافتتين منفصلتين واللاتيني أبعد عن العلامة.
  // دلوقتي الفاصل بيفصل العلامة عن الاسمين، والعين بتقرا: علامة، فاصل، اسم.
  const markLeft=w-margin-42
  ctx.drawImage(logo,markLeft,h-87-footerLift,42,42)
  ctx.strokeStyle=surfaceAccent
  ctx.globalAlpha=.48
  ctx.beginPath()
  ctx.moveTo(markLeft-14,h-78-footerLift)
  ctx.lineTo(markLeft-14,h-54-footerLift)
  ctx.stroke()
  ctx.globalAlpha=1
  ctx.textAlign='right'
  ctx.direction='rtl'
  ctx.font=`700 24px ${font}`
  ctx.fillText('رفيق Rafeeq',markLeft-26,h-66-footerLift)
  ctx.textAlign='left'
  ctx.direction='ltr'
  ctx.font=`500 20px ${font}`
  // البطاقة بتتحفظ وتتبعت كصورة لحد بره التطبيق، فالمكتوب عليها لازم يكون اسم رفيق مش دومين استضافة.
  // الاسم واللوجو على اليمين كفاية.
  const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(png&&fontFallback)png.fontFallback=true
  return png
}
