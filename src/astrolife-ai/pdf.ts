import {PDFDocument,StandardFonts,rgb,type PDFPage} from 'pdf-lib';
import type {Turn} from './client';

// Use standard text for selectable Latin lines, and browser shaping for scripts
// such as Devanagari and Gujarati which are unsupported by standard PDF fonts.
export async function chatPDF(turns:Turn[]){
  const pdf=await PDFDocument.create();
  pdf.setTitle('AstroLife AI • Conversation');
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const plum=rgb(.23,.17,.36),ink=rgb(.14,.12,.16),muted=rgb(.36,.33,.39);
  let page:PDFPage, y=0;
  function next(){
    page=pdf.addPage([595,842]);
    page.drawRectangle({x:0,y:765,width:595,height:77,color:plum});
    page.drawText('AstroLife AI',{x:42,y:795,size:22,font:bold,color:rgb(1,.95,.84)});
    page.drawText('COZYASTRO    /    CHAT',{x:431,y:797,size:10,font:bold,color:rgb(.93,.85,.99)});
    page.drawLine({start:{x:42,y:53},end:{x:553,y:53},color:rgb(.85,.83,.89)});
    page.drawText('Astrological reflections only. Outcomes are uncertain.',{x:42,y:32,size:9,font:regular,color:muted});
    page.drawText(String(pdf.getPageCount()),{x:537,y:32,size:10,font:bold,color:plum});
    y=730;
  }
  const canvas=document.createElement('canvas');
  canvas.width=1530;canvas.height=66;
  const ctx=canvas.getContext('2d')!;
  ctx.font='33px system-ui, sans-serif';
  const measure=(line:string)=>{
    try{return regular.widthOfTextAtSize(line,11)}
    catch{return ctx.measureText(line).width/3}
  };
  async function line(value:string) {
    if(y<75) next();
    if(value){
      try {page.drawText(value,{x:42,y,size:11,font:regular,color:ink})}
      catch {
        ctx.clearRect(0,0,1530,66);ctx.fillStyle='#241f2a';
        ctx.fillText(value,0,45,1530);
        const png=await pdf.embedPng(canvas.toDataURL());
        page.drawImage(png,{x:42,y:y-7,width:510,height:22});
      }
    }
    y-=18;
  }
  next();
  for(const turn of turns){
    for(const [label,body] of [['You',turn.question],['AstroLife AI',turn.answer]]){
      if(y<124)next();
      page!.drawText(label+'    /    '+turn.reading_date,{x:42,y,size:10,font:bold,color:plum});
      y-=21;
      for(const paragraph of body.replace(/[^\S\n]+/g,' ').split('\n')){
        let row='';
        for(const word of paragraph.split(' ')){
          if(row && measure(row+' '+word)>508){await line(row);row=''}
          if(measure(word)>508){
            for(const letter of word){
              if(measure(row+letter)>508){await line(row);row=''}
              row+=letter;
            }
          }else row+=(row?' ':'')+word;
        }
        await line(row);
      }
      y-=12;
    }
  }
  const bytes=await pdf.save();
  const url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}));
  const a=document.createElement('a');
  a.href=url;a.download='AstroLife-chat-'+turns[0].reading_date+'.pdf';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
