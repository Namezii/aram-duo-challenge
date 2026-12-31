const fs=require('node:fs'),path=require('node:path')
const {files,assets,builds}=require('./source.json')
// Add GitHub sign-in to older exports that only offered the email form.
const login='components/OAuthLoginButton.tsx'
if(!files[login].includes('signInWithOAuth')){
  files[login]=files[login].replace('return <form',`return <><button style={{...style,cursor:'pointer',marginBottom:14,fontWeight:700}} disabled={busy} onClick={async()=>{B(true);const {error}=await client.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.origin+import.meta.env.BASE_URL}});if(error){M(error.message);B(false)}}}>Continuer avec GitHub</button><form`).replace('</form>','</form></>').replace('Adresse courriel','Courriel du membre Supabase')
  files['pages/login.tsx']=files['pages/login.tsx'].replace('Utilise ton adresse courriel associée au défi.','Utilise un compte GitHub dont le courriel principal correspond à celui du défi. Le lien par courriel est réservé aux membres Supabase du projet.')
}
if(!files[login].includes("provider:'google'")){
  files[login]=files[login].replace('return <><button',`return <><button style={{...style,background:'#fff',color:'#182233',cursor:'pointer',marginBottom:10,fontWeight:700}} disabled={busy} onClick={async()=>{B(true);const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+import.meta.env.BASE_URL,queryParams:{prompt:'select_account'}}});if(error){M(error.message);B(false)}}}>Continuer avec Google</button><button`)
  files['pages/login.tsx']=files['pages/login.tsx'].replace('Utilise un compte GitHub dont le courriel principal correspond à celui du défi.', 'Utilise le compte Google associé au défi ou ton compte GitHub lié.')
}
for(const [name,text] of Object.entries(files)){
 if(!/^[\w./-]+$/.test(name)||name.includes('..')||name.startsWith('/')||name.startsWith('.'))throw Error(name)
 fs.mkdirSync(path.dirname(name),{recursive:true});fs.writeFileSync(name,text)
}
fs.mkdirSync('public/_cdn/static',{recursive:true})
fs.writeFileSync('public/builds.json',JSON.stringify(builds))
const queue=assets.slice()
async function download(){
 while(queue.length){
 const [name,size]=queue.pop()
 if(!/^[\w.-]+$/.test(name)||name.includes('..'))throw Error(name)
 const out='public/_cdn/static/'+name
 if(fs.existsSync(out)&&fs.statSync(out).size===size)continue
 for(let i=0;i<4;i++)try{
 const res=await fetch('https://aram-duo-challenge.floot.app/_cdn/static/'+name,{signal:AbortSignal.timeout(45000)})
 if(!res.ok)throw Error(name+' '+res.status)
 const buf=Buffer.from(await res.arrayBuffer())
 if(buf.length!==size)throw Error(name+' taille '+buf.length+' attendue '+size)
 fs.writeFileSync(out,buf);break
 }catch(e){if(i===3)throw e;await new Promise(r=>setTimeout(r,1200*(i+1)))}
 }
}
Promise.all(Array.from({length:5},download)).then(()=>console.log('Verified assets:',assets.length,assets.reduce((a,x)=>a+x[1],0))).catch(e=>{console.error(e);process.exitCode=1})
