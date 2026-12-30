import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage} from 'pdf-lib';
import type {Book} from './reportBook';

const ink=rgb(.14,.12,.22),plum=rgb(.26,.19,.4),muted=rgb(.32,.30,.38),gold=rgb(.94,.75,.47);
const rule=rgb(.86,.84,.89),lavender=rgb(.96,.95,.99),paper=rgb(1,1,1);
const width=595,height=842,left=42,inside=width-2*left;
const clean=(v:string)=>v.replace(/\s+/g,' ').trim();
const pad=(n:number)=>String(n).padStart(2,'0');

export async function renderBook(book:Book){
  const pdf=await PDFDocument.create();
  pdf.setTitle('CozyAstro · '+book.title+' · '+book.span);
  pdf.setCreator('CozyAstro LifeOS');
  const [body,bold,display]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.TimesRomanBold].map(v=>pdf.embedFont(v)));
  function wrap(input:string,font:PDFFont,size:number,max=inside){
    const lines:string[]=[];
    let row='';
    for(const word of clean(input).split(' ')){
      const next=row?row+' '+word:word;
      if(font.widthOfTextAtSize(next,size)>max&&row){lines.push(row);row=word}
      else row=next;
    }
    if(row)lines.push(row);
    return lines;
  }
  const text=(p:PDFPage,v:string,x:number,y:number,size=10,font=body,color=ink)=>p.drawText(clean(v),{x,y:height-y,size,font,color});
  const box=(p:PDFPage,x:number,y:number,w:number,h:number,color=rule)=>p.drawRectangle({x,y:height-y-h,width:w,height:h,color});
  const page=()=>pdf.addPage([width,height]);
  const cover=page();
  box(cover,0,0,width,163,plum);
  for(const radius of [26,44,62,80]){
    cover.drawCircle({x:505,y:height-78,size:radius,borderColor:gold,borderWidth:.6,borderOpacity:.53});
  }
  cover.drawSvgPath('M0 -25 Q 3 -3 20 0 Q 3 3 0 25 Q -3 3 -20 0 Q -3 -3 0 -25 Z',{x:505,y:height-78,color:gold});
  text(cover,'COZYASTRO    /    LIFEOS',left,41,10,bold,gold);
  const fs=Math.min(30,360/display.widthOfTextAtSize(book.title,1));
  text(cover,book.title,left,89,fs,display,paper);
  text(cover,book.span+'     /     '+book.sections.length+' '+(book.sections.length===1?'chapter':'chapters'),left,126,12,bold,paper);

  // Native shaping preserves names and places written in Indic scripts.
  // Keep every line of generated report text selectable.
  async function identity(v:string,y:number,size:number,font:PDFFont){
    const line=clean(v);
    try{
      const measured=font.widthOfTextAtSize(line,1);
      if(measured*size<=inside){text(cover,line,left,y,size,font,plum);return;}
    }catch{/* Not included in the standard PDF font. */}
    const canvas=document.createElement('canvas');
    canvas.width=inside*3;canvas.height=90;
    const ctx=canvas.getContext('2d')!;
    ctx.font=(font===bold?'bold ':'')+size*3+'px system-ui, sans-serif';
    ctx.fillStyle='#422f65';
    ctx.fillText(line,0,64,canvas.width);
    const png=await pdf.embedPng(canvas.toDataURL());
    cover.drawImage(png,{x:left,y:height-y-9,width:inside,height:30});
  }
  for(const [i,v] of book.identity.entries())await identity(v,[198,219,236][i],i===0?16:10,i===0?bold:body);
  box(cover,left,257,inside,1);
  text(cover,'IN THIS READING',left,280,10,bold,plum);
  const contents:{title:string;num:number}[]=[];
  for(const [index,sec] of book.sections.entries()){
    const blocks=sec.blocks.map(b=>{
      const lines=b.lines.flatMap((l,i)=>wrap(l,body,10.6,inside-22).map((v,k)=>({v,gap:k===0&&i>0?4:0})));
      const title=wrap(b.title,bold,11.5,inside-22);
      return {title,lines,h:31+title.length*15+lines.reduce((n,l)=>n+l.gap+14,0)};
    });
    contents.push({title:sec.title==='Seven areas of life'?sec.label.slice(-4)+' · '+sec.title:sec.title,num:pdf.getPageCount()+1});
    let offset=0;
    do{
      const p=page();
      text(p,'COZYASTRO     /     '+pad(index+1),left,38,9,bold,plum);
      const label=clean(sec.label.toUpperCase());
      text(p,label,width-left-bold.widthOfTextAtSize(label,9),38,9,bold,muted);
      box(p,left,51,inside,1);
      text(p,sec.title+(offset?' · continued':''),left,90,23,display,plum);
      let y=112;
      if(!offset){
        for(const s of wrap(sec.intro,body,10.5)){text(p,s,left,y,10.5,body,muted);y+=14}
        y+=7;
      }
      // Balance the remainder over pages without breaking a paragraph or
      // separating a heading from its evidence.
      const available=785-y;
      const rest=blocks.slice(offset);
      const total=rest.reduce((sum,b)=>sum+b.h,0);
      const target=total<=available?available:total/Math.ceil((total+y-112)/(785-112));
      const start=y;
      let taken=0;
      while(offset<blocks.length){
        const b=blocks[offset];
        if(b.h>available&&!taken)throw Error('This section is too long for a single page. Use Print instead.');
        if(taken&&(y+b.h>785||y-start+b.h*.5>target&&total-(y-start)<=673))break;
        box(p,left,y,inside,b.h-9,offset%2?paper:lavender);
        box(p,left,y,2,b.h-9,offset%2?rule:gold);
        let cursor=y+17;
        for(const t of b.title){text(p,t,left+11,cursor,11.5,bold,plum);cursor+=15}
        for(const l of b.lines){cursor+=l.gap;text(p,l.v,left+11,cursor,10.6);cursor+=14}
        y+=b.h;offset++;taken++;
      }
    }while(offset<blocks.length);
  }
  const method=book.method.flatMap(t=>wrap(t,body,9,inside-24));
  const methodTop=779-25-method.length*12;
  box(cover,left,methodTop,inside,779-methodTop,lavender);
  method.forEach((t,i)=>text(cover,t,left+12,methodTop+18+i*12,9,body,muted));
  const step=Math.min(22,(methodTop-303)/contents.length);
  contents.forEach((s,i)=>{
    const y=302+i*step;
    text(cover,pad(i+1),left,y,9,bold,muted);
    text(cover,s.title,left+26,y,10.4,body,plum);
    text(cover,pad(s.num),width-left-14,y,10,bold,plum);
  });
  if(contents.length<8){
    let y=332+contents.length*step;
    const section=book.sections[0];
    const b=section.blocks[0];
    text(cover,'A first look',left,y,19,display,plum);y+=25;
    for(const v of [section.intro,b.title,...b.lines.slice(0,2)]){
      const lines=wrap(v,body,11);
      if(y+lines.length*15>methodTop-8)break;
      for(const t of lines){text(cover,t,left,y,11,body,muted);y+=15}
      y+=6;
    }
  }
  const pages=pdf.getPages();
  pages.forEach((p,i)=>{
    box(p,left,793,inside,.7);
    text(p,'CozyAstro    /    For personal reflection    /    '+book.span,left,812,8.5,body,muted);
    text(p,pad(i+1)+'   /   '+pad(pages.length),width-left-42,812,9,bold,plum);
  });
  return pdf.save();
}

export async function downloadBook(book:Book){
  const bytes=await renderBook(book);
  const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download='CozyAstro-'+book.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-'+book.span.replace(/\s+–\s+/g,'-')+'.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
