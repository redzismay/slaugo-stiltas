
(async()=>{
const $=id=>document.getElementById(id), msg=s=>{$('status').textContent=s}, show=(id,b)=>$(id).classList.toggle('hidden',!b);
const cfg=window.TILTO_CONFIG;
if(!cfg?.url?.startsWith('https://')||!cfg?.key||cfg.key.startsWith('YOUR_')||!window.supabase){msg('Paskyrų sistema dar ruošiama.');return;}
const db=window.supabase.createClient(cfg.url,cfg.key); const redirect=location.origin+'/profiliai.html';
let user=null, rows=[], recovery=false;
const categories={
prof:'Profesionali slauga ir socialinė priežiūra',
buitis:'Pagalba buityje ir draugija',
social:'Socialinio darbuotojo profesionali konsultacija'
};
const fail=()=>msg('Veiksmo atlikti nepavyko. Patikrinkite duomenis arba bandykite vėliau.');
async function run(fn){try{await fn()}catch(e){fail();}}
function render(){const q=$('query').value.trim().toLocaleLowerCase('lt'), role=$('filterRole').value, cat=$('filterCategory').value;const filtered=rows.filter(r=>r.role===role&&(!cat||r.category===cat)&&(!q||(r.name+' '+r.city).toLocaleLowerCase('lt').includes(q)));$('results').replaceChildren();$('count').textContent=filtered.length?'Rasta: '+filtered.length:'Šiuo metu atitinkančių profilių nėra.';for(const r of filtered){const card=document.createElement('article');card.className='provider';for(const [tag,value] of [['h3',r.name],['p',r.city],['p',categories[r.category]],['p',r.description],['p',r.car&&r.role==='provider'?'Gali pavėžėti':''],['p',r.contact?'Kontaktas: '+r.contact:'Kontaktas nepaskelbtas']]){if(!value)continue;const el=document.createElement(tag);el.textContent=value;card.append(el)}$('results').append(card)}}
async function load(){const {data,error}=await db.from('tilto_profiliai').select('*').eq('id',user.id).maybeSingle();if(error)throw error;$('profile').reset();if(data){for(const k of ['role','name','city','category','description','contact'])$(k).value=data[k];for(const k of ['car','visible'])$(k).checked=data[k];$('approval').textContent=!data.visible?'Profilis paslėptas.':data.approved?'Profilis matomas.':'Laukiama administratoriaus patvirtinimo.';}else $('approval').textContent='Užpildykite profilį.';$('filterRole').value=data?.role==='provider'?'recipient':'provider';await refresh();}
async function refresh(){const {data,error}=await db.from('tilto_profiliai').select('*').eq('visible',true).eq('approved',true).neq('id',user.id).limit(500);if(error)throw error;rows=data;render();}
async function session(s){user=s?.user??null;show('auth',!user&&!recovery);show('member',!!user&&!recovery);show('recovery',recovery);if(!user){rows=[];$('profile').reset();$('results').replaceChildren();msg('Prisijunkite arba sukurkite paskyrą.');}else if(!recovery){msg('Prisijungta.');await load();}}
db.auth.onAuthStateChange((event,s)=>{if(event==='PASSWORD_RECOVERY')recovery=true;setTimeout(()=>run(()=>session(s)),0)});
$('login').onsubmit=e=>{e.preventDefault();run(async()=>{const {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});if(error)throw error;})};
$('signup').onclick=()=>run(async()=>{if(!$('login').reportValidity())return;const {error}=await db.auth.signUp({email:$('email').value,password:$('password').value,options:{emailRedirectTo:redirect}});if(error)throw error;msg('Patikrinkite el. paštą ir patvirtinkite paskyrą.');});
$('reset').onclick=()=>run(async()=>{if(!$('email').reportValidity())return;const {error}=await db.auth.resetPasswordForEmail($('email').value,{redirectTo:redirect});if(error)throw error;msg('Jei paskyra egzistuoja, gausite slaptažodžio atkūrimo laišką.');});
$('change').onsubmit=e=>{e.preventDefault();run(async()=>{const {error}=await db.auth.updateUser({password:$('newpass').value});if(error)throw error;recovery=false;await db.auth.signOut();msg('Slaptažodis pakeistas. Prisijunkite iš naujo.');})};
$('logout').onclick=()=>run(async()=>{const {error}=await db.auth.signOut();if(error)throw error;});
$('profile').onsubmit=e=>{e.preventDefault();run(async()=>{if(!user)return;const data={id:user.id};for(const k of ['role','name','city','category','description','contact'])data[k]=$(k).value.trim();for(const k of ['car','visible'])data[k]=$(k).checked;const {error}=await db.from('tilto_profiliai').upsert(data,{onConflict:'id'});if(error)throw error;await load();msg('Profilis išsaugotas.');});};
$('delete').onclick=()=>run(async()=>{if(!user||!confirm('Pašalinti profilį? Paskyra liks.'))return;const {error}=await db.from('tilto_profiliai').delete().eq('id',user.id);if(error)throw error;await load();msg('Profilis pašalintas.');});
for(const id of ['query','filterRole','filterCategory'])$(id).addEventListener('input',render);
})();
