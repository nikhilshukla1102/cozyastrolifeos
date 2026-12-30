import {PDFDocument,PDFName,StandardFonts,rgb,type PDFFont,type PDFPage} from 'pdf-lib';
import type {Book} from './reportBook';
import {diagramCells,chartKey,type Diagram} from './reportCharts';
import {RASHIS} from './constants';
import type {MonthReading} from './reportMonths';
import {shortDate} from './reportYears';

const hex=(v:number)=>rgb((v>>16)/255,((v>>8)&255)/255,(v&255)/255);
const ink=hex(0x231f32),plum=hex(0x382753),night=hex(0x231937),muted=hex(0x575369),gold=hex(0xedbf78);
const rule=hex(0xe1d9d0),lavender=hex(0xf4f1fa),paper=hex(0xfffdf9),copper=hex(0x875121),jade=hex(0x21635c);
const width=595,height=842,left=42,inside=width-2*left;
const clean=(v:string)=>v.replace(/\s+/g,' ').trim();
const pad=(n:number)=>String(n).padStart(2,'0');
const DEG=Math.PI/180;

export async function renderBook(book:Book){
  const pdf=await PDFDocument.create();
  pdf.setTitle('CozyAstro · '+book.title+' · '+book.span);
  pdf.setCreator('CozyAstro LifeOS');
  const [body,bold,display,italic]=await Promise.all([StandardFonts.Helvetica,StandardFonts.HelveticaBold,StandardFonts.TimesRomanBold,StandardFonts.TimesRomanItalic].map(v=>pdf.embedFont(v)));
  const length=(s:string,font:PDFFont,size:number)=>font.widthOfTextAtSize(clean(s),size);
  function wrap(input:string,font:PDFFont,size:number,max=inside){
    const lines:string[]=[];
    let row='';
    for(const word of clean(input).split(' ')){
      const next=row?row+' '+word:word;
      if(length(next,font,size)>max&&row){lines.push(row);row=word}
      else row=next;
    }
    if(row)lines.push(row);
    return lines;
  }
  const text=(p:PDFPage,v:string,x:number,y:number,size=10,font=body,color=ink)=>p.drawText(clean(v),{x,y:height-y,size,font,color});
  const center=(p:PDFPage,v:string,x:number,y:number,size=10,font=body,color=ink)=>text(p,v,x-length(v,font,size)/2,y,size,font,color);
  const right=(p:PDFPage,v:string,x:number,y:number,size=10,font=body,color=ink)=>text(p,v,x-length(v,font,size),y,size,font,color);
  function write(p:PDFPage,v:string,x:number,y:number,w:number,size=10.5,font=body,color=ink,leading=14){
    for(const row of wrap(v,font,size,w)){text(p,row,x,y,size,font,color);y+=leading}
    return y;
  }
  const box=(p:PDFPage,x:number,y:number,w:number,h:number,color=rule)=>p.drawRectangle({x,y:height-y-h,width:w,height:h,color});
  const dot=(p:PDFPage,x:number,y:number,size:number,color=gold)=>p.drawCircle({x,y:height-y,size,color});
  function star(p:PDFPage,x:number,y:number,scale:number,color=gold){
    p.drawSvgPath('M0 -16 Q 2 -2 12 0 Q 2 2 0 16 Q -2 2 -12 0 Q -2 -2 0 -16 Z',{x,y:height-y,color,scale});
  }
  function ornament(p:PDFPage,x:number,y:number,r:number){
    for(const scale of [.74,.94,1])p.drawCircle({x,y:height-y,size:r*scale,borderWidth:.6,borderColor:gold,borderOpacity:.42});
    for(let i=0;i<72;i++){
      const a=i*5*DEG;
      const px=x+r*.97*Math.cos(a),py=y+r*.97*Math.sin(a);
      if(i%9===0)star(p,px,py,.42);else dot(p,px,py,i%3===0?1.25:.52);
    }
  }
  function chart(p:PDFPage,d:Diagram,x:number,y:number,w:number){
    const k=w/384;
    const xx=(v:number)=>x+(v-8)*k,yy=(v:number)=>y+(v-8)*k;
    for(const cell of diagramCells(d)){
      const color=cell.highlight?hex(0xffe4b1):cell.h===1?hex(0xe9e1f4):cell.h%3===1?lavender:paper;
      const path=cell.points.map(([a,b],i)=>(i?'L':'M')+xx(a)+' '+yy(b)).join(' ')+' Z';
      p.drawSvgPath(path,{x:0,y:height,color,borderColor:hex(0xb69b7b),borderWidth:.7});
      const size=cell.pack.height*k;
      const [a,b]=cell.pack.label;
      center(p,cell.h+' '+cell.sign,xx(a),yy(b)+size*.23,size*.71,bold,copper);
      for(const l of cell.labels)center(p,l.name,xx(l.xy[0]),yy(l.xy[1])+size*.26,size*.78,bold,plum);
    }
    for(const a of [0,w])for(const b of [0,w])dot(p,x+a,y+b,1.8,copper);
    star(p,x+w/2,y+w/2,.38,copper);
  }
  const page=()=>{const p=pdf.addPage([width,height]);box(p,0,0,width,height,paper);return p};
  const links:{p:PDFPage;x:number;y:number;w:number;h:number;to:number}[]=[];
  function head(p:PDFPage,leftLabel:string,rightLabel:string){
    star(p,left+6,34,.51,copper);
    text(p,leftLabel.toUpperCase(),left+20,37,9,bold,plum);
    right(p,rightLabel.toUpperCase(),width-left,37,8.6,bold,muted);
    box(p,left,50,inside,.65);
  }
  const cover=page();
  const natal=book.charts[0];
  const months=book.sections.flatMap(s=>s.months??[]);
  box(cover,0,0,width,628,night);
  box(cover,0,628,width,3,gold);
  ornament(cover,width/2,382,224);
  for(let i=0;i<30;i++){
    const x=i%2?28+(i*11)%58:width-28-(i*11)%58,y=105+(i*71)%496;
    if(i%6===0)star(cover,x,y,.3);else dot(cover,x,y,.9);
  }
  center(cover,'C O Z Y A S T R O     /     L I F E O S',width/2,43,10,bold,gold);
  const fs=Math.min(36,510/length(book.title,display,1));
  center(cover,book.title,width/2,99,fs,display,paper);
  center(cover,book.span+(months.length?'    /    '+months.length+' monthly readings':''),width/2,130,14,italic,gold);
  if(natal){
    box(cover,131.5,216,332,332,gold);
    box(cover,133,217.5,329,329,night);
    chart(cover,natal,137.5,222,320);
    center(cover,'D1   /   '+RASHIS[natal.asc].name.toUpperCase()+' RISING   /   BIRTH CHART',width/2,573,9,bold,gold);
  }else{
    star(cover,width/2,372,3);
    center(cover,'Stable signs only',width/2,475,20,display,paper);
    center(cover,'Birth time needed for house charts',width/2,499,11,body,gold);
  }
  text(cover,'P R E P A R E D   F O R',left,670,9,bold,copper);
  // Let the device shape Indic names and places. Generated text stays selectable.
  async function identity(v:string,y:number,size:number,font:PDFFont){
    const line=clean(v);
    try{
      if(length(line,font,size)<=inside){text(cover,line,left,y,size,font,plum);return;}
    }catch{/* Not included in the standard PDF font. */}
    const canvas=document.createElement('canvas');
    canvas.width=inside*3;canvas.height=100;
    const ctx=canvas.getContext('2d')!;
    ctx.font=(font===bold?'bold ':'')+size*3+'px system-ui, sans-serif';
    ctx.fillStyle='#422f65';
    ctx.fillText(line,0,68,canvas.width);
    const png=await pdf.embedPng(canvas.toDataURL());
    cover.drawImage(png,{x:left,y:height-y-11,width:inside,height:33});
  }
  for(const [i,v] of book.identity.entries())await identity(v,[706,734,753][i],i===0?21:11,i===0?bold:body);
  const contents:{title:string;num:number}[]=[];
  const indexPage=page();
  if(natal){
    const p=page();
    head(p,'Chart guide','Whole-sign houses');
    text(p,'Your Kundali',left,94,30,display,plum);
    write(p,'Start with house 1 at the top and count counterclockwise. The letters beside a house number identify its sign. An asterisk marks retrograde motion for non-node planets.',left,120,inside,10.5,body,muted);
    const panels=book.charts.slice(1);
    const panelsX=[left,318,318],panelsY=[168,168,462];
    const small=panels.length>2;
    for(const [i,d] of panels.entries()){
      const x=panelsX[i],y=panelsY[i];
      text(p,d.name,x,y,14,display,plum);
      right(p,RASHIS[d.asc].name+' rising',x+232,y,9,body,muted);
      chart(p,d,x,y+14,232);
    }
    const y=panels.length?462:190;
    const w=small?232:inside;
    text(p,'D1 · Natal placements',left,y,15,display,plum);
    box(p,left,y+14,w,22,plum);
    for(const [v,x] of [['Planet',8],['Sign',78],['House',135],['Degree',178]] as const)text(p,v,left+x,y+29,9,bold,paper);
    natal.bodies.forEach((b,i)=>{
      const top=y+36+i*22;
      if(i%2===0)box(p,left,top,w,22,lavender);
      text(p,b.id+(b.retro?'*':''),left+8,top+15,9.5,bold,plum);
      text(p,RASHIS[b.sign].name,left+78,top+15,9.4);
      text(p,'H'+b.house,left+140,top+15,9.5);
      text(p,b.degree===undefined?'—':(Math.floor(b.degree*100)/100).toFixed(2)+'°',left+178,top+15,9.4);
    });
    if(!panels.length)write(p,'Only divisions that stay consistent across the recorded birth-time range can be drawn.',left,465,inside);
    write(p,chartKey,left,746,inside,9.2,bold,plum);
    write(p,'D9 explores partnerships, D10 work and D2 resources. Transits use natal houses. Solar returns use their own ascendant.',left,766,inside,9,body,muted,12);
  }
  const dated:{m:MonthReading;num:number}[]=[];
  function monthlyPage(m:MonthReading){
    const p=page();
    dated.push({m,num:pdf.getPageCount()});
    head(p,'Monthly forecast',book.span+'    /    '+m.name);
    text(p,m.name+' '+m.year,left,94,31,display,plum);
    const lead=m.lead;
    right(p,shortDate(lead.date)+'   /   '+lead.time+' LOCAL',width-left,91,9,bold,copper);
    const x=m.chart?286:left,w=width-left-x;
    if(m.chart){
      chart(p,m.chart,left,118,226);
      center(p,'Gold marks '+lead.planet+' in H'+lead.house+' · Natal houses',left+113,362,9,bold,copper);
    }
    const intro=(size:number)=>{
      const title=wrap(lead.headline,display,16,w);
      const reading=wrap(lead.reading,body,size,w);
      const reason=wrap(m.basis,body,size,w);
      const balance=wrap(m.balance,body,size,w);
      return {title,reading,reason,balance,h:title.length*18+(reading.length+reason.length+balance.length)*(size+3.2)+27};
    };
    let size=10.7;
    while(size>9&&intro(size).h>246)size-=.25;
    const {title,reading,reason,balance}=intro(size);
    let cursor=131;
    for(const l of title){text(p,l,x,cursor,16,display,plum);cursor+=18}
    cursor+=5;
    for(const lines of [reading,reason,balance]){
      for(const l of lines){text(p,l,x,cursor,size,body,lines===reading?ink:muted);cursor+=size+3.2}
      cursor+=7;
    }
    let y=Math.max(383,cursor+2);
    const phaseHeight=38+15*m.periods.length;
    box(p,left,y,inside,phaseHeight,lavender);
    box(p,left,y,3,phaseHeight,plum);
    text(p,'VIMSHOTTARI',left+14,y+19,9,bold,plum);
    right(p,'Major   /   Sub   /   Smaller period',width-left-13,y+19,9,italic,plum);
    for(const [i,line] of m.periods.entries())text(p,line,left+14,y+37+15*i,10.3,body);
    y+=phaseHeight+29;
    text(p,'Dates to watch',left,y,17,display,plum);
    right(p,'Times are approximate',width-left,y,9,italic,muted);
    y+=13;
    const available=(m.step?697:778)-y;
    const rows=(fontSize:number,withDetail=true)=>m.highlights.map(e=>{
      const heading=wrap(e.iso===lead.iso?'Main transit · '+e.period:e.headline,bold,fontSize,inside-104);
      const lines=wrap(e.iso===lead.iso?e.detail:e.reading+(withDetail?' '+e.detail:''),body,fontSize,inside-104);
      return {e,heading,lines,h:(heading.length+lines.length)*(fontSize+2.7)+20};
    });
    const detailsFit=rows(9.45).reduce((n,r)=>n+r.h,0)<=available;
    let fs=10.2;
    while(fs>8.7&&rows(fs,detailsFit).reduce((n,r)=>n+r.h,0)>available)fs-=.25;
    for(const r of rows(fs,detailsFit)){
      const e=r.e;
      box(p,left,y,inside,.6);
      dot(p,left+4,y+15,3.2,e.iso===lead.iso?copper:jade);
      text(p,shortDate(e.date),left+15,y+18,10.3,bold,plum);
      text(p,e.time,left+15,y+31,9,body,muted);
      let row=y+18;
      for(const l of r.heading){text(p,l,left+94,row,fs,bold,ink);row+=fs+2.7}
      for(const l of r.lines){text(p,l,left+94,row,fs,body,muted);row+=fs+2.7}
      y+=r.h;
    }
    if(m.step){
      const top=Math.max(y+4,707);
      box(p,left,top,inside,780-top,plum);
      star(p,left+23,top+21,.55);
      text(p,'ONE STEP FOR '+m.name.toUpperCase(),left+42,top+24,9,bold,gold);
      write(p,m.step,left+42,top+43,inside-56,11,body,paper,14);
    }
  }

  for(const [index,sec] of book.sections.entries()){
    const blocks=sec.blocks.map(b=>{
      const lines=b.lines.flatMap((l,i)=>wrap(l,body,10.6,inside-28).map((v,k)=>({v,gap:k===0&&i>0?4:0})));
      const title=wrap(b.title,bold,11.5,inside-28);
      return {title,lines,h:36+title.length*15+lines.reduce((n,l)=>n+l.gap+14,0)};
    });
    contents.push({title:sec.title==='Seven areas of life'?sec.label.slice(-4)+' · '+sec.title:sec.title,num:pdf.getPageCount()+1});
    let offset=0;
    do{
      const p=page();
      head(p,'CozyAstro   /   '+pad(index+1),sec.label);
      text(p,sec.title+(offset?' · continued':''),left,91,25,display,plum);
      let y=116;
      if(!offset){
        y=write(p,sec.intro,left,y,inside,10.5,body,muted)+10;
        if(sec.returnChart){
          const d=sec.returnChart;
          chart(p,d,left,y,225);
          let top=y+11;
          for(const b of sec.blocks.slice(0,2)){
            text(p,b.title,left+244,top,13,display,plum);
            top+=19;
            for(const t of b.lines)top=write(p,t,left+244,top,inside-244,9.8,body,ink,12.6)+2;
            top+=7;
          }
          center(p,'Solar return · Muntha in H'+d.highlight,left+112,y+242,9,bold,copper);
          y=Math.max(y+262,top+6);
          offset=2;
        }
      }
      const available=785-y;
      const rest=blocks.slice(offset);
      const total=rest.reduce((sum,b)=>sum+b.h,0);
      const target=total<=available?available:total/Math.ceil((total+y-116)/(785-116));
      const start=y;
      let taken=0;
      while(offset<blocks.length){
        const b=blocks[offset];
        if(b.h>available&&!taken)throw Error('This section is too long for a single page. Use Print instead.');
        if(taken&&(y+b.h>785||y-start+b.h*.5>target&&total-(y-start)<=669))break;
        box(p,left,y,inside,b.h-9,offset%2?hex(0xf9f4ea):lavender);
        box(p,left,y,2.3,b.h-9,offset%2?gold:plum);
        let cursor=y+19;
        for(const t of b.title){text(p,t,left+14,cursor,11.5,bold,plum);cursor+=15}
        cursor+=2;
        for(const l of b.lines){cursor+=l.gap;text(p,l.v,left+14,cursor,10.6);cursor+=14}
        y+=b.h;offset++;taken++;
      }
    }while(offset<blocks.length);
    for(const m of sec.months??[])monthlyPage(m);
  }
  const p=indexPage;
  head(p,'Reading guide',book.span);
  text(p,'In this reading',left,93,29,display,plum);
  text(p,'Select a chapter or month to jump to its page.',left,116,10.5,body,muted);
  const list=natal?[{title:'Your Kundali · Charts and key',num:3},...contents]:contents;
  const count=Math.min(15,list.length);
  list.forEach((s,i)=>{
    const col=i>=15?1:0,x=left+col*262;
    const y=146+(i%15)*20;
    const w=list.length>15?248:inside;
    if(i%2===0)box(p,x,y-13,w,18,lavender);
    const size=Math.min(10.5,(w-49)/length(s.title,body,1));
    text(p,s.title,x+8,y,size,body,ink);
    right(p,pad(s.num),x+w-8,y,9.7,bold,plum);
    links.push({p,x,y:y-14,w,h:20,to:s.num});
  });
  let y=146+count*20+15;
  if(months.length){
    text(p,'Month by month',left,y,18,display,plum);y+=16;
    for(const year of [...new Set(months.map(m=>m.year))]){
      box(p,left,y,inside,26,lavender);
      box(p,left,y,54,26,plum);
      center(p,String(year),left+27,y+17,10,bold,paper);
      for(const {m,num} of dated.filter(row=>row.m.year===year)){
        const x=left+54+(Number(m.key.slice(5))-1)*38;
        center(p,m.name.slice(0,3),x+19,y+16.5,9.8,bold,plum);
        links.push({p,x,y,w:38,h:26,to:num});
      }
      y+=30;
    }
    y+=7;
    y=write(p,'Each month follows the active periods and selected sign changes, stations or degree contacts with natal planets. The gold house marks the moving planet at the highlighted local time.',left,y+10,inside,9.3,body,muted,12);
  }
  const method=book.method.flatMap(t=>wrap(t,body,9,inside-24));
  const methodTop=779-25-method.length*12;
  box(p,left,methodTop,inside,779-methodTop,lavender);
  method.forEach((t,i)=>text(p,t,left+12,methodTop+18+i*12,9,body,muted));
  if(methodTop-y>135){
    const first=book.sections[0];
    text(p,'A first look',left,y+24,19,display,plum);
    y+=49;
    for(const v of [first.intro,...first.blocks.slice(0,2).flatMap(b=>[b.title,...b.lines])]){
      const lines=wrap(v,body,11);
      if(y+lines.length*15>methodTop-6)break;
      for(const t of lines){text(p,t,left,y,11,body,muted);y+=15}
      y+=6;
    }
  }
  const pages=pdf.getPages();
  pages.forEach((p,i)=>{
    box(p,left,793,inside,.7);
    text(p,'CozyAstro    /    For personal reflection    /    '+book.span,left,812,8.5,body,muted);
    if(i!==1){
      right(p,'Contents',width-left-80,812,9,bold,jade);
      links.push({p,x:width-left-135,y:798,w:64,h:22,to:2});
    }
    right(p,pad(i+1)+'   /   '+pad(pages.length),width-left,812,9,bold,plum);
  });
  for(const {p,x,y,w,h,to} of links){
    const link=pdf.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),
      Rect:[x,height-y-h,x+w,height-y],Border:[0,0,0],Dest:[pages[to-1].ref,PDFName.of('Fit')]});
    p.node.addAnnot(pdf.context.register(link));
  }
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
