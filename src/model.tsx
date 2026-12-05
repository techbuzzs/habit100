import {choices,metric} from "./types";
import {dayKey,daysFrom,jsonArray} from "./common";
import type {Inputs,Model} from "./types";
type Habit={name:string;freq:number;days:Record<string,number>};
const initial={list:JSON.stringify([{name:"Read 30 minutes",freq:7,days:{}}]),selected:"1",name:"",freq:"Daily",range:"100 days"};
const habits=(v:Inputs)=>jsonArray(v.list,10).map(row=>{
 const h=row as Habit;
 if(!h||typeof h.name!=="string"||![5,7].includes(h.freq)||!h.days||Object.entries(h.days).some(([day,n])=>!/^\d{4}-\d{2}-\d{2}$/.test(day)||![1,2,3].includes(n)))throw Error("Invalid habit data.");
 return h;
});
function selection(v:Inputs){const list=habits(v),i=Number(v.selected)-1;if(!list[i])throw Error("Enter an existing habit number.");return {list,i,habit:list[i]};}
function download(name:string,dates:string[],habit:Habit){
 const canvas=document.createElement("canvas");canvas.width=1100;canvas.height=360;
 const ctx=canvas.getContext("2d");if(!ctx)return;
 const theme=getComputedStyle(document.documentElement);
 const pick=(k:string)=>theme.getPropertyValue(k).trim();
 ctx.fillStyle=pick("--bg-canvas");ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle=pick("--text-primary");ctx.font="bold 38px system-ui";ctx.fillText(name,35,64,1000);
 ctx.font="21px system-ui";ctx.fillText(dates[0]+" to "+dates.at(-1)+" · "+location.hostname,35,104,1000);
 dates.forEach((day,i)=>{ctx.globalAlpha=[.15,.37,.66,1][habit.days[day]??0];ctx.fillStyle=pick("--accent");ctx.fillRect(35+Math.floor(i/7)*20,145+(i%7)*22,16,16);});
 canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="habit-heatmap.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
}
import {trackEvent} from "./lib/track";
export const model:Model={initial,autoSave:true,
 fields:[{key:"selected",label:"Habit number",kind:"number",min:1,max:10},{key:"name",label:"New habit name"},{key:"freq",label:"Target",kind:"select",options:choices(["Daily","5× per week"])},{key:"range",label:"Calendar range",kind:"select",options:choices(["100 days","365 days"])}],
 actions:[{label:"Add habit",apply:v=>{const list=habits(v),name=v.name.trim();if(!name||list.length>=10)throw Error("Name the habit and keep at most ten.");return {...v,selected:String(list.length+1),name:"",list:JSON.stringify([...list,{name,freq:v.freq==="Daily"?7:5,days:{}}])};}}],
 extra({inputs,update}){
  let chosen:ReturnType<typeof selection>;
  try{chosen=selection(inputs);}catch{return <p>Choose an existing habit to view its calendar.</p>;}
  const {habit,list}=chosen,size=inputs.range==="100 days"?100:365,today=dayKey(),dates=Array.from({length:size},(_,i)=>daysFrom(today,i-size+1));
  return <><p>{list.map((h,i)=>(i+1)+". "+h.name).join(" · ")}</p><div className="bench-scroll"><div style={{display:"grid",gridTemplateRows:"repeat(7, 1.75rem)",gridAutoFlow:"column",gridAutoColumns:"1.75rem",gap:3,width:"max-content"}}>
    {dates.map(day=>{const n=habit.days[day]??0;return <button aria-label={day+", "+n+" completions"} key={day} type="button" onClick={()=>{const next=(n+1)%4;if(next)habit.days[day]=next;else delete habit.days[day];update({...inputs,list:JSON.stringify(list)});trackEvent("activate");}} style={{background:n?"var(--accent)":"var(--bg-elevated)",color:n?"var(--accent-fg)":"var(--text-primary)",opacity:n?[0,.5,.75,1][n]:1,border:"1px solid var(--border)",borderRadius:"var(--radius)"}}>{n}</button>;})}
  </div></div><button className="button-outline" type="button" onClick={()=>{download(habit.name,dates,habit);trackEvent("share");}}>Download heatmap PNG</button></>;
 },
 run(v){
  const {habit}=selection(v),size=v.range==="100 days"?100:365,today=dayKey(),dates=Array.from({length:size},(_,i)=>daysFrom(today,i-size+1));
  let best=0,current=0,periods:number[]=[];
  if(habit.freq===7)periods=dates.map(day=>habit.days[day]?1:0);
  else for(let end=size;end>=7;end-=7)periods.unshift(dates.slice(end-7,end).filter(day=>habit.days[day]).length>=5?1:0);
  for(const count of periods){current=count?current+1:0;best=Math.max(best,current);}
  if(habit.freq===7&&!habit.days[today]){current=0;for(let i=dates.length-2;i>=0&&habit.days[dates[i]];i--)current++;}
  const completed=dates.filter(day=>habit.days[day]).length,expected=habit.freq===7?size:Math.floor(size/7)*5;
  return {title:habit.name,metrics:[metric("Current streak",current+(habit.freq===7?" days":" weeks")),metric("Best streak",best),metric("Completion",Math.min(100,Math.round(completed/expected*100))+"%"),metric("Active days",completed)],
   caption:"Five-day targets use consecutive seven-day windows ending today. Click a day to cycle its count from zero to three."};
 }
};
