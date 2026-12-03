import {submitIndexNowSitemap} from '../server/indexnow.mjs'

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  if(req.method!=='GET'){res.statusCode=405;return res.end(JSON.stringify({ok:false,code:'method_not_allowed'}))}
  if(process.env.VERCEL_ENV!=='production'){res.statusCode=409;return res.end(JSON.stringify({ok:false,code:'production_deployment_required'}))}
  const secret=process.env.CRON_SECRET
  if(!secret){res.statusCode=503;return res.end(JSON.stringify({ok:false,code:'cron_not_configured'}))}
  if(req.headers.authorization!==`Bearer ${secret}`){res.statusCode=401;return res.end(JSON.stringify({ok:false,code:'not_allowed'}))}
  try{const since=new Date(Date.now()-86400000).toISOString().slice(0,10);const result=await submitIndexNowSitemap(fetch,since);return res.end(JSON.stringify({ok:true,...result,since}))}
  catch(error){res.statusCode=502;return res.end(JSON.stringify({ok:false,code:error.message==='indexnow_rejected'?'indexnow_rejected':'submission_failed',...(error.status?{status:error.status}:{})}))}
}
