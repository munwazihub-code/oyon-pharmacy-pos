import React,{useEffect,useMemo,useState} from 'react';
import {supabase,configured} from './supabase';
import {Activity,Boxes,ClipboardList,LogOut,Plus,Search,ShoppingCart,Users,Pill,Trash2,RefreshCw,Menu,X} from 'lucide-react';
const money=n=>'৳'+Number(n||0).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2});
export default function App(){
 const [session,setSession]=useState(null),[profile,setProfile]=useState(null),[tab,setTab]=useState('dashboard'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[mobile,setMobile]=useState(false);
 const [medicines,setMedicines]=useState([]),[sales,setSales]=useState([]),[staff,setStaff]=useState([]),[search,setSearch]=useState(''),[cart,setCart]=useState([]),[busy,setBusy]=useState(false);
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const [medicineForm,setMedicineForm]=useState({name:'',generic_name:'',category:'',batch_no:'',expiry_date:'',purchase_price:'',sale_price:'',stock:''});
 const [staffForm,setStaffForm]=useState({email:'',password:'',full_name:'',role:'staff'});
 const isOwner=profile?.role==='owner';
 async function load(){
  if(!supabase||!session)return;
  setLoading(true);setError('');
  const [p,m,s,u]=await Promise.all([
   supabase.from('profiles').select('*').eq('id',session.user.id).maybeSingle(),
   supabase.from('medicines').select('*').order('name'),
   supabase.from('sales').select('*,sale_items(*)').order('created_at',{ascending:false}).limit(100),
   supabase.from('profiles').select('id,full_name,email,role,created_at').order('created_at')
  ]);
  if(p.error)setError(p.error.message); else setProfile(p.data);
  if(m.error)setError(m.error.message);else setMedicines(m.data||[]);
  if(s.error)setError(s.error.message);else setSales(s.data||[]);
  if(!u.error)setStaff(u.data||[]);
  setLoading(false);
 }
 useEffect(()=>{if(!configured){setLoading(false);return;}supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)});const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>subscription.unsubscribe()},[]);
 useEffect(()=>{if(session)load();else{setProfile(null);setMedicines([]);setSales([]);setStaff([])}},[session]);
 async function login(e){e.preventDefault();setBusy(true);setError('');const {error}=await supabase.auth.signInWithPassword({email,password});if(error)setError(error.message);setBusy(false)}
 async function logout(){await supabase.auth.signOut();setCart([])}
 async function addMedicine(e){e.preventDefault();setBusy(true);const row={...medicineForm,purchase_price:Number(medicineForm.purchase_price),sale_price:Number(medicineForm.sale_price),stock:Number(medicineForm.stock)};const {error}=await supabase.from('medicines').insert(row);if(error)setError(error.message);else{setNotice('ওষুধ যোগ হয়েছে');setMedicineForm({name:'',generic_name:'',category:'',batch_no:'',expiry_date:'',purchase_price:'',sale_price:'',stock:''});await load()}setBusy(false)}
 async function updateStock(id,delta){const m=medicines.find(x=>x.id===id);if(!m)return;const {error}=await supabase.from('medicines').update({stock:Math.max(0,m.stock+delta)}).eq('id',id);if(error)setError(error.message);else load()}
 function addCart(m){setCart(old=>{const found=old.find(x=>x.id===m.id);return found?old.map(x=>x.id===m.id?{...x,qty:Math.min(x.qty+1,m.stock)}:x):[...old,{...m,qty:1}]})}
 async function checkout(){if(!cart.length)return;setBusy(true);setError('');const total=cart.reduce((a,x)=>a+x.sale_price*x.qty,0);
  const {data: sale,error:saleError}=await supabase.from('sales').insert({total_amount:total,created_by:session.user.id}).select().single();
  if(saleError){setError(saleError.message);setBusy(false);return}
  const items=cart.map(x=>({sale_id:sale.id,medicine_id:x.id,medicine_name:x.name,quantity:x.qty,unit_price:x.sale_price,line_total:x.sale_price*x.qty}));
  const {error:itemError}=await supabase.from('sale_items').insert(items);
  if(itemError){setError('বিক্রির আইটেম সংরক্ষণ হয়নি: '+itemError.message+'। মালিককে Supabase-এ স্টক/বিক্রির ট্রানজ্যাকশন যাচাই করতে হবে।');setBusy(false);return}
  for(const x of cart){const {error:e}=await supabase.from('medicines').update({stock:Math.max(0,x.stock-x.qty)}).eq('id',x.id);if(e)setError(e.message)}
  setCart([]);setNotice('বিক্রি সম্পন্ন হয়েছে');await load();setBusy(false)
 }
 async function createStaff(e){e.preventDefault();setError('নিরাপত্তার কারণে ব্রাউজার থেকে অন্য ব্যবহারকারীর পাসওয়ার্ড দিয়ে Auth account তৈরি করা হয় না। Supabase Dashboard → Authentication → Users থেকে user তৈরি করে, তারপর profiles-এ role দিন।');}
 const filtered=medicines.filter(m=>(m.name+' '+(m.generic_name||'')+' '+(m.category||'')+' '+(m.batch_no||'')).toLowerCase().includes(search.toLowerCase()));
 const todaySales=sales.filter(s=>new Date(s.created_at).toDateString()===new Date().toDateString()).reduce((a,s)=>a+Number(s.total_amount),0);
 const low=medicines.filter(m=>m.stock<=10);
 if(!configured)return <main className="setup"><div className="setup-card"><div className="brand-icon"><Pill/></div><h1>Oyon Pharmacy</h1><p>Supabase সংযোগ এখনো সেট করা হয়নি।</p><ol><li>Supabase project তৈরি করুন।</li><li>Project Settings → API থেকে Project URL ও anon/publishable key নিন।</li><li>Netlify → Site configuration → Environment variables-এ <code>VITE_SUPABASE_URL</code> ও <code>VITE_SUPABASE_ANON_KEY</code> যোগ করুন।</li><li>নিচের <code>supabase/schema.sql</code> ফাইলটি SQL Editor-এ চালিয়ে redeploy করুন।</li></ol><p className="muted">কোনো Secret/service_role key এখানে দেবেন না।</p></div></main>;
 if(loading)return <div className="center">লোড হচ্ছে…</div>;
 if(!session)return <main className="login-wrap"><form className="login-card" onSubmit={login}><div className="brand-icon"><Pill/></div><h1>Oyon Pharmacy</h1><p>অনলাইন ফার্মেসি ব্যবস্থাপনা</p>{error&&<div className="alert">{error}</div>}<label>ইমেইল<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>পাসওয়ার্ড<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary wide" disabled={busy}>{busy?'অপেক্ষা করুন…':'লগইন'}</button><small>প্রথম Owner account Supabase Authentication থেকে তৈরি করতে হবে।</small></form></main>;
 return <div className="app"><aside className={mobile?'sidebar open':'sidebar'}><div className="brand"><span className="brand-icon small"><Pill/></span><b>Oyon Pharmacy</b><button className="mobile-close" onClick={()=>setMobile(false)}><X/></button></div><nav>{[['dashboard','ড্যাশবোর্ড',Activity],['medicines','ওষুধের তালিকা',Boxes],['sales','বিক্রয়',ShoppingCart],['history','বিক্রির ইতিহাস',ClipboardList],...(isOwner?[['staff','স্টাফ ব্যবস্থাপনা',Users]]:[])].map(([id,label,Icon])=><button key={id} className={tab===id?'nav active':'nav'} onClick={()=>{setTab(id);setMobile(false)}}><Icon size={18}/>{label}</button>)}</nav><div className="userbox"><b>{profile?.full_name||session.user.email}</b><small>{isOwner?'Owner':'Staff'}</small><button className="nav" onClick={logout}><LogOut size={17}/> লগআউট</button></div></aside>
 <main className="content"><header><button className="menu" onClick={()=>setMobile(!mobile)}><Menu/></button><div><h2>{({dashboard:'ড্যাশবোর্ড',medicines:'ওষুধের তালিকা',sales:'নতুন বিক্রয়',history:'বিক্রির ইতিহাস',staff:'স্টাফ ব্যবস্থাপনা'})[tab]}</h2><p>Oyon Pharmacy Management</p></div><button className="icon-btn" onClick={load}><RefreshCw size={18}/></button></header>
 {error&&<div className="alert">{error}<button onClick={()=>setError('')}>×</button></div>}{notice&&<div className="success">{notice}<button onClick={()=>setNotice('')}>×</button></div>}
 {tab==='dashboard'&&<><section className="stats"><Stat label="মোট ওষুধ" value={medicines.length}/><Stat label="আজকের বিক্রি" value={money(todaySales)}/><Stat label="কম স্টক" value={low.length}/><Stat label="মোট বিক্রি" value={sales.length}/></section><section className="panel"><h3>কম স্টকে থাকা ওষুধ</h3><MedicineTable items={low} onAdd={addCart} showStock={false}/></section></>}
 {tab==='medicines'&&<><section className="panel"><div className="panel-head"><h3>ওষুধের তালিকা ({medicines.length})</h3><div className="search"><Search size={17}/><input placeholder="নাম / জেনেরিক / ব্যাচ খুঁজুন" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><MedicineTable items={filtered} onAdd={addCart} showStock/></section>{isOwner&&<section className="panel"><h3>নতুন ওষুধ যোগ করুন</h3><form className="form-grid" onSubmit={addMedicine}>{[['name','ওষুধের নাম',true],['generic_name','জেনেরিক নাম'],['category','ক্যাটাগরি'],['batch_no','ব্যাচ নম্বর'],['expiry_date','মেয়াদ শেষ',false,'date'],['purchase_price','ক্রয়মূল্য',true,'number'],['sale_price','বিক্রয়মূল্য',true,'number'],['stock','স্টক',true,'number']].map(([k,l,req,type])=><label key={k}>{l}<input type={type||'text'} value={medicineForm[k]} required={!!req} onChange={e=>setMedicineForm({...medicineForm,[k]:e.target.value})}/></label>)}<button className="primary" disabled={busy}><Plus size={17}/> সংরক্ষণ</button></form></section>}</>}
 {tab==='sales'&&<div className="sales-layout"><section className="panel"><div className="panel-head"><h3>ওষুধ নির্বাচন</h3><div className="search"><Search size={17}/><input placeholder="ওষুধ খুঁজুন" value={search} onChange={e=>setSearch(e.target.value)}/></div></div><MedicineTable items={filtered} onAdd={addCart} showStock/></section><section className="panel cart"><h3>কার্ট ({cart.length})</h3>{cart.map(x=><div className="cart-row" key={x.id}><div><b>{x.name}</b><small>{money(x.sale_price)} × {x.qty}</small></div><button onClick={()=>setCart(cart.filter(y=>y.id!==x.id))}><Trash2 size={16}/></button></div>)}<div className="total">মোট: {money(cart.reduce((a,x)=>a+x.sale_price*x.qty,0))}</div><button className="primary wide" disabled={!cart.length||busy} onClick={checkout}>বিক্রি সম্পন্ন করুন</button></section></div>}
 {tab==='history'&&<section className="panel"><h3>সাম্প্রতিক বিক্রি</h3><div className="table-wrap"><table><thead><tr><th>তারিখ</th><th>রসিদ</th><th>মোট</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td>{new Date(s.created_at).toLocaleString('bn-BD')}</td><td>{String(s.id).slice(0,8)}</td><td>{money(s.total_amount)}</td></tr>)}</tbody></table></div></section>}
 {tab==='staff'&&isOwner&&<section className="panel"><h3>স্টাফ অ্যাকাউন্ট</h3><p className="muted">Owner এবং Staff অ্যাকাউন্ট নিরাপদে Supabase Dashboard থেকে তৈরি করুন।</p><div className="table-wrap"><table><thead><tr><th>নাম</th><th>ইমেইল</th><th>Role</th></tr></thead><tbody>{staff.map(u=><tr key={u.id}><td>{u.full_name||'—'}</td><td>{u.email||'—'}</td><td>{u.role}</td></tr>)}</tbody></table></div><form className="form-grid" onSubmit={createStaff}><label>ইমেইল<input value={staffForm.email} onChange={e=>setStaffForm({...staffForm,email:e.target.value})}/></label><label>নাম<input value={staffForm.full_name} onChange={e=>setStaffForm({...staffForm,full_name:e.target.value})}/></label><button className="primary">অ্যাকাউন্ট তৈরির নির্দেশনা</button></form></section>}
 </main></div>
}
function Stat({label,value}){return <div className="stat"><span>{label}</span><strong>{value}</strong></div>}
function MedicineTable({items,onAdd,showStock}){return <div className="table-wrap"><table><thead><tr><th>ওষুধ</th><th>ব্যাচ</th><th>মেয়াদ</th><th>দাম</th>{showStock&&<th>স্টক</th>}<th></th></tr></thead><tbody>{items.map(m=><tr key={m.id}><td><b>{m.name}</b><small>{m.generic_name||m.category||''}</small></td><td>{m.batch_no||'—'}</td><td>{m.expiry_date||'—'}</td><td>{money(m.sale_price)}</td>{showStock&&<td><span className={m.stock<=10?'low':'stock'}>{m.stock}</span></td>}<td><button className="add-btn" disabled={!m.stock} onClick={()=>onAdd(m)}><Plus size={16}/></button></td></tr>)}</tbody></table>{!items.length&&<p className="empty">কোনো তথ্য পাওয়া যায়নি</p>}</div>}
