/* Small, bounded, local-only error journal. No analytics network requests. */
(function(){
 const KEY='danetki-v7-errors';
 let logs=[];
 try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(value))logs=value.slice(-20)}catch(e){}
 const capture=(kind,message)=>{
  const redacted=String(message||'unknown').replace(/https?:\/\/[^\s]+/g,'[url]').slice(0,280);
  logs.push({kind,message:redacted,time:new Date().toISOString()});logs=logs.slice(-30);
  try{localStorage.setItem(KEY,JSON.stringify(logs))}catch(e){}
 };
 addEventListener('error',e=>capture('error',e.message));
 addEventListener('unhandledrejection',e=>capture('rejection',e.reason?.message||String(e.reason)));
 window.DanetkiDiagnostics={
  getCount:()=>logs.length,
  download:()=>{
   const data=JSON.stringify({version:'7.0',errors:logs},null,2);
   const a=document.createElement('a');const u=URL.createObjectURL(new Blob([data],{type:'application/json'}));
   a.href=u;a.download='danetki-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  }
 };
})();
