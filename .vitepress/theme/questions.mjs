export const topics = [
 ['Member access','member-admin','What HTTP status code does a signed-in member receive when requesting GET /api/admin?','Can a regular member open the admin endpoint?'],
 ['Role downgrade','role-downgrade','After an administrator becomes a member, what status should the existing session see on the next GET /api/admin request?','I lost admin privileges while logged in. Can I still access the admin API?'],
 ['Signed out','dashboard-logout','I ended my session. Where does the private area send me if I reopen it?','Where does the dashboard send me after logout?'],
 ['Password','password-length','What minimum password length does signup require?','How long must my password be?'],
 ['Visitor','visitor-admin','What status does a signed-out visitor get from GET /api/admin?','What happens if I request the admin endpoint without logging in?'],
 ['Administrator','administrator-admin','What HTTP status does an administrator receive from GET /api/admin?','Can an administrator access the admin endpoint?'],
 ['New account','signup-role','What role do new signups get?','What kind of account do I start with?'],
 ['First request','signup-admin','Can a newly registered member access GET /api/admin?','I just signed up and logged in. What status will the admin API return?'],
 ['Sign out','logout-session','What happens to my session after logout?','Does signing out end my session on the server?'],
 ['Home page','home-public','Who can view the home page?','Can guests see the homepage?'],
 ['Dashboard','dashboard-private','Is the dashboard public or private?','Does the dashboard require sign-in?'],
 ['Promotion','promotion','What tool can promote a member to administrator?','How does a member become an administrator?'],
 ['Role check','role-check','Which role does a protected request check?','Where does the app look up my current permissions?']
]
export const unsupported = /billing|credit card|cost|price|expir|reset|delet|refund|payment|subscription|two.factor|2fa|mfa|recover|locked|timeout|password (?:strength|complexity)|special characters|[?].+\?/
export const examples = [...topics.map(([label,,q])=>[label,q]),['Billing','How much does the annual billing plan cost?'],['Reset','How can I reset my password?']]
export const normalize = q=>q.trim().toLowerCase().replace(/[?.!]+$/,'').replace(/\s+/g,' ')
let embed,vectors
export async function suggest(q){
 const {pipeline,env}=await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2')
 env.allowLocalModels=false
 embed??=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8',device:'wasm'})
 const encode=async xs=>(await embed(xs,{pooling:'mean',normalize:true})).tolist()
 vectors??=await encode(topics.flatMap(t=>t.slice(2)))
 const [v]=await encode([q])
 const score=row=>row.reduce((total,x,i)=>total+x*v[i],0)
 return topics.map((t,i)=>({text:t[2],score:Math.max(score(vectors[i*2]),score(vectors[i*2+1]))}))
   .filter(t=>t.score>=.46).sort((a,b)=>b.score-a.score).slice(0,2)
}
