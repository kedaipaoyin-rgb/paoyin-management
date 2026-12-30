const KEY='paoyin_operational_v2', $=s=>document.querySelector(s), id=()=> 'PYN-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,6), today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}), money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(+n||0), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const empty=()=>({announcements:[],products:[],ingredients:[],recipes:[],ledger:[],people:[{id:'owner',name:'Pemilik',role:'Owner'}],accounts:[{id:'cash',name:'Kas Kedai',type:'Kas',opening:0},{id:'bank',name:'Rekening/QRIS Kedai',type:'Bank',opening:0}],purchases:[],movements:[],expenses:[],expenseDues:[],orders:[],sales:[],funding:[],payables:[],settlements:[],cashClosings:[],baristaClosings:[],baristaWageAdjustments:{},baristaManualEntries:[],baristaManualDeletedIds:[],refunds:[],shifts:[],monthlyReports:[],audit:[],settings:{apiUrl:'',apiKey:''},payment:{bankName:'',accountName:'',accountNumber:'',whatsapp:'',instructions:'Transfer sesuai total pesanan, lalu konfirmasi ke WhatsApp PAOYIN.'}});
let savedDbRaw=null;try{savedDbRaw=localStorage.getItem(KEY)}catch(storageReadError){console.error('Gagal membaca penyimpanan lokal PAOYIN:',storageReadError)}let db;try{db=JSON.parse(savedDbRaw)||empty()}catch(parseError){db=empty();if(savedDbRaw){try{localStorage.setItem(KEY+'_corrupt_backup',savedDbRaw)}catch(backupError){console.error('Cadangan data lokal gagal dibuat:',backupError)}}}const defaultDb=empty();const invalidCollections=Object.keys(defaultDb).filter(k=>Array.isArray(defaultDb[k])&&!Array.isArray(db[k]));if(invalidCollections.length){try{localStorage.setItem(KEY+'_before_repair',JSON.stringify({savedAt:new Date().toISOString(),invalidCollections,data:db}))}catch{}}for(const k in defaultDb){if(db[k]===undefined||(Array.isArray(defaultDb[k])&&!Array.isArray(db[k])))db[k]=defaultDb[k]}if(!db.settings||typeof db.settings!=='object'||Array.isArray(db.settings))db.settings=defaultDb.settings;if(!db.settings.apiUrl)db.settings.apiUrl='https://script.google.com/macros/s/AKfycbzML4iToey83IthdzmF63tBnm_Y51jntYU79WK0h3dqtKHaXyKuEX4lqC6hjkHG9yotuw/exec';let cart=[],current='dashboard',editingUnpaidOrderId=null,posProductCategory='Semua';const hppMap=new Map();
let appReady=false,syncTimer=null,cloudBusy=false,syncAgain=false,syncStatus='Belum tersinkron';
const CLOUD_URL='https://kamosaplgisyujtjqmgy.supabase.co',CLOUD_KEY='sb_publishable_F-mXIQ8emuKBL_-1zl7QtA__l7kh5yv';
let cloud=null,cloudUser=null,cloudMember=null,cloudVersion=0,cloudReady=false,cloudDirty=false,cloudChannel=null,cloudPoll=null,cloudChangeSeq=0;

const save=()=>{let storageError=null;try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){storageError=e;console.error('Gagal menyimpan data lokal PAOYIN:',e)}if(appReady){cloudDirty=true;cloudChangeSeq++;scheduleAutoSync()}if(storageError)setSyncStatus('Penyimpanan perangkat gagal: '+(storageError.message||'ruang penyimpanan penuh')+' · mencoba sinkron ke cloud');return !storageError}, app=$('#app');
const labels={pengaturanhpp:'Pengaturan HPP',barista:'Antrean Barista',upahbarista:'Rekap Upah Barista',dashboard:'Dashboard',kasir:'Kasir',produk:'Produk & Menu',bahan:'Bahan Baku',pembelian:'Stok Masuk / Pembelian',stokkeluar:'Stok Keluar',pengeluaran:'Pengeluaran Uang',dana:'Utang & Sumber Dana',pihak:'Orang & Supplier',akun:'Kas & Rekening',resep:'Resep & Pemakaian Bahan',laporan:'Laporan',riwayat:'Riwayat Penjualan',sKedaipname:'Stok Opname',tutupkasir:'Tutup Kasir',rekonsiliasi:'Rekonsiliasi Keuangan',retur:'Retur / Refund',shift:'Shift Karyawan',pesanan:'Pesanan Online',kontenwebsite:'Konten Website',ulasan:'Ulasan Paople',studiokonten:'Studio Konten',promo:'Promo',poin:'PAOYIN Poin',loyalitas:'Loyalitas Pelanggan',pengumuman:'Pengumuman',pengaturan:'Pengaturan & Sinkronisasi',audit:'Riwayat Aktivitas'};
const homeGroups={
 sales:{title:'Penjualan',icon:'<path d="M4 7h16M6 3h12l2 4H4l2-4zM5 7v13h14V7M9 11h6"/>',items:[['kasir','Kasir','<path d="M3 6h18v13H3zM3 9h18M7 15h4"/>'],['barista','Antrean Barista','<path d="M5 8h12v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8zM17 10h2a2 2 0 0 1 0 4h-2M8 3v2m4-2v2"/>'],['pesanan','Pesanan Online','<path d="M5 4h14v17H5zM8 8h8M8 12h8"/>'],['riwayat','Riwayat Penjualan','<path d="M3 12a9 9 0 1 0 3-6M3 3v5h5M12 7v5l3 2"/>'],['retur','Retur / Refund','<path d="M4 7V3m0 0h4M4 3l4 4M5 12a8 8 0 1 0 2-5"/>']]},
 finance:{title:'Keuangan',icon:'<path d="M3 6h18v12H3zM7 12h.01M17 12h.01M10 9h4v6h-4z"/>',items:[['upahbarista','Rekap Upah Barista','<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6"/>'],['pengaturanhpp','Pengaturan HPP','<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>'],['pengeluaran','Pengeluaran Uang','<path d="M3 6h18v12H3zM7 12h.01M17 12h.01"/>'],['dana','Utang & Sumber Dana','<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>'],['akun','Kas & Rekening','<path d="M3 6h18v12H3zM3 10h18"/>'],['tutupkasir','Tutup Kasir','<path d="M3 6h18v13H3zM3 9h18"/>'],['rekonsiliasi','Rekonsiliasi','<path d="m5 12 4 4L19 6"/>'],['laporan','Laporan','<path d="M4 20V4M4 20h17M8 16v-5m5 5V7m5 9v-8"/>']]},
 team:{title:'Tim',icon:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 8v6m3-3h-6"/>',items:[['pihak','Orang & Supplier','<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"/>'],['shift','Shift Karyawan','<path d="M3 12a9 9 0 1 0 3-6M3 3v5h5"/>']]},
 website:{title:'Website',icon:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',items:[['kontenwebsite','Konten Website','<path d="M4 5h16v14H4zM8 9h8M8 13h6"/>'],['studiokonten','Studio Konten','<path d="M4 4h16v16H4zM8 8h8M8 12h5"/>'],['ulasan','Ulasan Paople','<path d="m12 3 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>']]},
 loyalty:{title:'Promo & Loyalitas',icon:'<path d="M3 10v4h3l10 5V5L6 10H3zM19 9a4 4 0 0 1 0 6"/>',items:[['promo','Promo','<path d="M3 10v4h3l10 5V5L6 10H3zm3 4 2 6h3l-2-5M19 9a4 4 0 0 1 0 6"/>'],['poin','PAOYIN Poin','<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7H14a3.5 3.5 0 0 1 0 7H6"/>'],['loyalitas','Loyalitas Pelanggan','<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>']]},
 settings:{title:'Pengaturan',icon:'<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.2-1.6l1.3-1-1.8-3.1-1.6.6a7 7 0 0 0-2.8-1.6L13.6 3h-3.2l-.3 2.3a7 7 0 0 0-2.8 1.6l-1.6-.6-1.8 3.1 1.3 1a7 7 0 0 0 0 3.2l-1.3 1 1.8 3.1 1.6-.6a7 7 0 0 0 2.8 1.6l.3 2.3h3.2l.3-2.3a7 7 0 0 0 2.8-1.6l1.6.6 1.8-3.1-1.3-1A7 7 0 0 0 19 12z"/>',items:[['pengaturan','Pengaturan & Sinkronisasi','<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM19 12a7 7 0 0 0-.2-1.6l1.3-1-1.8-3.1-1.6.6a7 7 0 0 0-2.8-1.6L13.6 3h-3.2l-.3 2.3a7 7 0 0 0-2.8 1.6l-1.6-.6-1.8 3.1 1.3 1a7 7 0 0 0 0 3.2l-1.3 1 1.8 3.1 1.6-.6a7 7 0 0 0 2.8 1.6l.3 2.3h3.2l.3-2.3a7 7 0 0 0 2.8-1.6l1.6.6 1.8-3.1-1.3-1A7 7 0 0 0 19 12z"/>'],['pengumuman','Pengumuman','<path d="M4 5h16v14H4zM8 9h8M8 13h6"/>'],['audit','Riwayat Aktivitas','<path d="M4 5h16v14H4zM8 9h8M8 13h5"/>']]},
};
function featureTile(key,title,path){return '<button type="button" class="home-feature-tile" onclick="'+((key==='dashboard'||key==='produk')?"page('"+key+"')":"openFeatureGroup('"+key+"')")+'"><span class="home-feature-icon"><svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg></span><strong>'+title+'</strong><span class="home-feature-chevron" aria-hidden="true">›</span></button>'}
function isCountableSale(sale){return !!sale&&!sale.refunded&&!sale.cancelled}
function currentCashBalance(){return db.ledger.reduce((sum,t)=>sum+(t.direction==='in'?(+t.amount||0):-(+t.amount||0)),0)}
function home(){document.querySelectorAll('body > .home-floating-summary').forEach(el=>el.remove());current='home';$('#page-title').textContent='Halaman Utama';const balance=currentCashBalance(),income=db.ledger.filter(t=>t.direction==='in').reduce((sum,t)=>sum+(+t.amount||0),0)-db.ledger.filter(t=>t.direction==='out'&&String(t.source||'').toLowerCase().includes('refund')).reduce((sum,t)=>sum+(+t.amount||0),0),outcome=db.expenses.reduce((sum,x)=>sum+(+x.amount||0),0);app.innerHTML='<section class="home-feature-grid">'+featureTile('dashboard','Dashboard','<path d="M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z"/>')+featureTile('produk','Produk & Menu','<path d="M4 7l8-4 8 4-8 4-8-4zM4 7v10l8 4 8-4V7"/>')+featureTile('sales','Penjualan',homeGroups.sales.icon)+featureTile('finance','Keuangan',homeGroups.finance.icon)+featureTile('team','Tim',homeGroups.team.icon)+featureTile('website','Website',homeGroups.website.icon)+featureTile('loyalty','Promo & Loyalitas',homeGroups.loyalty.icon)+featureTile('settings','Pengaturan',homeGroups.settings.icon)+'</section><section class="home-floating-summary"><div class="home-floating-item"><span class="home-floating-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 10h18M7 14h.01"/></svg></span><span class="home-floating-label">Saldo</span><strong>'+money(balance)+'</strong></div><div class="home-floating-item"><span class="home-floating-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></span><span class="home-floating-label">Pemasukan</span><strong>'+money(income)+'</strong></div><div class="home-floating-item"><span class="home-floating-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg></span><span class="home-floating-label">Pengeluaran</span><strong>'+money(outcome)+'</strong></div></section>';const financeDock=app.querySelector('.home-floating-summary');if(financeDock)document.body.appendChild(financeDock)}
function openFeatureGroup(key){document.querySelectorAll('body > .home-floating-summary').forEach(el=>el.remove());const g=homeGroups[key];if(!g)return home();const allowed=g.items.filter(x=>canOpenPage(x[0]));current='home';$('#page-title').textContent=g.title;app.innerHTML='<div class="home-group-head"><button class="home-back" type="button" onclick="home()">← Beranda</button><p>Pilih bagian '+g.title.toLowerCase()+' yang ingin dibuka.</p></div><section class="home-feature-grid home-subfeature-grid">'+allowed.map(x=>featureTile(x[0],x[1],x[2]).replace("openFeatureGroup('"+x[0]+"')","page('"+x[0]+"')")).join('')+'</section>'}
function page(p){if(p!=='home')document.querySelectorAll('body > .home-floating-summary').forEach(el=>el.remove());if(p==='home'){closeMobileNav();document.querySelectorAll('.nav').forEach(b=>b.classList.remove('active'));home();return}closeMobileNav();current=p;document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===p));$('#page-title').textContent=labels[p]||'Dashboard';if(!canOpenPage(p)){alert('Akun ini tidak memiliki akses ke menu tersebut.');return}({barista,upahbarista, dashboard,rekonsiliasi,kasir,produk,bahan,pembelian,stokkeluar,pengeluaran,dana,pihak,akun,resep,laporan,riwayat,sKedaipname,tutupkasir,retur,shift,pesanan,kontenwebsite,ulasan,studiokonten,promo,poin,loyalitas,pengumuman,pengaturan,pengaturanhpp,audit:auditPage}[p]||dashboard)()}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>page(b.dataset.page));const mobileToggle=document.querySelector('#mobile-menu-toggle'),mobileBackdrop=document.querySelector('#mobile-nav-backdrop');function closeMobileNav(){document.body.classList.remove('mobile-nav-open');mobileToggle?.setAttribute('aria-expanded','false')}mobileToggle?.addEventListener('click',()=>{if(window.matchMedia('(min-width: 701px)').matches){const open=!document.body.classList.contains('desktop-nav-open');document.body.classList.toggle('desktop-nav-open',open);mobileToggle.setAttribute('aria-expanded',String(open));mobileToggle.setAttribute('aria-label',open?'Tutup sidebar':'Buka sidebar');mobileToggle.setAttribute('title',open?'Tutup sidebar':'Buka sidebar');return}const open=!document.body.classList.contains('mobile-nav-open');document.body.classList.toggle('mobile-nav-open',open);mobileToggle.setAttribute('aria-expanded',String(open))});mobileBackdrop?.addEventListener('click',closeMobileNav);$('#today').textContent=new Date().toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',weekday:'long',day:'numeric',month:'long',year:'numeric'});
function note(s){return '<div class="notice">'+s+'</div>'}function opts(a){return a.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')}
function field(l,n,t='text',extra=''){return '<div class="form-field"><label>'+l+'</label><input class="field" name="'+n+'" type="'+t+'" '+extra+'></div>'}
function sel(l,n,options){return '<div class="form-field"><label>'+l+'</label><select class="field" name="'+n+'">'+options+'</select></div>'}
function activeShiftIdForAccount(accountId){const shift=db.shifts.find(x=>x.status==='Berjalan'&&x.accountId===accountId);return shift?.id||null}
function shiftOutflowTotal(shift){return db.ledger.filter(x=>x.shiftId===shift.id&&x.accountId===shift.accountId&&x.direction==='out').reduce((sum,x)=>sum+(+x.amount||0),0)}
let activeFormHandler=null;app.addEventListener('submit',async e=>{if(e.target.id!=='entry')return;e.preventDefault();if(typeof activeFormHandler!=='function'){alert('Form belum siap. Muat ulang halaman lalu coba lagi.');return}const submit=e.target.querySelector('button[type="submit"],button:not([type])');if(submit){submit.disabled=true;submit.textContent='Menyimpan...'}try{await activeFormHandler(new FormData(e.target));db.audit=db.audit||[];db.audit.push({time:new Date().toLocaleString('id-ID'),page:current,action:'Menyimpan formulir'});save();page(current);alert('Data berhasil disimpan.')}catch(err){if(submit){submit.disabled=false;submit.textContent='Simpan'}console.error('Gagal menyimpan formulir:',err);alert('Data gagal disimpan: '+(err?.message||'Kesalahan tidak diketahui')+'. Data belum dianggap tersimpan.')}});function form(title,fields,fn){activeFormHandler=fn;app.innerHTML+='<section class="panel"><h2>'+title+'</h2><form id="entry" class="entry-form">'+fields.join('')+'<button class="btn dark entry-submit" type="submit">Simpan</button></form></section>';}
function tbl(head,rows){return '<div class="table-wrap"><table class="table"><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+(rows.join('')||'<tr><td class="empty" colspan="'+head.length+'">Belum ada data.</td></tr>')+'</tbody></table></div>'}
async function editMaster(type,oid){
 const collections={produk:'products',bahan:'ingredients',pihak:'people',akun:'accounts',resep:'recipes'};
 const item=db[collections[type]]?.find(x=>x.id===oid);if(!item)return alert('Data tidak ditemukan.');
 const ask=(label,value)=>{const v=prompt(label,value??'');return v===null?null:v.trim()};
 if(type==='produk'){
  const name=ask('Nama menu',item.name);if(name===null)return;
  const category=ask('Kategori',item.category);if(category===null)return;
  const price=ask('Harga jual (Rp)',item.price);if(price===null)return;
  const description=ask('Deskripsi singkat',item.description||'');if(description===null)return;
  const variationText=ask('Variasi (satu grup per baris: Ukuran: Regular=0, Large=5000)',menuVariationsText(item.variations));if(variationText===null)return;
  const active=ask('Status: Aktif atau Nonaktif',item.active);if(active===null)return;
  let variations;try{variations=parseMenuVariations(variationText)}catch(e){return alert(e.message)}
  if(!name||!Number.isFinite(+price)||+price<0||!['Aktif','Nonaktif'].includes(active))return alert('Nama, harga, atau status tidak valid.');
  if(db.products.some(x=>x.id!==oid&&x.name.toLowerCase()===name.toLowerCase()))return alert('Nama menu sudah dipakai.');
  item.name=name;item.category=category;item.description=description;item.price=+price;delete item.hpp;item.variations=variations;item.active=active;
  db.recipes.filter(x=>x.productId===oid).forEach(x=>x.productName=name);
 }else if(type==='bahan'){
  const name=ask('Nama bahan baku',item.name);if(name===null)return;
  const unit=ask('Satuan (kg, gram, liter, ml, pcs, pack, botol, sachet, lembar, dus)',item.unit);if(unit===null)return;
  const min=ask('Batas stok minimum',item.min);if(min===null)return;
  if(!name||!unit||!Number.isFinite(+min)||+min<0)return alert('Data bahan tidak valid.');
  if(db.ingredients.some(x=>x.id!==oid&&x.name.toLowerCase()===name.toLowerCase()))return alert('Nama bahan sudah dipakai.');
  if(unit!==item.unit&&(db.recipes.some(x=>x.ingredientId===oid)||db.purchases.some(x=>x.ingredientId===oid)||db.movements.some(x=>x.ingredientId===oid)))return alert('Satuan tidak bisa diubah karena bahan sudah memiliki riwayat resep atau pergerakan stok. Ubah seluruh riwayat terlebih dahulu agar satuan tidak tercampur.');
  item.name=name;item.unit=unit;item.min=+min;
  db.recipes.filter(x=>x.ingredientId===oid).forEach(x=>{x.ingredientName=name;x.unit=unit});
 }else if(type==='pihak'){
  const name=ask('Nama orang/supplier',item.name);if(name===null)return;
  const role=ask('Jenis (Owner, Manager, Kasir, Barista, Supplier, Lainnya)',item.role);if(role===null)return;
  const contact=ask('Kontak',item.contact||'');if(contact===null)return;
  if(!name||db.people.some(x=>x.id!==oid&&x.name.toLowerCase()===name.toLowerCase()))return alert('Nama kosong atau sudah dipakai.');
  item.name=name;item.role=role;item.contact=contact;
 }else if(type==='akun'){
  const name=ask('Nama akun',item.name);if(name===null)return;
  const typeName=ask('Jenis akun (Kas, Bank, QRIS, E-wallet, Lainnya)',item.type);if(typeName===null)return;
  if(!name||db.accounts.some(x=>x.id!==oid&&x.name.toLowerCase()===name.toLowerCase())||!['Kas','Bank','QRIS','E-wallet','Lainnya'].includes(typeName))return alert('Nama atau jenis akun tidak valid.');
  item.name=name;item.type=typeName;
 }else if(type==='resep'){
  const qty=ask('Jumlah bahan per porsi ('+item.unit+')',item.qty);if(qty===null)return;
  if(!Number.isFinite(+qty)||+qty<=0)return alert('Jumlah harus lebih dari nol.');
  item.qty=+qty;
 }
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:current,action:'Mengubah data '+type});
 if(!save())return alert('Perubahan belum tersimpan di perangkat. Periksa ruang penyimpanan browser.');
 page(current);
 if(type==='produk'){
  if(!cloudReady||!cloud)return alert('Perubahan tersimpan sementara di perangkat, tetapi belum dapat diverifikasi di cloud. Jangan muat ulang dulu; periksa koneksi akun PAOYIN.');
  try{
   await syncCloudNow();
   const row=await fetchCloudRow();
   const savedProduct=(row?.payload?.products||[]).find(x=>x.id===oid);
   if(!savedProduct||savedProduct.active!==item.active)throw Error('Status produk di cloud belum sama dengan perubahan ini.');
   cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;
   setSyncStatus('Status menu tersimpan dan terverifikasi di cloud.');
   alert('Perubahan produk berhasil disimpan dan diverifikasi.');
  }catch(error){
   cloudDirty=true;setSyncStatus('Status menu belum terverifikasi di cloud. Data lokal tetap dipertahankan.');
   alert('Perubahan belum berhasil diverifikasi di cloud: '+(error?.message||error)+'. Data lokal tetap ada; jangan muat ulang sebelum sinkronisasi berhasil.');
  }
  return;
 }
 alert('Perubahan berhasil disimpan di perangkat.');
}
function deleteMaster(type,oid){
 const config={produk:['products','menu'],bahan:['ingredients','bahan baku'],pihak:['people','orang/supplier'],akun:['accounts','akun'],resep:['recipes','komposisi resep']};
 const [collection,label]=config[type]||[];const item=db[collection]?.find(x=>x.id===oid);if(!item)return alert('Data tidak ditemukan.');
 let used=false;
 if(type==='produk')used=db.sales.some(s=>(s.items||[]).some(i=>i.id===oid||i.productId===oid))||db.recipes.some(x=>x.productId===oid);
 if(type==='bahan')used=db.recipes.some(x=>x.ingredientId===oid)||db.purchases.some(x=>x.ingredientId===oid)||db.expenses.some(x=>x.ingredientId===oid)||db.movements.some(x=>x.ingredientId===oid);
 if(type==='pihak')used=db.purchases.some(x=>x.payerName===item.name)||db.funding.some(x=>x.personName===item.name)||db.expenses.some(x=>x.payerName===item.name)||db.shifts.some(x=>x.employeeId===oid);
 if(type==='akun')used=db.ledger.some(x=>x.accountId===oid)||db.purchases.some(x=>x.accountId===oid)||db.sales.some(x=>x.accountId===oid)||db.expenses.some(x=>x.accountId===oid)||db.cashClosings.some(x=>x.accountId===oid)||db.settlements.some(x=>x.accountId===oid)||db.shifts.some(x=>x.accountId===oid);
 if(used)return alert('Data tidak bisa dihapus karena sudah dipakai dalam transaksi atau catatan lain. Nonaktifkan atau ubah datanya saja.');
 if(!confirm('Hapus '+label+' "'+(item.name||item.productName||'')+'"? Tindakan ini tidak bisa dibatalkan.'))return;
 db[collection]=db[collection].filter(x=>x.id!==oid);
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:current,action:'Menghapus '+label});
 save();page(current);alert('Data berhasil dihapus.');
}
function rowActions(type,oid){return '<td class="actions"><button class="btn" type="button" onclick="editMaster(\''+type+'\',\''+oid+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" type="button" onclick="deleteMaster(\''+type+'\',\''+oid+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td>'}
async function loadDashboardOperationalSettings(){
 const host=document.querySelector('#dashboard-operational-controls, #operational-settings-controls');if(!host)return;
 host.innerHTML='<p class="muted">Memuat status operasional…</p>';
 try{
  const {data,error}=await cloud.from('paoyin_site_content').select('content,updated_at').eq('id','main').maybeSingle();if(error)throw error;
  const c=data?.content||{},mode=c.operatingMode==='manual'?'manual':'auto',status=c.operatingStatus==='open'?'open':'closed';
  const reason=String(c.operatingReason||''),nextOpen=String(c.operatingNextOpen||''),manualOpenTime=String(c.operatingManualOpenTime||'09:00'),manualCloseTime=String(c.operatingManualCloseTime||'16:00'),closureStart=String(c.operatingClosureStart||''),closureEnd=String(c.operatingClosureEnd||''),closureReason=String(c.operatingClosureReason||''),sundayClosed=c.operatingSundayClosed!==false;
  const dateParts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),v=Object.fromEntries(dateParts.map(x=>[x.type,x.value])),today=v.year+'-'+v.month+'-'+v.day;
  const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jakarta',weekday:'short'}).format(new Date());
  const t=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),tv=Object.fromEntries(t.map(x=>[x.type,x.value])),mins=Number(tv.hour)*60+Number(tv.minute);
  const holiday=!!(closureStart&&closureEnd&&today>=closureStart&&today<=closureEnd),autoCloseMinutes=weekday==='Sat'?780:960,isOpen=mode==='manual'?status==='open':!(sundayClosed&&weekday==='Sun')&&!holiday&&mins>=540&&mins<autoCloseMinutes;
  const canManage=['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase());
  const statusHtml='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;border:1px solid #e9e9e9;border-radius:14px;background:#fafafa;margin-bottom:16px"><div><div style="font-size:11px;letter-spacing:.08em;color:#777;font-weight:700">STATUS SAAT INI</div><strong style="display:block;font-size:20px;margin-top:3px">'+(isOpen?'KEDAI BUKA':'KEDAI TUTUP')+'</strong></div><span style="font-size:12px;font-weight:700;padding:6px 10px;border-radius:20px;background:'+(mode==='manual'?'#fff0b3':'#eee')+'">'+(mode==='manual'?'MODE MANUAL':'MODE OTOMATIS')+'</span></div>';
  if(host.id==='dashboard-operational-controls'){host.innerHTML=statusHtml;return}
  const card='padding:16px;border:1px solid #e8e8e8;border-radius:14px;margin:0 0 14px;background:#fff',grid='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px';
  const input=(label,name,value,type='text',placeholder='')=>'<div><label style="display:block;font-size:13px;font-weight:600;margin-bottom:6px">'+label+'</label><input class="field" style="width:100%;box-sizing:border-box" type="'+type+'" name="'+name+'" value="'+esc(value)+'" '+(placeholder?'placeholder="'+placeholder+'"':'')+'></div>';
  const manual=mode==='manual'?'<section style="'+card+'"><strong>Jam operasional manual</strong><p class="muted" style="margin:4px 0 12px">Atur jam khusus ketika mode manual aktif.</p><div style="'+grid+'">'+input('Jam buka manual','manualOpenTime',manualOpenTime,'time')+input('Jam tutup manual','manualCloseTime',manualCloseTime,'time')+'</div></section>':'';
  host.innerHTML=statusHtml+(canManage?'<form id="operational-settings-form">'+manual+
   '<section style="'+card+'"><strong>Kontrol status kedai</strong><p class="muted" style="margin:4px 0 12px">Pilih status manual atau kembali ke jadwal otomatis.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" onclick="setDashboardOperationalStatus(\'open\')">Buka Kedai Manual</button><button class="btn" type="button" onclick="setDashboardOperationalStatus(\'closed\')">Tutup Kedai Manual</button><button class="btn dark" type="button" onclick="setDashboardOperationalStatus(\'auto\')">Mode Otomatis</button></div></section>'+
   '<section style="'+card+'"><strong>Informasi untuk pelanggan</strong><p class="muted" style="margin:4px 0 12px">Alasan tutup dan perkiraan waktu buka kembali ditampilkan di website.</p><div style="'+grid+'">'+input('Alasan kedai tutup','reason',reason,'text','Contoh: Ada keperluan keluarga')+input('Informasi buka kembali','nextOpen',nextOpen,'text','Contoh: Senin pukul 09.00 WIB')+'</div></section>'+
   '<details class="operational-advanced" style="'+card+'"><summary><strong>Jadwal libur &amp; Minggu</strong><span>Atur jika ada perubahan</span></summary><div class="operational-advanced-body"><p class="muted" style="margin:8px 0 10px">Mode otomatis: Senin–Jumat 09.00–16.00 WIB, Sabtu 09.00–13.00 WIB, dan Minggu tutup.</p><div style="'+grid+'">'+input('Mulai tanggal','closureStart',closureStart,'date')+input('Tanggal terakhir','closureEnd',closureEnd,'date')+input('Alasan libur khusus','closureReason',closureReason,'text','Contoh: Libur hari raya')+'</div><label style="display:flex;align-items:center;gap:9px;margin-top:10px;font-size:12px"><input type="checkbox" name="sundayClosed" '+(sundayClosed?'checked':'')+'> Tutup rutin setiap hari Minggu</label><button class="btn dark" type="button" style="margin-top:12px" onclick="saveOperationalSchedule()">Simpan Jadwal</button></div></details>'+
   '<p class="muted" style="margin:0 0 8px">Pelanggan tetap dapat memesan saat kedai tutup. Pesanan diproses setelah kedai buka kembali.</p></form>':'<p class="muted">Pengaturan status hanya dapat diubah Owner atau Manager.</p>');
 }catch(e){host.innerHTML='<p class="muted">Status operasional belum dapat dimuat: '+esc(e.message)+'</p>'}
}
async function saveOperationalSchedule(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Hanya Owner dan Manager yang dapat mengubah jadwal kedai.');
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap.');
 const f=document.querySelector('#operational-settings-form');if(!f)return;
 const closureStart=String(f.elements.closureStart?.value||'').trim(),closureEnd=String(f.elements.closureEnd?.value||'').trim(),closureReason=String(f.elements.closureReason?.value||'').trim(),sundayClosed=!!f.elements.sundayClosed?.checked;
 const reason=String(f.elements.reason?.value||'').trim(),nextOpen=String(f.elements.nextOpen?.value||'').trim();
 if((closureStart&&!closureEnd)||(!closureStart&&closureEnd)||(closureStart&&closureEnd&&closureEnd<closureStart))return alert('Tanggal mulai dan tanggal terakhir libur harus diisi dengan benar.');
 try{
  const {data,error:readError}=await cloud.from('paoyin_site_content').select('content').eq('id','main').maybeSingle();if(readError)throw readError;
  const content={...(data?.content||{})};
  Object.assign(content,{operatingClosureStart:closureStart,operatingClosureEnd:closureEnd,operatingClosureReason:closureReason,operatingSundayClosed:sundayClosed,operatingReason:reason,operatingNextOpen:nextOpen});
  const {error}=await cloud.from('paoyin_site_content').upsert({id:'main',content,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
  const {data:verify,error:verifyError}=await cloud.from('paoyin_site_content').select('content').eq('id','main').maybeSingle();if(verifyError)throw verifyError;
  const saved=verify?.content||{};
  if(String(saved.operatingClosureStart||'')!==closureStart||String(saved.operatingClosureEnd||'')!==closureEnd||String(saved.operatingClosureReason||'')!==closureReason||(saved.operatingSundayClosed!==false)!==sundayClosed)throw new Error('Data jadwal belum terkonfirmasi tersimpan di database.');
  await loadDashboardOperationalSettings();
  alert('Jadwal buka/tutup kedai berhasil disimpan.');
 }catch(e){alert('Gagal menyimpan jadwal kedai: '+e.message)}
}
async function setDashboardOperationalStatus(nextStatus){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Hanya Owner dan Manager yang dapat mengubah status kedai.');
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap.');
 const f=document.querySelector('#operational-settings-form'),reason=String(f?.elements.reason?.value||'').trim(),nextOpen=String(f?.elements.nextOpen?.value||'').trim(),manualOpenTime=String(f?.elements.manualOpenTime?.value||'09:00'),manualCloseTime=String(f?.elements.manualCloseTime?.value||'16:00'),closureStart=String(f?.elements.closureStart?.value||'').trim(),closureEnd=String(f?.elements.closureEnd?.value||'').trim(),closureReason=String(f?.elements.closureReason?.value||'').trim(),sundayClosed=!!f?.elements.sundayClosed?.checked;
 if(nextStatus!=='auto'&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(manualOpenTime)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(manualCloseTime)||manualCloseTime<=manualOpenTime))return alert('Jam buka dan tutup manual harus valid. Jam tutup harus setelah jam buka.');
 if((closureStart&&!closureEnd)||(!closureStart&&closureEnd)||(closureStart&&closureEnd&&closureEnd<closureStart))return alert('Tanggal mulai dan tanggal terakhir libur harus diisi dengan benar.');
 try{
  const {data,error:readError}=await cloud.from('paoyin_site_content').select('content').eq('id','main').maybeSingle();if(readError)throw readError;
  const content={...(data?.content||{})};
  if(nextStatus==='auto'){content.operatingMode='auto';delete content.operatingStatus;content.operatingOpenTime='09:00';content.operatingCloseTime='16:00'}
  else{content.operatingMode='manual';content.operatingStatus=nextStatus;content.operatingManualOpenTime=manualOpenTime;content.operatingManualCloseTime=manualCloseTime;content.operatingOpenTime=manualOpenTime;content.operatingCloseTime=manualCloseTime}
  Object.assign(content,{operatingReason:reason,operatingNextOpen:nextOpen,operatingClosureStart:closureStart,operatingClosureEnd:closureEnd,operatingClosureReason:closureReason,operatingSundayClosed:sundayClosed});
  const {error}=await cloud.from('paoyin_site_content').upsert({id:'main',content,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
  await loadDashboardOperationalSettings();
  alert(nextStatus==='auto'?'Mode otomatis aktif: 09.00–16.00 WIB.':nextStatus==='open'?'Status kedai diubah menjadi BUKA manual.':'Status kedai diubah menjadi TUTUP manual.');
 }catch(e){alert('Gagal menyimpan status kedai: '+e.message)}
}

function dashboard(){const paidSales=db.sales.filter(isCountableSale),cupsSold=paidSales.reduce((sum,sale)=>sum+(sale.items||[]).reduce((n,item)=>n+Math.max(0,Number(item.qty)||0),0),0),s=paidSales.reduce((a,x)=>a+x.total,0),e=db.expenses.reduce((a,x)=>a+x.amount,0),supplierDue=db.payables.reduce((a,x)=>a+(+x.remaining||0),0),personalDue=db.funding.filter(x=>x.type==='Utang penggantian').reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);app.innerHTML=note('<b>Data usaha dimulai dari kosong.</b> Tidak ada angka atau transaksi contoh. Data tersimpan di perangkat ini dan disinkronkan otomatis ke database PAOYIN saat akun aktif.')+'<section class="panel"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0 0 6px">Status Kedai</h2><div id="dashboard-operational-controls"><p class="muted">Memuat status kedai…</p></div></div><button class="btn" type="button" onclick="page(\'pengaturan\')">Atur Operasional</button></div></section><div class="grid">'+[['Penjualan',money(s)],['Cup terjual',cupsSold.toLocaleString('id-ID')+' cup'],['Pengeluaran',money(e)],['Utang supplier',money(supplierDue)],['Penggantian uang pribadi',money(personalDue)],['Transaksi',paidSales.length]].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div><div class="section-head"><h2>Persiapan awal</h2></div><div class="grid">'+[['Bahan baku','bahan'],['Stok masuk','pembelian'],['Produk & menu','produk'],['Orang & supplier','pihak']].map(x=>'<div class="card"><b>'+x[0]+'</b><p><button class="btn" onclick="page(\''+x[1]+'\')">Buka</button></p></div>').join('')+'</div>';app.innerHTML+='<h2>Peringatan stok minimum</h2>'+tbl(['Bahan','Stok saat ini','Batas minimum','Status'],db.ingredients.filter(it=>it.qty<=it.min).map(it=>'<tr><td>'+esc(it.name)+'</td><td>'+it.qty+' '+esc(it.unit)+'</td><td>'+it.min+' '+esc(it.unit)+'</td><td>'+(it.qty<=0?'Habis':'Menipis')+'</td></tr>'));loadDashboardOperationalSettings()}
function parseMenuVariations(raw){
 const lines=String(raw||'').split(/\r?\n|\\(?=[^:\r\n]+:)/).map(x=>x.trim()).filter(Boolean);
 return lines.map(line=>{
  const pos=line.indexOf(':');if(pos<1)throw Error('Format variasi harus: Nama grup: Pilihan=harga, Pilihan=harga');
  const name=line.slice(0,pos).trim();
  const options=line.slice(pos+1).split(',').map(part=>{
   const bits=part.trim().split('=');
   if(bits.length<2)throw Error('Setiap pilihan harus memiliki harga, contoh: Large=5000');
   const optionName=bits.slice(0,-1).join('=').trim(),price=Number(bits[bits.length-1].trim());
   if(!optionName||!Number.isSafeInteger(price)||price<0)throw Error('Nama pilihan atau harga variasi tidak valid.');
   return {name:optionName,price};
  });
  if(!name||!options.length)throw Error('Nama grup dan minimal satu pilihan wajib diisi.');
  return {name,required:true,options};
 });
}
function menuVariationsText(groups){
 return (groups||[]).map(g=>g.name+': '+(g.options||[]).map(o=>o.name+'='+(Number(o.price)||0)).join(', ')).join('\n');
}
function produk(){app.innerHTML='';form('Tambah produk',[field('Nama menu','name','text','required'),field('Kategori','category'),field('Deskripsi singkat','description'),field('Harga jual (Rp)','price','number','min="0" required'),'<div class="form-field form-field-wide"><label>Variasi & harga tambahan</label><textarea class="field" name="variations" rows="3" placeholder="Ukuran: Regular=0, Large=5000\\nGula: Normal=0, Extra Sugar=2000\\nEs: Normal=0, Less Ice=0, No Ice=0"></textarea><small class="muted">Satu grup per baris. Format: Nama grup: Pilihan=harga, Pilihan=harga. Harga adalah tambahan dari harga dasar. Gula dan es menjadi variasi. Menu Hot dibuat sebagai produk terpisah dengan nama dan harga sendiri, bukan pilihan suhu.</small></div>',sel('Status','active','<option>Aktif</option><option>Nonaktif</option>'),'<label>Foto menu (JPG/PNG/WebP, maks. 5 MB)</label><input class="field" type="file" name="photo" accept="image/jpeg,image/png,image/webp">'],async d=>{const name=d.get('name').trim();if(db.products.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Nama menu sudah terdaftar. Gunakan nama lain.');if(+d.get('price')<0)throw Error('Harga tidak boleh negatif.');const product={id:id(),name,category:d.get('category').trim(),description:d.get('description').trim(),price:+d.get('price'),variations:parseMenuVariations(d.get('variations')),active:d.get('active'),imageUrl:''};const photo=d.get('photo');if(photo?.size){if(photo.size>5*1024*1024)throw Error('Ukuran foto maksimal 5 MB.');const cropped=await cropMenuImage(photo);if(cropped)product.imageUrl=await uploadMenuPhoto(product.id,cropped)}db.products.push(product)});app.innerHTML+='<h2>Daftar menu</h2>'+tbl(['Foto','Menu','Kategori','Harga jual','Variasi','Status','Aksi'],db.products.map(x=>'<tr><td>'+(x.imageUrl?'<img src="'+esc(x.imageUrl)+'" alt="" style="width:54px;height:54px;object-fit:cover;border-radius:12px">':'—')+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.category)+'</td><td>'+money(x.price)+'</td><td>'+((x.variations||[]).length)+' grup</td><td>'+x.active+'</td><td><button class="btn" onclick="uploadProductImage(this.dataset.id)" data-id="'+esc(x.id)+'">'+(x.imageUrl?'Ganti foto':'Upload foto')+'</button> '+rowActions('produk',x.id)+'</td></tr>'))}
async function uploadMenuPhoto(productId,file){
 if(!cloudReady||!cloud)throw Error('Koneksi akun PAOYIN belum siap. Tunggu status akun PAOYIN tersinkron lalu coba lagi.');
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>5*1024*1024)throw Error('Pilih JPG, PNG, atau WebP maksimal 5 MB.');
 const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
 // Gunakan nama unik dan upload baru (bukan upsert) agar penggantian foto tidak bergantung pada izin UPDATE Storage.
 const safeId=String(productId).replace(/[^a-zA-Z0-9_-]/g,'');
 const path=safeId+'/'+Date.now()+'-'+Math.random().toString(36).slice(2,9)+'.'+ext;
 const {data,error}=await cloud.storage.from('paoyin-menu').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'3600'});
 if(error)throw error;
 if(!data?.path)throw Error('Storage belum mengembalikan lokasi file setelah upload.');
 const publicUrl=cloud.storage.from('paoyin-menu').getPublicUrl(data.path).data.publicUrl;
 if(!publicUrl)throw Error('Foto berhasil diunggah, tetapi alamat foto tidak berhasil dibuat.');
 return publicUrl;
}
function cropMenuImage(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{
   const size=320,canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
   const ctx=canvas.getContext('2d');
   let zoom=1,panX=0,panY=0;
   const base=Math.max(size/img.naturalWidth,size/img.naturalHeight);
   const draw=()=>{
    const scale=base*zoom,w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    const x=(size-w)/2+panX*(w-size)/2;
    const y=(size-h)/2+panY*(h-size)/2;
    ctx.clearRect(0,0,size,size);ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.drawImage(img,x,y,w,h);
   };
   const overlay=document.createElement('div');
   overlay.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
   overlay.innerHTML='<section style="background:#fff;color:#191916;border-radius:18px;padding:18px;width:min(100%,430px);max-height:95dvh;overflow:auto;box-shadow:0 20px 60px #0006"><h2 style="margin:0 0 6px;font-size:20px">Sesuaikan foto menu</h2><p style="margin:0 0 14px;color:#666;font-size:13px">Geser posisi dan atur zoom agar foto pas di bingkai persegi.</p><div style="display:flex;justify-content:center"><canvas width="320" height="320" style="width:min(100%,320px);aspect-ratio:1;object-fit:contain;border-radius:12px;background:#eee"></canvas></div><label style="display:block;margin-top:14px;font-size:13px;font-weight:600">Perbesar / perkecil</label><input data-crop="zoom" type="range" min="1" max="3" step=".01" value="1" style="width:100%"><label style="display:block;margin-top:8px;font-size:13px;font-weight:600">Geser kiri / kanan</label><input data-crop="x" type="range" min="-1" max="1" step=".01" value="0" style="width:100%"><label style="display:block;margin-top:8px;font-size:13px;font-weight:600">Geser atas / bawah</label><input data-crop="y" type="range" min="-1" max="1" step=".01" value="0" style="width:100%"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap"><button type="button" data-crop="cancel" class="btn">Batal</button><button type="button" data-crop="reset" class="btn">Atur ulang</button><button type="button" data-crop="apply" class="btn primary">Gunakan foto</button></div></section>';
   document.body.appendChild(overlay);
   const cv=overlay.querySelector('canvas');
   const render=()=>{draw();const c=cv.getContext('2d');c.clearRect(0,0,size,size);c.drawImage(canvas,0,0)};
   const z=overlay.querySelector('[data-crop="zoom"]'),x=overlay.querySelector('[data-crop="x"]'),y=overlay.querySelector('[data-crop="y"]');
   z.oninput=()=>{zoom=+z.value;render()};x.oninput=()=>{panX=+x.value;render()};y.oninput=()=>{panY=+y.value;render()};
   overlay.querySelector('[data-crop="reset"]').onclick=()=>{zoom=1;panX=panY=0;z.value=1;x.value=y.value=0;render()};
   const close=()=>{overlay.remove();URL.revokeObjectURL(url)};
   overlay.querySelector('[data-crop="cancel"]').onclick=()=>{close();resolve(null)};
   overlay.querySelector('[data-crop="apply"]').onclick=()=>{
    const out=document.createElement('canvas');out.width=900;out.height=900;
    const c=out.getContext('2d'),scale=Math.max(900/img.naturalWidth,900/img.naturalHeight)*zoom;
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    c.drawImage(img,(900-w)/2+panX*(w-900)/2,(900-h)/2+panY*(h-900)/2,w,h);
    out.toBlob(blob=>{close();if(blob)resolve(new File([blob],'paoyin-menu.jpg',{type:'image/jpeg',lastModified:Date.now()}));else reject(Error('Gagal memproses hasil crop foto.'))},'image/jpeg',.9);
   };
   render();
  };
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Foto tidak dapat dibuka.'))};
  img.src=url;
 });
}
async function uploadProductImage(productId){
 const p=db.products.find(x=>x.id===productId);if(!p)return alert('Produk tidak ditemukan.');
 const picker=document.createElement('input');
 picker.type='file';picker.accept='image/jpeg,image/png,image/webp';picker.setAttribute('aria-label','Pilih foto produk PAOYIN');
 picker.style.cssText='position:fixed;left:-10000px;top:0;width:1px;height:1px;opacity:0';
 document.body.appendChild(picker);
 let cleaned=false;
 const cleanup=()=>{if(cleaned)return;cleaned=true;picker.remove();window.removeEventListener('focus',onFocus)};
 const onFocus=()=>setTimeout(cleanup,800);
 picker.addEventListener('change',async()=>{
  const file=picker.files?.[0];cleanup();if(!file)return;
  const button=[...document.querySelectorAll('button[data-id]')].find(b=>b.dataset.id===productId&&/foto/i.test(b.textContent));
  if(button){button.disabled=true;button.textContent='Menyiapkan crop…'}
  try{
   if(file.size>5*1024*1024)throw Error('Ukuran foto maksimal 5 MB.');
   const cropped=await cropMenuImage(file);if(!cropped){if(button){button.disabled=false;button.textContent=p.imageUrl?'Ganti foto':'Upload foto'}return}
   if(button)button.textContent='Mengunggah…';
   const nextUrl=await uploadMenuPhoto(productId,cropped);
   const previousUrl=p.imageUrl;p.imageUrl=nextUrl;
   if(!save()){p.imageUrl=previousUrl;throw Error('Penyimpanan perangkat gagal. Foto belum diterapkan ke data produk.')}
   page('produk');setSyncStatus('Foto produk tersimpan · menyinkronkan ke cloud…');
   alert('Foto menu berhasil diperbarui.');
  }catch(e){
   if(button){button.disabled=false;button.textContent=p.imageUrl?'Ganti foto':'Upload foto'}
   console.error('Gagal mengganti foto produk PAOYIN:',e);
   alert('Foto belum berhasil diperbarui: '+(e?.message||'Kesalahan tidak diketahui'));
  }
 });
 window.addEventListener('focus',onFocus,{once:true});picker.click();
}
function bahan(){app.innerHTML='';form('Tambah bahan baku',[field('Nama bahan','name','text','required'),sel('Satuan','unit',['kg','gram','liter','ml','pcs','pack','botol','sachet','lembar','dus'].map(x=>'<option value="'+x+'">'+x+'</option>').join('')),field('Batas stok minimum','min','number','min="0" value="0"')],d=>{const name=d.get('name').trim();if(db.ingredients.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Bahan baku sudah terdaftar.');db.ingredients.push({id:id(),name,unit:d.get('unit').trim(),min:+d.get('min'),qty:0})});app.innerHTML+='<h2>Saldo persediaan</h2>'+tbl(['Bahan','Stok','Satuan','Min.','Aksi'],db.ingredients.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+x.qty+'</td><td>'+esc(x.unit)+'</td><td>'+x.min+rowActions('bahan',x.id)+'</tr>'))}
function pihak(){app.innerHTML='';form('Tambah orang / supplier',[field('Nama','name','text','required'),sel('Jenis','role',['Owner','Manager','Kasir','Barista','Supplier','Lainnya'].map(x=>'<option>'+x+'</option>').join('')),field('Kontak','contact')],d=>{const name=d.get('name').trim();if(db.people.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Nama orang atau supplier sudah terdaftar.');db.people.push({id:id(),name,role:d.get('role'),contact:d.get('contact').trim()})});app.innerHTML+='<h2>Daftar pihak</h2>'+tbl(['Nama','Jenis','Kontak','Aksi'],db.people.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.role)+'</td><td>'+esc(x.contact||'-')+rowActions('pihak',x.id)+'</tr>'))}

function askEdit(label,value){const v=prompt(label,value??'');return v===null?null:v.trim()}
function editPurchase(rid){
 const x=db.purchases.find(z=>z.id===rid);if(!x)return alert('Data pembelian tidak ditemukan.');
 if(x.expenseId)return alert('Pembelian ini berasal dari menu Pengeluaran. Edit melalui menu Pengeluaran agar stok dan keuangan tetap sinkron.');
 const debt=db.payables.find(z=>z.purchaseId===rid);
 if(debt&&((+debt.paidAmount||0)>0||db.settlements.some(z=>z.obligationId===debt.id)))return alert('Tidak bisa edit: utang pembelian sudah memiliki pembayaran.');
 let funding=db.funding.filter(z=>z.purchaseId===rid);
 if(!funding.length)funding=db.funding.filter(z=>!z.expenseId&&z.date===x.date&&z.amount===x.total&&z.memo==='Pembelian stok '+x.itemName&&z.personName===x.payerName);
 if(funding.length>1)return alert('Catatan sumber dana pembelian tidak unik. Data tidak diubah.');
 if(funding.some(z=>(+z.paidAmount||0)>0||db.settlements.some(q=>q.obligationId===z.id)))return alert('Pembelian ini sudah memiliki pembayaran penggantian. Selesaikan pembayaran sebelum mengubahnya.');
 const ledger=db.ledger.filter(z=>z.reference===rid&&z.source==='Pembelian stok');
 if(ledger.length>1)return alert('Catatan kas pembelian tidak unik. Data tidak diubah.');
 const date=askEdit('Tanggal (YYYY-MM-DD)',x.date);if(date===null)return;
 const ingredientName=askEdit('Nama bahan baku',x.itemName);if(ingredientName===null)return;
 const it=db.ingredients.find(z=>z.name.toLowerCase()===ingredientName.toLowerCase());if(!it)return alert('Bahan baku tidak ditemukan.');
 const qty=Number(askEdit('Jumlah masuk ('+it.unit+')',x.qty));if(!Number.isFinite(qty)||qty<=0)return alert('Jumlah tidak valid.');
 const total=Number(askEdit('Total harga (Rp)',x.total));if(!Number.isFinite(total)||total<0)return alert('Total tidak valid.');
 const supplier=askEdit('Nama supplier',x.supplier||'');if(supplier===null)return;
 const payerName=askEdit('Dibayar oleh',x.payerName||'');if(payerName===null)return;
 const fundType=askEdit('Sumber dana: business / personal_due / capital / loan',x.fundType||'business');if(fundType===null)return;
 if(!['business','personal_due','capital','loan'].includes(fundType))return alert('Sumber dana tidak valid.');
 const accountName=askEdit('Nama akun kas/rekening',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
 const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');
 const method=askEdit('Metode: Tunai / Transfer / QRIS / Belum dibayar / Utang',x.method||'Tunai');if(method===null)return;
 const memo=askEdit('Catatan',x.memo||'');if(memo===null)return;
 const unpaid=method==='Belum dibayar / Utang';
 const oldIt=db.ingredients.find(z=>z.id===x.ingredientId);if(!oldIt)return alert('Bahan baku lama tidak ditemukan.');
 oldIt.qty=+(oldIt.qty-(+x.qty||0)).toFixed(3);it.qty=+(it.qty+qty).toFixed(3);
 Object.assign(x,{date,itemName:it.name,ingredientId:it.id,qty,unit:it.unit,total,payerName,supplier,fundType,accountId:account.id,method,memo});
 let movement=db.movements.find(z=>z.purchaseId===rid);
 if(!movement){movement={id:id(),purchaseId:rid};db.movements.push(movement)}
 Object.assign(movement,{date,itemName:it.name,ingredientId:it.id,qty,unit:it.unit,type:'Masuk',memo:'Pembelian'});
 if(unpaid){
  if(!debt)db.payables.push({id:id(),purchaseId:rid,paidAmount:0});
  const p=db.payables.find(z=>z.purchaseId===rid);
  Object.assign(p,{date,supplier:supplier||'Supplier belum diisi',itemName:it.name,qty,unit:it.unit,total,paidAmount:0,remaining:total,status:'Belum dibayar',memo});
 }else if(debt){db.payables=db.payables.filter(z=>z!==debt)}
 if(!unpaid&&fundType==='business'){
  if(ledger[0])Object.assign(ledger[0],{date,accountId:account.id,direction:'out',amount:total,source:'Pembelian stok',reference:rid});
  else db.ledger.push({id:id(),date,accountId:account.id,direction:'out',amount:total,source:'Pembelian stok',reference:rid,...(activeShiftIdForAccount(account.id)?{shiftId:activeShiftIdForAccount(account.id)}:{})});
 }else if(ledger.length)db.ledger=db.ledger.filter(z=>z!==ledger[0]);
 if(!unpaid&&fundType!=='business'){
  const type=fundType==='personal_due'?'Utang penggantian':fundType==='capital'?'Modal':'Pinjaman';
  if(funding[0])Object.assign(funding[0],{date,type,personName:payerName,amount:total,paidAmount:0,status:fundType==='personal_due'?'Belum dibayar':'Tercatat',memo:'Pembelian stok '+it.name,purchaseId:rid});
  else db.funding.push({id:id(),date,type,personName:payerName,amount:total,paidAmount:0,status:fundType==='personal_due'?'Belum dibayar':'Tercatat',memo:'Pembelian stok '+it.name,purchaseId:rid});
 }else if(funding.length)db.funding=db.funding.filter(z=>z!==funding[0]);
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:'pembelian',action:'Mengubah pembelian stok '+rid});
 save();page('pembelian');alert('Pembelian, stok, utang, dan kas/rekening berhasil diperbarui.');
}
function deletePurchase(rid){
 const x=db.purchases.find(z=>z.id===rid);if(!x)return;
 if(x.expenseId)return alert('Pembelian ini berasal dari menu Pengeluaran. Hapus melalui menu Pengeluaran agar stok dan keuangan tetap sinkron.');
 const debt=db.payables.find(z=>z.purchaseId===rid);
 if(debt&&((+debt.paidAmount||0)>0||db.settlements.some(z=>z.obligationId===debt.id)))return alert('Tidak bisa hapus: utang pembelian sudah memiliki pembayaran.');
 let funding=db.funding.filter(z=>z.purchaseId===rid);
 if(!funding.length)funding=db.funding.filter(z=>!z.expenseId&&z.date===x.date&&z.amount===x.total&&z.memo==='Pembelian stok '+x.itemName&&z.personName===x.payerName);
 if(funding.length>1)return alert('Catatan sumber dana pembelian tidak unik. Data tidak dihapus agar saldo tidak keliru.');
 if(funding.some(z=>(+z.paidAmount||0)>0||db.settlements.some(q=>q.obligationId===z.id)))return alert('Pembelian ini sudah memiliki pembayaran penggantian. Hapus pembayaran terkait terlebih dahulu.');
 if(!confirm('Hapus pembelian ini? Stok, utang, sumber dana, dan catatan kas terkait juga akan dibalik.'))return;
 const it=db.ingredients.find(z=>z.id===x.ingredientId);if(it)it.qty=+(it.qty-(+x.qty||0)).toFixed(3);
 db.purchases=db.purchases.filter(z=>z.id!==rid);db.payables=db.payables.filter(z=>z.purchaseId!==rid);
 db.ledger=db.ledger.filter(z=>!(z.reference===rid&&z.source==='Pembelian stok'));
 db.funding=db.funding.filter(z=>!funding.includes(z));
 db.movements=db.movements.filter(z=>z.purchaseId!==rid);
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:'pembelian',action:'Menghapus pembelian stok '+rid});
 save();page('pembelian');alert('Pembelian dan seluruh catatan terkait berhasil dihapus.');
}
function editStockOut(rid){const x=db.movements.find(z=>z.id===rid&&z.type==='Keluar');if(!x)return alert('Catatan tidak ditemukan.');const it=db.ingredients.find(z=>z.id===x.ingredientId);if(!it)return alert('Bahan tidak ditemukan.');const date=askEdit('Tanggal',x.date);if(date===null)return;const qty=Number(askEdit('Jumlah keluar',x.qty));if(!Number.isFinite(qty)||qty<=0||qty>(+it.qty||0)+(+x.qty||0))return alert('Jumlah tidak valid atau stok tidak cukup.');const reason=askEdit('Jenis',x.reason);if(reason===null)return;const memo=askEdit('Catatan',x.memo);if(memo===null)return;it.qty=+(it.qty+x.qty-qty).toFixed(3);x.date=date;x.qty=qty;x.reason=reason;x.memo=memo;save();page('stokkeluar')}
function deleteStockOut(rid){const x=db.movements.find(z=>z.id===rid&&z.type==='Keluar');if(!x)return;if(!confirm('Hapus catatan ini dan kembalikan jumlahnya ke stok?'))return;const it=db.ingredients.find(z=>z.id===x.ingredientId);if(it)it.qty=+(it.qty+x.qty).toFixed(3);db.movements=db.movements.filter(z=>z.id!==rid);save();page('stokkeluar')}
function editSale(rid){
 const x=db.sales.find(z=>z.id===rid);if(!x||x.refunded||db.refunds.some(z=>z.saleId===rid))return alert('Transaksi tidak tersedia untuk diedit.');
 const oldLedger=db.ledger.filter(z=>z.reference===rid&&z.direction==='in'&&String(z.source||'').startsWith('Penjualan'));
 if(oldLedger.length>1)return alert('Catatan kas penjualan tidak unik. Data tidak diubah.');
 const ask=(label,value)=>askEdit(label,value);
 const date=ask('Tanggal (YYYY-MM-DD)',x.date);if(date===null)return;
 const customerName=ask('Atas nama customer',x.customerName||'');if(customerName===null)return;
 const items=[];
 for(const old of (x.items||[])){
  const p=db.products.find(z=>z.id===old.id);if(!p)return alert('Menu '+old.name+' sudah tidak tersedia. Periksa daftar produk.');
  const qty=Number(ask('Jumlah '+p.name+' (isi 0 untuk menghapus)',old.qty));if(!Number.isFinite(qty)||qty<0)return alert('Jumlah menu tidak valid.');
  if(qty>0)items.push({...old,id:p.id,name:p.name,price:Number(old.price)||Number(p.price),basePrice:Number(old.basePrice??p.price)||Number(p.price),options:{...(old.options||{})},variantLabel:old.variantLabel||Object.entries(old.options||{}).map(([k,v])=>k+': '+v).join(', '),qty});
 }
 while(true){
  const name=ask('Tambahkan menu lain? Ketik nama menu persis, atau kosong untuk selesai','');if(name===null)return;if(!name)break;
  const p=db.products.find(z=>z.name.toLowerCase()===name.toLowerCase());if(!p)return alert('Menu tidak ditemukan. Gunakan nama yang terdaftar di Produk & Menu.');
  if(items.some(z=>z.id===p.id))return alert('Menu tersebut sudah ada dalam daftar pesanan.');
  const qty=Number(ask('Jumlah '+p.name,'1'));if(!Number.isFinite(qty)||qty<=0)return alert('Jumlah menu harus lebih dari nol.');
  items.push({id:p.id,name:p.name,price:+p.price,qty});
 }
 if(!items.length)return alert('Transaksi harus memiliki minimal satu menu.');
 const method=ask('Metode pembayaran',x.method);if(method===null)return;
 const accountName=ask('Nama akun penerimaan',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
 const account=db.accounts.find(z=>z.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');
 if(x.shiftId){
  const linkedShift=db.shifts.find(z=>z.id===x.shiftId);
  if(!linkedShift)return alert('Shift asal penjualan tidak ditemukan. Edit dibatalkan agar rekonsiliasi kas tetap aman.');
  const shiftDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(linkedShift.openedAt));
  const saleDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(date+'T12:00:00+07:00'));
  if(saleDay!==shiftDay)return alert('Tanggal penjualan yang terhubung shift harus tetap pada tanggal shift ('+shiftDay+').');
 }
 const computed=items.reduce((sum,z)=>sum+z.price*z.qty,0);
 const total=Number(ask('Total akhir transaksi (Rp)',computed));if(!Number.isFinite(total)||total<0)return alert('Nominal tidak valid.');
 const cogs=Number(x.cogs)||0;
Object.assign(x,{date,customerName,items,total,method,accountId:account.id,cogs});
 if(oldLedger.length){oldLedger.forEach((entry,index)=>{if(index===0)Object.assign(entry,{date,amount:total,accountId:account.id,direction:'in'});else db.ledger=db.ledger.filter(z=>z!==entry)});}
 else db.ledger.push({id:id(),date,accountId:account.id,direction:'in',amount:total,source:'Penjualan '+(x.source||'Kasir'),reference:rid});
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:'riwayat',action:'Mengubah detail penjualan '+rid});
 save();page('riwayat');alert('Detail menu, jumlah, total, dan kas/rekening berhasil diperbarui. Stok tidak diubah.');
}
function deleteSale(rid){const x=db.sales.find(z=>z.id===rid);if(!x)return;if(x.refunded||db.refunds.some(z=>z.saleId===rid))return alert('Transaksi yang sudah direfund tidak bisa dihapus.');if(x.customerEmail)return alert('Penjualan yang terkait akun customer tidak bisa dihapus langsung agar riwayat poin tetap akurat. Gunakan proses refund.');if(!confirm('Hapus penjualan ini dan kembalikan stok bahan sesuai catatan pemakaian?'))return;const moves=db.movements.filter(m=>m.type==='Keluar'&&m.reason==='Pemakaian produksi dari penjualan'&&m.memo==='Penjualan '+rid);moves.forEach(m=>{const it=db.ingredients.find(z=>z.id===m.ingredientId);if(it)it.qty=+(it.qty+(+m.qty||0)).toFixed(3)});db.movements=db.movements.filter(m=>!moves.includes(m));db.ledger=db.ledger.filter(z=>!(z.reference===rid&&z.direction==='in'&&String(z.source||'').startsWith('Penjualan')));db.sales=db.sales.filter(z=>z.id!==rid);save();page('riwayat')}

function pembelian(){app.innerHTML=note('Stok masuk menambah persediaan. Pilih pembayar dan sumber uang. Uang pribadi akan dicatat sebagai utang penggantian; setoran modal dan pinjaman dipisahkan.') ;form('Catat stok masuk',[field('Tanggal','date','date','value="'+today()+'" required'),sel('Bahan','ingredientId',opts(db.ingredients)),field('Jumlah masuk','qty','number','min="0.001" step="0.001" required'),field('Total harga (Rp)','total','number','min="0" required'),field('Supplier','supplier'),sel('Dibayar oleh','payerId',opts(db.people)),sel('Sumber dana','fundType','<option value="business">Uang usaha</option><option value="personal_due">Uang pribadi — perlu diganti</option><option value="capital">Setoran modal</option><option value="loan">Pinjaman</option>'),sel('Akun kas/rekening','accountId',opts(db.accounts)),sel('Metode','method',['Tunai','Transfer','QRIS','Belum dibayar / Utang'].map(x=>'<option>'+x+'</option>').join('')),field('Catatan','memo')],d=>{const it=db.ingredients.find(x=>x.id===d.get('ingredientId'));if(!it)throw Error('Buat bahan baku dahulu.');const p=db.people.find(x=>x.id===d.get('payerId')),ft=d.get('fundType'),amt=+d.get('total'),date=d.get('date'),qty=+d.get('qty');if(!(qty>0)||!(amt>=0))throw Error('Jumlah stok harus lebih dari nol dan total harga tidak boleh negatif.');it.qty=+(it.qty+qty).toFixed(3);const r={id:id(),date,itemName:it.name,ingredientId:it.id,qty,unit:it.unit,total:amt,payerName:p?.name||'-',supplier:d.get('supplier'),fundType:ft,accountId:d.get('accountId'),method:d.get('method'),memo:d.get('memo')};db.purchases.push(r);const unpaid=d.get('method')==='Belum dibayar / Utang';if(unpaid){db.payables.push({id:id(),purchaseId:r.id,date,supplier:r.supplier||'Supplier belum diisi',itemName:it.name,qty:r.qty,unit:it.unit,total:amt,paidAmount:0,remaining:amt,status:'Belum dibayar',memo:r.memo||''})}else if(ft==='business'){db.ledger.push({id:id(),date,accountId:r.accountId,direction:'out',amount:amt,source:'Pembelian stok',reference:r.id,...(activeShiftIdForAccount(r.accountId)?{shiftId:activeShiftIdForAccount(r.accountId)}:{})})}db.movements.push({id:id(),purchaseId:r.id,date,itemName:it.name,ingredientId:it.id,qty:r.qty,unit:it.unit,type:'Masuk',memo:'Pembelian'});if(ft!=='business'&&!unpaid)db.funding.push({id:id(),date,type:ft==='personal_due'?'Utang penggantian':ft==='capital'?'Modal':'Pinjaman',personName:p?.name||'-',amount:amt,paidAmount:0,status:ft==='personal_due'?'Belum dibayar':'Tercatat',memo:'Pembelian stok '+it.name,purchaseId:r.id});});app.innerHTML+='<h2>Riwayat stok masuk</h2>'+tbl(['Tanggal','Bahan','Jumlah','Total','Dibayar oleh','Sumber','Aksi'],db.purchases.slice().reverse().map(x=>{const debt=db.payables.find(p=>p.purchaseId===x.id);const actions=x.expenseId?'<button class="btn" onclick="editExpenseById(&#39;'+x.expenseId+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteExpenseById(&#39;'+x.expenseId+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>':'<button class="btn" onclick="editPurchase(&#39;'+x.id+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deletePurchase(&#39;'+x.id+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>';return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.itemName)+'</td><td>'+x.qty+' '+esc(x.unit)+'</td><td>'+money(x.total)+'</td><td>'+esc(x.payerName)+'</td><td>'+esc(debt?'Utang supplier — '+(debt.status||'Belum dibayar'):x.fundType)+'</td><td>'+actions+'</td></tr>'}))}
function stokkeluar(){app.innerHTML='';form('Catat stok keluar',[field('Tanggal','date','date','value="'+today()+'" required'),sel('Bahan','ingredientId',opts(db.ingredients)),field('Jumlah keluar','qty','number','min="0.001" step="0.001" required'),sel('Jenis','reason',['Pemakaian produksi','Rusak/kedaluwarsa','Sampel/gratis','Lainnya'].map(x=>'<option>'+x+'</option>').join('')),field('Catatan','memo')],d=>{const it=db.ingredients.find(x=>x.id===d.get('ingredientId')),q=+d.get('qty');if(!it||q<=0||q>it.qty)throw Error('Stok tidak cukup atau jumlah tidak valid.');it.qty=+(it.qty-q).toFixed(3);db.movements.push({id:id(),date:d.get('date'),itemName:it.name,ingredientId:it.id,qty:q,unit:it.unit,type:'Keluar',reason:d.get('reason'),memo:d.get('memo')})});app.innerHTML+='<h2>Riwayat stok keluar</h2>'+tbl(['Tanggal','Bahan','Jumlah','Jenis','Catatan','Aksi'],db.movements.filter(x=>x.type==='Keluar').reverse().map(x=>'<tr><td>'+x.date+'</td><td>'+esc(x.itemName)+'</td><td>'+x.qty+' '+esc(x.unit)+'</td><td>'+esc(x.reason)+'</td><td>'+esc(x.memo)+'</td><td><button class="btn" onclick="editStockOut(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteStockOut(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'))}
function expenseLinks(x){
 const linkedLedger=x.id?db.ledger.filter(z=>z.reference===x.id):db.ledger.filter(z=>z.direction==='out'&&z.date===x.date&&z.accountId===x.accountId&&z.amount===x.amount&&z.source==='Pengeluaran '+x.category);
 const linkedFunding=x.id?db.funding.filter(z=>z.expenseId===x.id):db.funding.filter(z=>z.date===x.date&&z.personName===x.payerName&&z.amount===x.amount&&z.memo===x.memo&&z.type===(x.fundType==='personal_due'?'Utang penggantian':'Modal'));
 return {ledger:linkedLedger,funding:linkedFunding};
}
function editExpenseById(rid){const i=db.expenses.findIndex(x=>x.id===rid);if(i<0)return alert('Pengeluaran terkait tidak ditemukan.');editExpense(i)}
function deleteExpenseById(rid){const i=db.expenses.findIndex(x=>x.id===rid);if(i<0)return alert('Pengeluaran terkait tidak ditemukan.');deleteExpense(i)}
async function editExpense(index){
 const x=db.expenses[index];if(!x)return alert('Pengeluaran tidak ditemukan.');
 const ask=(label,value)=>{const v=prompt(label,value??'');return v===null?null:v.trim()};
 const date=ask('Tanggal (YYYY-MM-DD)',x.date);if(date===null)return;
 const category=ask('Kategori',x.category);if(category===null)return;
 const memo=ask('Keterangan',x.memo);if(memo===null)return;
 const amount=Number(ask('Nominal (Rp)',x.amount));if(!Number.isFinite(amount)||amount<=0)return alert('Nominal tidak valid.');
 const payerName=ask('Dibayar oleh',x.payerName);if(payerName===null)return;
 const fundType=ask('Sumber uang: business / personal_due / capital',x.fundType);if(fundType===null)return;
 const accountName=ask('Diambil dari akun',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
 const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account||!['business','personal_due','capital'].includes(fundType))return alert('Sumber uang atau akun tidak valid.');
 const oldPurchase=db.purchases.filter(z=>z.expenseId===x.id);
 let ingredient=null,qty=0,unit='';
 if(category.toLowerCase()==='bahan baku'){
  const oldItem=db.ingredients.find(z=>z.id===x.ingredientId)||db.ingredients.find(z=>z.id===oldPurchase[0]?.ingredientId);
  const ingredientName=ask('Nama bahan baku',oldItem?.name||oldPurchase[0]?.itemName||'');if(ingredientName===null)return;
  qty=Number(ask('Jumlah dibeli',x.ingredientQty||oldPurchase[0]?.qty||0));if(!Number.isFinite(qty)||qty<=0)return alert('Jumlah bahan tidak valid.');
  unit=ask('Satuan (gram, kg, ml, liter, pcs, pack, botol, sachet, lembar, dus)',x.ingredientUnit||oldPurchase[0]?.unit||oldItem?.unit||'gram');if(unit===null)return;
  ingredient=db.ingredients.find(z=>z.name.toLowerCase()===ingredientName.toLowerCase());
  if(ingredient&&oldItem?.id!==ingredient.id&&ingredient.unit!==unit)return alert('Bahan sudah terdaftar dengan satuan '+ingredient.unit+'.');
  if(!ingredient)ingredient={id:id(),name:ingredientName,unit,min:0,qty:0};
  if(ingredient.unit!==unit)return alert('Satuan bahan terdaftar adalah '+ingredient.unit+'. Gunakan satuan tersebut.');
 }
 const dueRecord=(db.expenseDues||[]).find(z=>z.expenseId===x.id);
 if(dueRecord&&((+dueRecord.paidAmount||0)>0||db.settlements.some(z=>z.kind==='expense'&&z.obligationId===dueRecord.id)))return alert('Tanggungan ini sudah memiliki pembayaran. Selesaikan atau batalkan pembayaran sebelum mengedit pengeluaran.');
 const links=expenseLinks(x);
 if(links.ledger.length>1||links.funding.length>1)return alert('Catatan keuangan terkait tidak unik. Data tidak diubah.');
 if(links.funding.some(f=>(+f.paidAmount||0)>0||db.settlements.some(s=>s.obligationId===f.id)))return alert('Pengeluaran ini sudah memiliki penggantian uang yang dibayar. Selesaikan pembayarannya sebelum mengubah transaksi.');
 const paidNow=fundType==='business'?Number(ask('Nominal yang sudah dibayar dari kas/rekening usaha (Rp)',links.ledger[0]?.amount??dueRecord?.paidAmount??amount)):0;
 if(!Number.isFinite(paidNow)||paidNow<0||paidNow>amount)return alert('Nominal yang sudah dibayar tidak valid.');
 const shiftLinkedOutflow=links.ledger.find(z=>z.shiftId&&z.direction==='out');
 if(shiftLinkedOutflow){
  const linkedShift=db.shifts.find(z=>z.id===shiftLinkedOutflow.shiftId);
  if(!linkedShift)return alert('Shift asal pengeluaran tidak ditemukan. Edit dibatalkan agar rekonsiliasi kas tetap aman.');
  const shiftDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(linkedShift.openedAt));
  const expenseDay=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(date+'T12:00:00+07:00'));
  if(fundType!=='business'||paidNow<=0)return alert('Pengeluaran yang sudah masuk shift tidak boleh diubah menjadi tanggungan pribadi/modal atau dihapus dari kas shift.');
  if(account.id!==linkedShift.accountId)return alert('Akun pengeluaran tidak boleh dipindah dari akun shift asal ('+(db.accounts.find(a=>a.id===linkedShift.accountId)?.name||'akun shift')+').');
  if(expenseDay!==shiftDay)return alert('Tanggal pengeluaran yang terhubung shift harus tetap pada tanggal shift ('+shiftDay+').');
 }
 const oldMovements=db.movements.filter(z=>z.expenseId===x.id);
 oldPurchase.forEach(p=>{const it=db.ingredients.find(z=>z.id===p.ingredientId);if(it)it.qty=+(it.qty-(+p.qty||0)).toFixed(3)});
 db.purchases=db.purchases.filter(z=>z.expenseId!==x.id);db.movements=db.movements.filter(z=>z.expenseId!==x.id);
 if(ingredient&&!db.ingredients.some(z=>z.id===ingredient.id))db.ingredients.push(ingredient);
 Object.assign(x,{date,category,memo,amount,payerName,fundType,accountId:account.id,ingredientId:ingredient?.id||'',ingredientQty:ingredient?qty:0,ingredientUnit:ingredient?unit:''});
 if(ingredient){
  ingredient.qty=+(ingredient.qty+qty).toFixed(3);
  const purchaseId=oldPurchase[0]?.id||id();
  db.purchases.push({id:purchaseId,expenseId:x.id,date,itemName:ingredient.name,ingredientId:ingredient.id,qty,unit,total:amount,payerName,supplier:'',fundType,accountId:account.id,method:x.method,memo});
  db.movements.push({id:oldMovements[0]?.id||id(),purchaseId,expenseId:x.id,date,itemName:ingredient.name,ingredientId:ingredient.id,qty,unit,type:'Masuk',memo:'Pembelian dari pengeluaran '+x.id});
 }
 if(links.ledger.length){if(fundType==='business'&&paidNow>0)Object.assign(links.ledger[0],{date,accountId:account.id,direction:'out',amount:paidNow,source:'Pengeluaran '+category,reference:x.id});else db.ledger=db.ledger.filter(z=>z!==links.ledger[0])}
 else if(fundType==='business'&&paidNow>0)db.ledger.push({id:id(),date,accountId:account.id,direction:'out',amount:paidNow,source:'Pengeluaran '+category,reference:x.id,...(activeShiftIdForAccount(account.id)?{shiftId:activeShiftIdForAccount(account.id)}:{})});
 if(fundType==='business'){
  if(amount>paidNow){const due=dueRecord||{id:id(),expenseId:x.id};Object.assign(due,{date,category,personName:payerName,memo,amount,paidAmount:paidNow,status:paidNow?'Dibayar sebagian':'Belum dibayar'});if(!dueRecord)db.expenseDues.push(due)}else if(dueRecord)db.expenseDues=db.expenseDues.filter(z=>z!==dueRecord);
 }else if(dueRecord)db.expenseDues=db.expenseDues.filter(z=>z!==dueRecord);
 if(links.funding.length){if(fundType!=='business')Object.assign(links.funding[0],{date,type:fundType==='personal_due'?'Utang penggantian':'Modal',personName:payerName,amount,memo,expenseId:x.id});else db.funding=db.funding.filter(z=>z!==links.funding[0])}
 else if(fundType!=='business')db.funding.push({id:id(),date,type:fundType==='personal_due'?'Utang penggantian':'Modal',personName:payerName,amount,paidAmount:0,status:fundType==='personal_due'?'Belum dibayar':'Tercatat',memo,expenseId:x.id});
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:'pengeluaran',action:'Mengubah data pengeluaran '+x.id});
 if(!save()){page('pengeluaran');alert('Perubahan gagal disimpan di perangkat. Periksa ruang penyimpanan sebelum mencoba lagi.');return}
 page('pengeluaran');
 if(!cloudReady||!cloudUser){setSyncStatus('Perubahan pengeluaran tersimpan di perangkat, menunggu koneksi cloud.');alert('Perubahan tersimpan di perangkat, tetapi belum terverifikasi di cloud. Jangan anggap selesai sampai status sinkron berhasil.');return}
 setSyncStatus('Memverifikasi perubahan pengeluaran di cloud…');
 await syncCloudNow();
 if(cloudDirty){setSyncStatus('Perubahan pengeluaran belum tersinkron. Data lokal tetap dipertahankan.');alert('Pengeluaran belum berhasil disimpan ke cloud. Data lokal tetap ada; periksa koneksi dan status sinkronisasi sebelum mengedit ulang.');return}
 try{
  const row=await fetchCloudRow(),payload=row?.payload;
  if(!payload)throw Error('Data cloud tidak ditemukan.');
  const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
  const savedExpense=(payload.expenses||[]).find(z=>z.id===x.id);
  const savedLedger=(payload.ledger||[]).filter(z=>z.reference===x.id);
  const savedPurchases=(payload.purchases||[]).filter(z=>z.expenseId===x.id);
  const savedMovements=(payload.movements||[]).filter(z=>z.expenseId===x.id);
  const savedDue=(payload.expenseDues||[]).filter(z=>z.expenseId===x.id);
  const savedFunding=(payload.funding||[]).filter(z=>z.expenseId===x.id);
  const localLedger=db.ledger.filter(z=>z.reference===x.id);
  const localPurchases=db.purchases.filter(z=>z.expenseId===x.id);
  const localMovements=db.movements.filter(z=>z.expenseId===x.id);
  const localDue=db.expenseDues.filter(z=>z.expenseId===x.id);
  const localFunding=db.funding.filter(z=>z.expenseId===x.id);
  if(!same(savedExpense,x)||!same(savedLedger,localLedger)||!same(savedPurchases,localPurchases)||!same(savedMovements,localMovements)||!same(savedDue,localDue)||!same(savedFunding,localFunding))throw Error('Data pengeluaran atau catatan keuangan/stok belum sama dengan perangkat.');
  cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;
  setSyncStatus('Pengeluaran, keuangan, dan stok tersimpan serta terverifikasi di cloud.');
  alert('Pengeluaran, keuangan, dan stok berhasil diperbarui dan diverifikasi di cloud.');
 }catch(e){
  cloudDirty=true;setSyncStatus('Verifikasi edit pengeluaran gagal: '+e.message);
  alert('Perubahan masih tersimpan di perangkat, tetapi belum terverifikasi di cloud. '+e.message);
 }
}
function deleteExpense(index){
 const x=db.expenses[index];if(!x)return alert('Pengeluaran tidak ditemukan.');
 const dueRecord=(db.expenseDues||[]).find(z=>z.expenseId===x.id);
 if(dueRecord&&((+dueRecord.paidAmount||0)>0||db.settlements.some(z=>z.kind==='expense'&&z.obligationId===dueRecord.id)))return alert('Tanggungan ini sudah memiliki pembayaran. Hapus atau batalkan pembayaran terkait terlebih dahulu.');
 const links=expenseLinks(x);
 if(links.ledger.length>1||links.funding.length>1)return alert('Catatan keuangan terkait tidak unik. Pengeluaran tidak dihapus agar saldo tidak keliru.');
 const purchases=db.purchases.filter(z=>z.expenseId===x.id);
 if(links.funding.some(f=>(+f.paidAmount||0)>0||db.settlements.some(s=>s.obligationId===f.id)))return alert('Pengeluaran ini sudah memiliki pembayaran penggantian. Hapus atau batalkan pembayaran terkait terlebih dahulu.');
 if(purchases.some(p=>db.settlements.some(s=>s.obligationId===db.payables.find(q=>q.purchaseId===p.id)?.id)))return alert('Pembelian terkait sudah memiliki pembayaran. Selesaikan atau hapus pembayaran terkait terlebih dahulu.');
 if(!confirm('Hapus pengeluaran '+x.category+' sebesar '+money(x.amount)+'? Catatan kas/sumber dana dan stok bahan terkait juga akan dibalik.'))return;
 purchases.forEach(p=>{const it=db.ingredients.find(z=>z.id===p.ingredientId);if(it)it.qty=+(it.qty-(+p.qty||0)).toFixed(3)});
 db.purchases=db.purchases.filter(z=>z.expenseId!==x.id);db.movements=db.movements.filter(z=>z.expenseId!==x.id);
 db.expenses=db.expenses.filter(z=>z!==x);
 if(dueRecord)db.expenseDues=db.expenseDues.filter(z=>z!==dueRecord);
 if(links.ledger.length)db.ledger=db.ledger.filter(z=>z!==links.ledger[0]);
 if(links.funding.length)db.funding=db.funding.filter(z=>z!==links.funding[0]);
 db.audit.push({time:new Date().toLocaleString('id-ID'),page:'pengeluaran',action:'Menghapus data pengeluaran '+(x.id||x.category)});save();page('pengeluaran');alert('Pengeluaran dan seluruh catatan terkait berhasil dihapus.');
}
function pengeluaran(){
 const units=['gram','kg','ml','liter','pcs','pack','botol','sachet','lembar','dus'];
 app.innerHTML=note('Catat total beban di sini. Jika belum lunas, masukkan nominal yang dibayar sekarang; sisanya otomatis masuk ke daftar tanggungan dan bisa dicicil dari menu Utang & Sumber Dana.');
 form('Catat pengeluaran uang',[
  field('Tanggal','date','date','value="'+today()+'" required'),
  field('Nominal total pengeluaran (Rp)','amount','number','min="1" required placeholder="Contoh: 2000000"'),
  sel('Kategori','category',['Operasional','Bahan Baku','Listrik','Air','Internet','Gaji','Sewa','Peralatan','Transportasi','Marketing','Perbaikan','Pengeluaran Pribadi','Lain-lain'].map(x=>'<option>'+x+'</option>').join('')),
  field('Keterangan / nama karyawan','memo','text','placeholder="Contoh: Gaji Andi bulan Desember"'),
  field('Dibayar sekarang (Rp)','paidNow','number','min="0" value="0" placeholder="Isi 0 jika belum dibayar"'),
  '<div id="expense-ingredient-fields"><div class="notice">Detail bahan baku (isi jika kategori Bahan Baku). Jumlah dan satuan akan menambah stok otomatis.</div>'+field('Nama bahan baku','ingredientName','text','placeholder="Contoh: Bubuk Cokelat"')+field('Jumlah dibeli','ingredientQty','number','min="0.001" step="0.001" placeholder="Contoh: 500"')+sel('Satuan','ingredientUnit',units.map(x=>'<option value="'+x+'">'+x+'</option>').join(''))+'</div>',
  field('Dibayar oleh','payerName','text','placeholder="Tulis nama orang yang membayar" required'),
  sel('Sumber uang','fundType','<option value="business">Kas/rekening usaha</option><option value="personal_due">Uang pribadi — perlu diganti</option><option value="capital">Pemilik menanggung sebagai tambahan modal</option>'),
  sel('Diambil dari akun','accountId',opts(db.accounts)),
  sel('Metode','method',['Tunai','Transfer','QRIS','Lainnya'].map(x=>'<option>'+x+'</option>').join(''))
 ],d=>{
  const ft=d.get('fundType'),a=+d.get('amount'),paidNow=+(d.get('paidNow')||0),category=d.get('category');
  const ingredientName=(d.get('ingredientName')||'').trim(),ingredientQty=+(d.get('ingredientQty')||0),ingredientUnit=d.get('ingredientUnit');
  if(!(a>0)||paidNow<0||paidNow>a)throw Error('Nominal total harus lebih dari nol dan pembayaran sekarang tidak boleh melebihi total.');
  let it=null;
  if(category.toLowerCase()==='bahan baku'){
   if(!ingredientName||!(ingredientQty>0))throw Error('Isi nama bahan baku dan jumlah yang dibeli.');
   it=db.ingredients.find(z=>z.name.toLowerCase()===ingredientName.toLowerCase());
   if(it&&it.unit!==ingredientUnit)throw Error('Bahan "'+it.name+'" sudah terdaftar dengan satuan '+it.unit+'. Gunakan satuan yang sama agar stok tidak tercampur.');
   if(!it){it={id:id(),name:ingredientName,unit:ingredientUnit,min:0,qty:0};db.ingredients.push(it);}
  }
  const x={id:id(),date:d.get('date'),category,memo:d.get('memo').trim(),amount:a,payerName:d.get('payerName').trim(),fundType:ft,accountId:d.get('accountId'),method:d.get('method'),ingredientId:it?.id||'',ingredientQty:it?ingredientQty:0,ingredientUnit:it?ingredientUnit:''};
  db.expenses.push(x);
  if(it){
   it.qty=+(it.qty+ingredientQty).toFixed(3);
   const purchaseId=id();
   db.purchases.push({id:purchaseId,expenseId:x.id,date:x.date,itemName:it.name,ingredientId:it.id,qty:ingredientQty,unit:ingredientUnit,total:a,payerName:x.payerName,supplier:'',fundType:ft,accountId:x.accountId,method:x.method,memo:x.memo});
   db.movements.push({id:id(),purchaseId,expenseId:x.id,date:x.date,itemName:it.name,ingredientId:it.id,qty:ingredientQty,unit:ingredientUnit,type:'Masuk',memo:'Pembelian dari pengeluaran '+x.id});
  }
  if(ft==='business'){
   if(paidNow>0)db.ledger.push({id:id(),date:x.date,accountId:x.accountId,direction:'out',amount:paidNow,source:'Pengeluaran '+x.category,reference:x.id,...(activeShiftIdForAccount(x.accountId)?{shiftId:activeShiftIdForAccount(x.accountId)}:{})});
   const remaining=a-paidNow;
   if(remaining>0){const due={id:id(),expenseId:x.id,date:x.date,category:x.category,personName:x.payerName, memo:x.memo,amount:a,paidAmount:paidNow,status:paidNow?'Dibayar sebagian':'Belum dibayar'};db.expenseDues.push(due)}
  }else if(ft==='personal_due'){
   const remaining=a-paidNow;
   db.funding.push({id:id(),date:x.date,type:'Utang penggantian',personName:x.payerName,amount:a,paidAmount:paidNow,status:remaining<=0?'Lunas':paidNow>0?'Dibayar sebagian':'Belum dibayar',memo:x.memo,expenseId:x.id});
  }else{
   db.funding.push({id:id(),date:x.date,type:'Modal',personName:x.payerName,amount:a,paidAmount:0,status:'Tercatat',memo:x.memo,expenseId:x.id});
  }
 });
 app.innerHTML+='<h2>Riwayat pengeluaran</h2>'+tbl(['Tanggal','Kategori','Catatan','Bahan baku','Jumlah','Nominal','Dibayar oleh','Sumber','Status','Aksi'],db.expenses.map((x,i)=>{const purchase=db.purchases.find(z=>z.expenseId===x.id);const it=db.ingredients.find(z=>z.id===(x.ingredientId||purchase?.ingredientId));const name=it?.name||purchase?.itemName||'-';const q=Number(x.ingredientQty??purchase?.qty??0);const unit=x.ingredientUnit||purchase?.unit||it?.unit||'';const qty=q?(q.toLocaleString('id-ID')+' '+unit):'-';const due=db.expenseDues.find(z=>z.expenseId===x.id);const funding=db.funding.find(z=>z.expenseId===x.id&&z.type==='Utang penggantian');const status=due?due.status:funding?funding.status:'Lunas';return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.category)+'</td><td>'+esc(x.memo||'-')+'</td><td>'+esc(name)+'</td><td>'+esc(qty)+'</td><td>'+money(x.amount)+'</td><td>'+esc(x.payerName)+'</td><td>'+esc(x.fundType)+'</td><td>'+esc(status)+'</td><td class="actions"><button class="btn" type="button" onclick="editExpense('+i+')" aria-label="Edit" title="Edit">✎</button> <button class="btn" type="button" onclick="deleteExpense('+i+')" aria-label="Hapus" title="Hapus">×</button></td></tr>'}));
}
function settlementSource(kind){return kind==='supplier'?'Pembayaran utang supplier':kind==='expense'?'Pembayaran tanggungan pengeluaran':'Penggantian uang pribadi'}
function settlementLedger(s){const source=settlementSource(s.kind);return db.ledger.filter(l=>l.reference===s.obligationId&&l.date===s.date&&l.accountId===s.accountId&&l.amount===s.amount&&l.source===source&&l.direction==='out')}
function fundingLedger(x){
 let matches=x.id?db.ledger.filter(z=>z.reference===x.id):[];
 if(!matches.length)matches=db.ledger.filter(z=>z.direction==='in'&&z.date===x.date&&z.amount===x.amount&&z.source===(x.type==='Setoran modal'?'Setoran modal':'Pinjaman diterima'));
 return matches;
}
function editFunding(rid){
 const x=db.funding.find(z=>z.id===rid);if(!x)return alert('Data modal/pinjaman tidak ditemukan.');
 if(x.expenseId)return editExpenseById(x.expenseId);if(x.purchaseId)return editPurchase(x.purchaseId);const linkedPurchases=db.purchases.filter(p=>!p.expenseId&&p.date===x.date&&p.total===x.amount&&p.payerName===x.personName&&x.memo==='Pembelian stok '+p.itemName);if(linkedPurchases.length===1)return editPurchase(linkedPurchases[0].id);if(linkedPurchases.length>1)return alert('Pembelian sumber dana tidak bisa dipastikan. Edit dari riwayat Stok Masuk.');
 const led=fundingLedger(x);if(led.length!==1)return alert('Catatan kas terkait tidak dapat diidentifikasi secara unik. Data tidak diubah.');
 const date=askEdit('Tanggal',x.date);if(date===null)return;
 const amount=Number(askEdit('Nominal (Rp)',x.amount));if(!Number.isFinite(amount)||amount<=0)return alert('Nominal tidak valid.');
 const personName=askEdit('Nama orang',x.personName);if(personName===null)return;
 const memo=askEdit('Catatan',x.memo||'');if(memo===null)return;
 x.date=date;x.amount=amount;x.personName=personName;x.memo=memo;
 led[0].date=date;led[0].amount=amount;save();page('dana');
}
function deleteFunding(rid){
 const x=db.funding.find(z=>z.id===rid);if(!x)return;
 if(x.expenseId)return deleteExpenseById(x.expenseId);if(x.purchaseId)return deletePurchase(x.purchaseId);const linkedPurchases=db.purchases.filter(p=>!p.expenseId&&p.date===x.date&&p.total===x.amount&&p.payerName===x.personName&&x.memo==='Pembelian stok '+p.itemName);if(linkedPurchases.length===1)return deletePurchase(linkedPurchases[0].id);if(linkedPurchases.length>1)return alert('Pembelian sumber dana tidak bisa dipastikan. Hapus dari riwayat Stok Masuk.');
 if((+x.paidAmount||0)>0||db.settlements.some(s=>s.obligationId===rid))return alert('Data tidak bisa dihapus karena sudah memiliki pembayaran terkait.');
 const led=fundingLedger(x);if(led.length!==1)return alert('Catatan kas terkait tidak dapat diidentifikasi secara unik. Data tidak dihapus.');
 if(!confirm('Hapus catatan modal/pinjaman ini beserta transaksi kas masuk terkait?'))return;
 db.ledger=db.ledger.filter(z=>z!==led[0]);db.funding=db.funding.filter(z=>z!==x);save();page('dana');
}
function editLedgerEntry(rid){const x=db.ledger.find(z=>z.id===rid);if(!x)return alert('Catatan kas tidak ditemukan.');const expense=db.expenses.find(z=>z.id===x.reference);if(expense)return editExpenseById(expense.id);const purchase=db.purchases.find(z=>z.id===x.reference);if(purchase)return editPurchase(purchase.id);const sale=db.sales.find(z=>z.id===x.reference);if(sale)return editSale(sale.id);const refund=db.refunds.find(z=>z.id===x.reference);if(refund)return editRefund(refund.id);const closing=db.cashClosings.find(z=>z.id===x.reference);if(closing)return editCashClosing(closing.id);const settlement=db.settlements.find(z=>settlementLedger(z).some(l=>l.id===rid));if(settlement)return editSettlement(settlement.id);const funding=db.funding.find(z=>z.id===x.reference);if(funding)return editFunding(funding.id);const date=askEdit('Tanggal (YYYY-MM-DD)',x.date);if(date===null)return;const direction=askEdit('Arah: in / out',x.direction);if(direction===null)return;const amount=Number(askEdit('Nominal (Rp)',x.amount));if(!['in','out'].includes(direction)||!Number.isFinite(amount)||amount<0)return alert('Arah atau nominal tidak valid.');const accountName=askEdit('Nama akun kas/rekening',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');const source=askEdit('Keterangan transaksi',x.source||'');if(source===null)return;Object.assign(x,{date,direction,amount,accountId:account.id,source});save();page('akun');alert('Catatan kas/rekening berhasil diperbarui.');}
function deleteLedgerEntry(rid){
 const x=db.ledger.find(z=>z.id===rid);if(!x)return;
 const linked= db.expenses.some(z=>z.id===x.reference)||db.purchases.some(z=>z.id===x.reference)||db.sales.some(z=>z.id===x.reference)||db.refunds.some(z=>z.id===x.reference)||db.cashClosings.some(z=>z.id===x.reference)||db.settlements.some(z=>z.obligationId===x.reference)||db.funding.some(z=>z.id===x.reference);
 if(linked)return alert('Catatan ini terhubung dengan transaksi lain. Edit atau hapus dari panel asalnya agar saldo dan data terkait ikut diperbarui.');
 if(!confirm('Hapus catatan kas/rekening ini?'))return;
 db.ledger=db.ledger.filter(z=>z!==x);save();page('akun');
}
function editSettlement(rid){const s=db.settlements.find(z=>z.id===rid);if(!s)return;const old=settlementLedger(s);if(old.length!==1)return alert('Transaksi kas terkait tidak dapat diidentifikasi secara unik. Demi keamanan, pembayaran lama ini tidak bisa diedit.');const obj=s.kind==='supplier'?db.payables.find(z=>z.id===s.obligationId):s.kind==='expense'?db.expenseDues.find(z=>z.id===s.obligationId):db.funding.find(z=>z.id===s.obligationId&&z.type==='Utang penggantian');if(!obj)return alert('Data kewajiban terkait tidak ditemukan.');const date=askEdit('Tanggal',s.date);if(date===null)return;const amount=Number(askEdit('Nominal',s.amount));if(!Number.isFinite(amount)||amount<=0)return alert('Nominal tidak valid.');const baseRemaining=s.kind==='supplier'?(+obj.remaining||0):Math.max(0,(+obj.amount||0)-(+obj.paidAmount||0));const remainingBefore=baseRemaining+(+s.amount||0);if(amount>remainingBefore)return alert('Nominal melebihi sisa kewajiban.');const accountName=askEdit('Nama akun',db.accounts.find(a=>a.id===s.accountId)?.name||'');if(accountName===null)return;const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');obj.paidAmount=Math.max(0,(+obj.paidAmount||0)-s.amount+amount);if(s.kind==='supplier'){obj.remaining=Math.max(0,obj.total-obj.paidAmount);obj.status=obj.remaining===0?'Lunas':obj.paidAmount?'Dibayar sebagian':'Belum dibayar'}else obj.status=obj.paidAmount>=obj.amount?'Lunas':obj.paidAmount?'Dibayar sebagian':'Belum dibayar';s.date=date;s.amount=amount;s.accountId=account.id;old[0].date=date;old[0].amount=amount;old[0].accountId=account.id;save();page('dana')}
function deleteSettlement(rid){const s=db.settlements.find(z=>z.id===rid);if(!s)return;const led=settlementLedger(s);if(led.length!==1)return alert('Transaksi kas terkait tidak dapat diidentifikasi secara unik. Demi keamanan, pembayaran lama ini tidak bisa dihapus otomatis.');if(!confirm('Hapus pembayaran ini? Sisa kewajiban akan bertambah kembali.'))return;const obj=s.kind==='supplier'?db.payables.find(z=>z.id===s.obligationId):s.kind==='expense'?db.expenseDues.find(z=>z.id===s.obligationId):db.funding.find(z=>z.id===s.obligationId&&z.type==='Utang penggantian');if(obj){obj.paidAmount=Math.max(0,(+obj.paidAmount||0)-s.amount);if(s.kind==='supplier'){obj.remaining=Math.max(0,obj.total-obj.paidAmount);obj.status=obj.remaining===0?'Lunas':obj.paidAmount?'Dibayar sebagian':'Belum dibayar'}else obj.status=obj.paidAmount>=obj.amount?'Lunas':obj.paidAmount?'Dibayar sebagian':'Belum dibayar'}db.ledger=db.ledger.filter(z=>z!==led[0]);db.settlements=db.settlements.filter(z=>z.id!==rid);save();page('dana')}

function dana(){
 const supplierDue=db.payables.reduce((a,x)=>a+(+x.remaining||0),0);
 const personal=db.funding.filter(x=>x.type==='Utang penggantian');
 const expenseDues=db.expenseDues||[];
 const expenseDueTotal=expenseDues.reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
 const personalDue=personal.reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
 const targets=[...db.payables.filter(x=>(+x.remaining||0)>0).map(x=>({value:'supplier|'+x.id,label:'Supplier: '+x.supplier+' — '+x.itemName+' ('+money(x.remaining)+')'})),...(personal.some(x=>Math.max(0,(+x.amount||0)-(+x.paidAmount||0))>0)?[{value:'personal|all',label:'Ganti uang pribadi — semua ('+money(personal.reduce((n,x)=>n+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0))+')'}]:[]),...expenseDues.filter(x=>(+x.amount||0)-(+x.paidAmount||0)>0).map(x=>({value:'expense|'+x.id,label:(x.category||'Pengeluaran')+': '+(x.personName||x.memo||'Tanggungan')+' — '+money(x.amount-(x.paidAmount||0))}))];
 app.innerHTML='<div class="grid">'+[['Utang supplier',money(supplierDue)],['Utang penggantian pribadi',money(personalDue)],['Tanggungan pengeluaran',money(expenseDueTotal)],['Total kewajiban tercatat',money(supplierDue+personalDue+expenseDueTotal)]].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div>'+note('Catat setoran modal/pinjaman, atau bayar utang supplier dan penggantian uang pribadi. Untuk penggantian pribadi, pilih Ganti uang pribadi — semua; masukkan nominal yang dibayar dan sistem otomatis mengurangi kewajiban terlama serta menghitung sisanya. Pembayaran dapat dicicil dan mengurangi saldo akun kas/rekening yang dipilih.');
 const actions='<option value="capital">Catat setoran modal</option><option value="loan">Catat pinjaman diterima</option><option value="supplier">Bayar utang supplier</option><option value="personal">Ganti uang pribadi</option><option value="expense">Bayar tanggungan pengeluaran / gaji</option>';
 const targetOptions=targets.map(x=>'<option value="'+esc(x.value)+'">'+esc(x.label)+'</option>').join('');
 form('Catat dana / pembayaran kewajiban',[
  field('Tanggal','date','date','value="'+today()+'" required'),
  sel('Tindakan','action',actions),
  sel('Kewajiban yang dibayar','target',targetOptions||'<option value="">Belum ada kewajiban terbuka</option>'),
  sel('Orang (modal/pinjaman)','personId',opts(db.people)),
  field('Nama supplier (untuk catat utang manual)','supplier'),
  field('Nominal (Rp)','amount','number','min="1" required'),
  sel('Dibayar dari akun','accountId',opts(db.accounts)),
  sel('Metode','method',['Tunai','Transfer','QRIS','Lainnya'].map(x=>'<option>'+x+'</option>').join('')),
  field('Catatan','memo')
 ],d=>{
  const date=d.get('date'),action=d.get('action'),amount=+d.get('amount'),accountId=d.get('accountId'),method=d.get('method'),memo=d.get('memo');
  if(!(amount>0))throw Error('Nominal harus lebih dari nol.');
  if(action==='supplier'||action==='personal'||action==='expense'){
   const [kind,oid]=(d.get('target')||'').split('|');
   if(kind!==action)throw Error('Jenis kewajiban yang dipilih harus sesuai dengan tindakan pembayaran.');
   if(kind==='personal'&&oid==='all'){
    const obligations=db.funding.filter(x=>x.type==='Utang penggantian'&&Math.max(0,(+x.amount||0)-(+x.paidAmount||0))>0).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
    const totalRemaining=obligations.reduce((n,x)=>n+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
    if(!obligations.length)throw Error('Tidak ada penggantian uang pribadi yang masih terbuka.');
    if(amount>totalRemaining)throw Error('Pembayaran melebihi total sisa penggantian ('+money(totalRemaining)+').');
    let left=amount;
    for(const obj of obligations){
     if(left<=0)break;
     const remaining=Math.max(0,(+obj.amount||0)-(+obj.paidAmount||0)),part=Math.min(left,remaining);
     if(!part)continue;
     obj.paidAmount=(+obj.paidAmount||0)+part;obj.status=obj.paidAmount>=obj.amount?'Lunas':'Dibayar sebagian';
     db.settlements.push({id:id(),date,kind:'personal',obligationId:obj.id,personName:obj.personName,amount:part,accountId,method,memo:memo||'Penggantian uang pribadi'});
     db.ledger.push({id:id(),date,accountId,direction:'out',amount:part,source:settlementSource('personal'),reference:obj.id,...(activeShiftIdForAccount(accountId)?{shiftId:activeShiftIdForAccount(accountId)}:{})});
     left-=part;
    }
   }else{
    const obj=kind==='supplier'?db.payables.find(x=>x.id===oid):kind==='expense'?(db.expenseDues||[]).find(x=>x.id===oid):db.funding.find(x=>x.id===oid&&x.type==='Utang penggantian');
    if(!obj)throw Error('Pilih kewajiban yang masih terbuka.');
    const remaining=kind==='supplier'?(+obj.remaining||0):Math.max(0,(+obj.amount||0)-(+obj.paidAmount||0));
    if(amount>remaining)throw Error('Pembayaran melebihi sisa utang ('+money(remaining)+').');
    if(kind==='supplier'){obj.paidAmount=(+obj.paidAmount||0)+amount;obj.remaining=Math.max(0,obj.total-obj.paidAmount);obj.status=obj.remaining===0?'Lunas':'Dibayar sebagian'}
    else{obj.paidAmount=(+obj.paidAmount||0)+amount;obj.status=obj.paidAmount>=obj.amount?'Lunas':'Dibayar sebagian'}
    db.settlements.push({id:id(),date,kind,obligationId:oid,personName:kind==='supplier'?obj.supplier:obj.personName,amount,accountId,method,memo});
    db.ledger.push({id:id(),date,accountId,direction:'out',amount,source:settlementSource(kind),reference:oid,...(activeShiftIdForAccount(accountId)?{shiftId:activeShiftIdForAccount(accountId)}:{})});
   }
  }else{
   const p=db.people.find(x=>x.id===d.get('personId'));
   const fundId=id();db.funding.push({id:fundId,date,type:action==='capital'?'Setoran modal':'Pinjaman',personName:p?.name||'-',amount,paidAmount:0,status:'Tercatat',memo});
   db.ledger.push({id:id(),date,accountId,direction:'in',amount,source:action==='capital'?'Setoran modal':'Pinjaman diterima',reference:fundId});
  }
 });
 const danaEntry=app.querySelector('#entry');
 if(danaEntry){
  danaEntry.classList.add('dana-entry-form');
  danaEntry.style.setProperty('display','grid','important');
  danaEntry.style.setProperty('grid-template-columns','repeat(2,minmax(0,1fr))','important');
  danaEntry.style.setProperty('gap','8px 10px','important');
  danaEntry.style.setProperty('width','100%','important');
  danaEntry.style.setProperty('max-width','none','important');
  danaEntry.querySelectorAll(':scope > .form-field').forEach(el=>{
   el.style.setProperty('display','flex','important');
   el.style.setProperty('flex-direction','column','important');
   el.style.setProperty('min-width','0','important');
   el.style.setProperty('width','100%','important');
   const control=el.querySelector('input,select,textarea');
   if(control){control.style.setProperty('width','100%','important');control.style.setProperty('min-width','0','important');control.style.setProperty('max-width','100%','important');control.style.setProperty('box-sizing','border-box','important')}
  });
  const submit=danaEntry.querySelector('button[type="submit"]');
  if(submit){submit.style.setProperty('grid-column','1 / -1','important');submit.style.setProperty('width','100%','important')}
  if(window.matchMedia('(max-width:359px)').matches){
   danaEntry.style.setProperty('grid-template-columns','minmax(0,1fr)','important');
  }
 }
 app.innerHTML+='<h2>Tanggungan pengeluaran & gaji</h2>'+tbl(['Tanggal','Kategori','Keterangan','Total','Terbayar','Sisa','Status'],expenseDues.slice().reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.category)+'</td><td>'+esc(x.personName||x.memo||'-')+'</td><td>'+money(x.amount)+'</td><td>'+money(x.paidAmount||0)+'</td><td>'+money(Math.max(0,x.amount-(x.paidAmount||0)))+'</td><td>'+esc(x.status)+'</td></tr>'));
 app.innerHTML+='<h2>Utang supplier</h2>'+tbl(['Tanggal','Supplier','Barang','Total','Terbayar','Sisa','Status','Aksi'],db.payables.slice().reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.supplier)+'</td><td>'+esc(x.itemName)+'</td><td>'+money(x.total)+'</td><td>'+money(x.paidAmount||0)+'</td><td>'+money(x.remaining??x.total)+'</td><td>'+esc(x.status||'Belum dibayar')+'</td><td><button class="btn" onclick="editPurchase(\''+x.purchaseId+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deletePurchase(\''+x.purchaseId+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'))
 app.innerHTML+='<h2>Penggantian uang pribadi</h2>'+tbl(['Tanggal','Orang','Keperluan','Total','Terbayar','Sisa','Status','Aksi'],personal.slice().reverse().map(x=>{const paid=+x.paidAmount||0;const action=x.expenseId?'<button class="btn" onclick="editExpenseById(&#39;'+x.expenseId+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteExpenseById(&#39;'+x.expenseId+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>':x.purchaseId?'<button class="btn" onclick="editPurchase(&#39;'+x.purchaseId+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deletePurchase(&#39;'+x.purchaseId+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>':'<button class="btn" onclick="editFunding(&#39;'+x.id+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteFunding(&#39;'+x.id+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>';return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.personName)+'</td><td>'+esc(x.memo)+'</td><td>'+money(x.amount)+'</td><td>'+money(paid)+'</td><td>'+money(Math.max(0,x.amount-paid))+'</td><td>'+esc(x.status||'Belum dibayar')+'</td><td>'+action+'</td></tr>'}));
 app.innerHTML+='<h2>Riwayat pembayaran</h2>'+tbl(['Tanggal','Jenis','Penerima','Nominal','Metode','Aksi'],db.settlements.slice().reverse().map(x=>'<tr><td>'+x.date+'</td><td>'+esc(x.kind==='supplier'?'Supplier':x.kind==='expense'?'Tanggungan pengeluaran':'Penggantian pribadi')+'</td><td>'+esc(x.personName)+'</td><td>'+money(x.amount)+'</td><td>'+esc(x.method)+'</td><td><button class="btn" onclick="editSettlement(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteSettlement(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'));
 app.innerHTML+='<h2>Riwayat modal & pinjaman</h2>'+tbl(['Tanggal','Jenis','Orang','Nominal','Catatan','Aksi'],db.funding.filter(x=>x.type!=='Utang penggantian').slice().reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.type)+'</td><td>'+esc(x.personName)+'</td><td>'+money(x.amount)+'</td><td>'+esc(x.memo)+'</td><td><button class="btn" onclick="editFunding(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteFunding(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'));
}
function akun(){app.innerHTML='';form('Tambah akun kas/rekening',[field('Nama akun','name','text','required'),sel('Jenis','type',['Kas','Bank','QRIS','E-wallet','Lainnya'].map(x=>'<option>'+x+'</option>').join('')),field('Saldo awal (Rp)','opening','number','min="0" value="0"')],d=>{const name=d.get('name').trim();if(db.accounts.some(x=>x.name.toLowerCase()===name.toLowerCase()))throw Error('Nama akun sudah terdaftar.');db.accounts.push({id:id(),name,type:d.get('type'),opening:+d.get('opening')})});app.innerHTML+='<h2>Daftar akun</h2>'+tbl(['Nama','Jenis','Saldo awal','Saldo tercatat','Aksi'],db.accounts.map(x=>{const movement=db.ledger.filter(t=>t.accountId===x.id).reduce((s,t)=>s+(t.direction==='in'?t.amount:-t.amount),0);return '<tr><td>'+esc(x.name)+'</td><td>'+esc(x.type)+'</td><td>'+money(x.opening)+'</td><td>'+money(x.opening+movement)+rowActions('akun',x.id)+'</tr>'}))+'<h2>Riwayat kas & rekening</h2>'+tbl(['Tanggal','Akun','Keterangan','Masuk','Keluar','Aksi'],db.ledger.slice().reverse().map(t=>{const a=db.accounts.find(x=>x.id===t.accountId);return '<tr><td>'+t.date+'</td><td>'+esc(a?.name||'Akun dihapus')+'</td><td>'+esc(t.source)+'</td><td>'+(t.direction==='in'?money(t.amount):'-')+'</td><td>'+(t.direction==='out'?money(t.amount):'-')+'</td><td><button class="btn" onclick="editLedgerEntry(&#39;'+t.id+'&#39;)" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteLedgerEntry(&#39;'+t.id+'&#39;)" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'}))}
function renderPosProducts(){
 const products=Array.isArray(db.products)?db.products:[];
 const isActive=x=>{const status=String(x.active??x.status??'').trim().toLowerCase();return x.active===true||status==='aktif'||status==='active'};
 const active=products.filter(isActive);
 const categoryOf=x=>String(x.category??x.kategori??'').trim()||'Lainnya';
 // Ambil kategori dari seluruh data produk agar kategori tetap terlihat meski sementara semua produknya nonaktif.
 const categories=['Semua',...Array.from(new Set(products.map(categoryOf))).sort((a,b)=>a.localeCompare(b,'id'))];
 if(!categories.includes(posProductCategory))posProductCategory='Semua';
 const filter=document.querySelector('#pos-category-filters'),host=document.querySelector('#pos-products');if(!filter||!host)return;
 filter.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 16px;align-items:center;visibility:visible;opacity:1';
 filter.innerHTML=categories.map(c=>{const encoded=encodeURIComponent(c).replace(/'/g,'%27');const selected=c===posProductCategory;return '<button type="button" class="btn '+(selected?'dark':'')+'" style="display:inline-flex!important;visibility:visible!important;opacity:1!important;flex:0 0 auto;padding:8px 13px;border:1px solid #191916;border-radius:999px;white-space:nowrap" onclick="setPosProductCategory(decodeURIComponent(\''+encoded+'\'))">'+esc(c==='Semua'?'Semua menu':c)+'</button>'}).join('');
 const visible=posProductCategory==='Semua'?active:active.filter(x=>categoryOf(x)===posProductCategory);
 host.innerHTML=visible.length?visible.map(x=>'<button class="product" type="button" onclick="addCart(\''+esc(x.id)+'\')">'+(x.imageUrl?'<img src="'+esc(x.imageUrl)+'" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:10px">':'☕')+'<strong>'+esc(x.name)+'</strong><small>'+money(x.price)+'</small>'+(x.variations?.length?'<small>'+x.variations.length+' pilihan</small>':'')+'</button>').join(''):'<p class="muted">'+(active.length?'Belum ada menu aktif pada kategori ini.':'Belum ada produk berstatus Aktif. Periksa status produk di Produk & Menu.')+'</p>';
}
function setPosProductCategory(category){posProductCategory=category;renderPosProducts()}
function kasir(){
 app.innerHTML=note('Kategori menu mengikuti pengaturan Produk & Menu dan juga digunakan di website pemesanan.')+'<div class="pos-layout"><div class="panel"><h2>Pilih menu</h2><div id="pos-category-filters" style="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 14px"></div><div class="products" id="pos-products"></div></div><div class="panel"><h2>Pesanan</h2><div id="cart-lines"></div><p>Total: <b id="cart-total">'+money(0)+'</b></p><label>Sumber pesanan</label><select class="field" id="sale-source"><option value="Website">Website PAOYIN</option><option value="WhatsApp">WhatsApp</option><option value="Datang langsung">Datang langsung</option></select><label>Atas nama customer</label><input class="field" id="sale-customer-name" type="text" maxlength="80" placeholder="Nama customer (boleh dikosongkan)"><label>Email akun PAOYIN customer (opsional untuk poin)</label><input class="field" id="sale-customer-email" type="email" placeholder="isi jika customer punya akun PAOYIN"><label>Metode pembayaran</label><select class="field" id="method"><option>Tunai</option><option>QRIS</option><option>Transfer</option></select><label>Akun penerimaan</label><select class="field" id="sale-account">'+opts(db.accounts)+'</select><button class="btn dark" onclick="checkout()">Simpan penjualan (sudah dibayar)</button><button class="btn" type="button" onclick="saveUnpaidPosOrder()">Simpan pesanan (belum dibayar)</button></div></div><div class="panel" style="margin-top:16px"><h2>Pesanan belum dibayar</h2><div id="unpaid-pos-orders"></div></div><div class="panel" style="margin-top:16px"><h2>Pesanan sudah dibayar</h2><div id="paid-pos-orders"></div></div><dialog id="pos-options-dialog" class="pos-options-dialog"><form id="pos-options-form" onsubmit="savePosOptions(event)"><div class="section-head"><h2 id="pos-options-title">Kustomisasi menu</h2><button class="btn" type="button" onclick="closePosOptions()">Tutup</button></div><p class="muted" id="pos-options-base"></p><div id="pos-options-fields"></div><p>Total item: <b id="pos-options-total"></b></p><div class="actions"><button class="btn dark" type="submit">Tambah ke pesanan</button></div></form></dialog>';
 renderPosProducts();
 renderCart();
 renderUnpaidPosOrders();
 renderPaidPosOrders();
}
let posSelectedProductId=null;
function addCart(pid){
 const p=db.products.find(x=>x.id===pid&&x.active==='Aktif');if(!p)return;
 const groups=Array.isArray(p.variations)?p.variations:[];
 if(!groups.length){addConfiguredPosProduct(p,{});return}
 posSelectedProductId=p.id;
 $('#pos-options-title').textContent=p.name;
 $('#pos-options-base').textContent='Harga dasar '+money(p.price);
 $('#pos-options-fields').innerHTML=groups.map((g,i)=>'<label class="variation-field">'+esc(g.name)+'<select name="pos_variation_'+i+'" required>'+(g.options||[]).map((o,j)=>'<option value="'+esc(o.name)+'" '+(j===0?'selected':'')+'>'+esc(o.name)+(Number(o.price)>0?' (+'+money(o.price)+')':'')+'</option>').join('')+'</select></label>').join('');
 const form=$('#pos-options-form');form.dataset.productId=p.id;
 form.onchange=updatePosOptionsTotal;
 updatePosOptionsTotal();
 $('#pos-options-dialog').showModal();
}
function calculatePosPrice(product,selected){
 let price=Number(product.price)||0;
 (product.variations||[]).forEach(g=>{const choice=(g.options||[]).find(o=>o.name===selected[g.name]);if(choice)price+=Number(choice.price)||0});
 return price;
}
function updatePosOptionsTotal(){
 const p=db.products.find(x=>x.id===posSelectedProductId);if(!p)return;
 const data=new FormData($('#pos-options-form')),selected={};
 (p.variations||[]).forEach((g,i)=>selected[g.name]=data.get('pos_variation_'+i));
 $('#pos-options-total').textContent=money(calculatePosPrice(p,selected));
}
function closePosOptions(){const d=$('#pos-options-dialog');if(d?.open)d.close()}
function savePosOptions(event){
 event.preventDefault();const p=db.products.find(x=>x.id===posSelectedProductId);if(!p)return;
 const data=new FormData(event.currentTarget),selected={};
 (p.variations||[]).forEach((g,i)=>selected[g.name]=data.get('pos_variation_'+i));
 closePosOptions();addConfiguredPosProduct(p,selected);posSelectedProductId=null;
}
function addConfiguredPosProduct(p,options){
 const unitPrice=calculatePosPrice(p,options),lineKey=p.id+JSON.stringify(options);
 const existing=cart.find(x=>(x.lineKey||x.id)===lineKey);
 if(existing)existing.qty++;else cart.push({...p,options,unitPrice,lineKey,qty:1});
 renderCart();
}
function renderCart(){
 if(!$('#cart-lines'))return;
 $('#cart-lines').innerHTML=cart.map(x=>'<div class="pos-cart-row"><div><b>'+esc(x.name)+'</b><small>'+money(x.unitPrice??x.price)+' / item'+(Object.keys(x.options||{}).length?' · '+esc(Object.entries(x.options).map(([k,v])=>k+': '+v).join(', ')):'')+'</small><div class="pos-qty-control"><button class="btn" type="button" onclick="changePosQty(\''+esc(x.lineKey||x.id)+'\',-1)">−</button><input class="field" type="number" min="1" step="1" value="'+x.qty+'" aria-label="Jumlah '+esc(x.name)+'" onchange="setPosQty(\''+esc(x.lineKey||x.id)+'\',this.value)"><button class="btn" type="button" onclick="changePosQty(\''+esc(x.lineKey||x.id)+'\',1)">+</button></div></div><button class="btn" type="button" onclick="removePosCartItem(\''+esc(x.lineKey||x.id)+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></div>').join('')||'Keranjang kosong';
 $('#cart-total').textContent=money(cart.reduce((sum,x)=>sum+(x.unitPrice??x.price)*x.qty,0));
}
function setPosQty(key,value){const x=cart.find(z=>(z.lineKey||z.id)===key);if(!x)return;const qty=Number(value);if(!Number.isInteger(qty)||qty<1)return renderCart();x.qty=qty;renderCart()}
function changePosQty(key,delta){const x=cart.find(z=>(z.lineKey||z.id)===key);if(!x)return;x.qty=Math.max(1,(+x.qty||1)+delta);renderCart()}
function removePosCartItem(key){cart=cart.filter(x=>(x.lineKey||x.id)!==key);renderCart()}

function averageUnitCost(ingredientId){const rows=db.purchases.filter(x=>x.ingredientId===ingredientId&&x.qty>0);const qty=rows.reduce((s,x)=>s+x.qty,0);return qty?rows.reduce((s,x)=>s+x.total,0)/qty:0}
async function loadHppData(){
 hppMap.clear();
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return;
 const {data,error}=await cloud.from('paoyin_hpp').select('product_id,product_name,hpp');
 if(error)throw Error('Data HPP tidak dapat dimuat: '+error.message);
 (data||[]).forEach(x=>hppMap.set(x.product_id,Number(x.hpp)||0));
}
async function pengaturanhpp(){
 try{await loadHppData()}catch(e){app.innerHTML=note('HPP tidak dapat dimuat: '+esc(e.message));return}
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML=note('Akses hanya untuk Owner dan Manager.');return}
 app.innerHTML=note('Isi HPP manual per porsi di halaman ini. Nilai HPP tersimpan terpisah dan tidak dikirim ke akun Kasir/Barista maupun website pelanggan.')+'<section class="panel"><h2>HPP per menu</h2><p class="muted">HPP tidak ditampilkan di Produk & Menu. Perbarui nilai jika biaya per porsi berubah.</p>'+tbl(['Menu','Harga jual','HPP per porsi','Aksi'],db.products.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+money(p.price)+'</td><td><input class="field" type="number" min="0" step="1" id="hpp-value-'+esc(p.id)+'" value="'+(Number(hppMap.get(p.id))||0)+'" style="max-width:150px"></td><td><button class="btn dark" type="button" onclick="saveHpp(\''+esc(p.id)+'\')">Simpan</button></td></tr>'))+'</section>';
}
async function saveHpp(productId){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses hanya untuk Owner dan Manager.');
 const product=db.products.find(p=>p.id===productId),input=document.getElementById('hpp-value-'+productId);if(!product||!input)return;
 const value=Number(input.value);if(!Number.isFinite(value)||value<0)return alert('HPP harus berupa angka nol atau lebih.');
 const button=input.closest('tr')?.querySelector('button');if(button){button.disabled=true;button.textContent='Menyimpan…'}
 let error;try{({error}=await cloud.from('paoyin_hpp').upsert({product_id:product.id,product_name:product.name,hpp:value,updated_at:new Date().toISOString()},{onConflict:'product_id'}))}catch(e){error=e}
 if(error){if(button){button.disabled=false;button.textContent='Simpan'}return alert('HPP gagal disimpan: '+error.message)}
 hppMap.set(product.id,value);if(button){button.disabled=false;button.textContent='Tersimpan'}
}
function manualHppForItem(item){
 const product=db.products.find(p=>p.id===item.id)||db.products.find(p=>String(p.name||'').toLowerCase()===String(item.name||'').toLowerCase());
 return Math.max(0,Number(hppMap.get(product?.id||item.id))||0);
}
function calculateSaleConsumption(items){
 let cogs=0;
 for(const item of items||[]){
  const qty=Number(item.qty)||0;if(qty<=0)throw Error('Jumlah menu tidak valid.');
  const hpp=manualHppForItem(item);
  cogs+=hpp*qty;
 }
 return {needs:[],cogs,missingRecipes:[]};
}
function applySaleConsumption(sale,consumption){
 sale.cogs=Number(consumption.cogs)||0;

}
function saleHppTotal(sale){
 return (sale?.items||[]).reduce((sum,item)=>sum+manualHppForItem(item)*(Number(item.qty)||0),0);
}
function posSaleItems(){return cart.map(x=>({id:x.id,name:x.name,price:x.unitPrice??x.price,basePrice:x.price,qty:x.qty,options:{...(x.options||{})},variantLabel:Object.entries(x.options||{}).map(([k,v])=>k+': '+v).join(', ')}))}
function saveUnpaidPosOrder(){
 if(!cart.length)return alert('Keranjang kosong');
 const items=posSaleItems(),total=cart.reduce((sum,x)=>sum+(x.unitPrice??x.price)*x.qty,0);
 db.orders=db.orders||[];
 if(editingUnpaidOrderId){
  const order=db.orders.find(x=>x.id===editingUnpaidOrderId);
  if(!order||order.paymentStatus==='Lunas'||order.status==='Dibatalkan'){editingUnpaidOrderId=null;cart=[];return alert('Pesanan tidak bisa diedit karena sudah dibayar atau dibatalkan.');}
  order.items=items;order.total=total;order.source=$('#sale-source').value;order.customerName=String($('#sale-customer-name')?.value||'').trim();order.customerEmail=String($('#sale-customer-email')?.value||'').trim();order.updatedAt=new Date().toISOString();
  editingUnpaidOrderId=null;cart=[];save();alert('Perubahan pesanan berhasil disimpan.');page('kasir');return;
 }
 const order={id:id(),date:today(),timestamp:new Date().toISOString(),items,total,source:$('#sale-source').value,customerName:String($('#sale-customer-name')?.value||'').trim(),customerEmail:String($('#sale-customer-email')?.value||'').trim(),status:'Pesanan Baru',paymentStatus:'Belum dibayar',saleId:id()};
 db.orders.push(order);cart=[];save();alert('Pesanan tersimpan sebagai belum dibayar. Belum masuk penjualan atau kas.');page('kasir');
}
function editUnpaidPosOrder(orderId){
 const order=(db.orders||[]).find(x=>x.id===orderId);
 if(!order||order.paymentStatus==='Lunas'||order.status==='Dibatalkan')return alert('Pesanan ini tidak bisa diedit.');
 editingUnpaidOrderId=order.id;
 cart=(order.items||[]).map(item=>{const product=db.products.find(p=>p.id===item.id);const options={...(item.options||{})};return {...(product||{}),id:item.id,name:item.name,price:Number(item.basePrice??item.price)||0,unitPrice:Number(item.price)||0,options,qty:Math.max(1,Number(item.qty)||1),lineKey:item.id+JSON.stringify(options)};});
 const source=$('#sale-source');if(source)source.value=order.source||'Website';
 const customer=$('#sale-customer-name');if(customer)customer.value=order.customerName||'';const email=$('#sale-customer-email');if(email)email.value=order.customerEmail||'';
 renderCart();
 const saveButton=[...document.querySelectorAll('button')].find(b=>b.getAttribute('onclick')==='saveUnpaidPosOrder()');
 if(saveButton)saveButton.textContent='Simpan perubahan pesanan';
 document.querySelector('#cart-lines')?.scrollIntoView({behavior:'smooth',block:'center'});
}
function cashierIconAction(icon,label,handler,variant=''){
 const paths={
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  print:'<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/><path d="M18 12h.01"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  cancel:'<path d="m6 6 12 12M18 6 6 18"/>',
  manage:'<path d="M3 7h18M5 7l1 13h12l1-13M9 7V4h6v3"/><path d="M10 11v5M14 11v5"/>'
 };
 return '<button class="btn cashier-icon-btn '+variant+'" type="button" aria-label="'+label+'" title="'+label+'" onclick="'+handler+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[icon]||paths.edit)+'</svg></button>';
}
function printPosOrder(orderId){
 const order=(db.orders||[]).find(x=>x.id===orderId);
 if(!order)return alert('Pesanan tidak ditemukan.');
 const paid=order.paymentStatus==='Lunas';
 const items=(order.items||[]);
 const lines=items.map(i=>{
  const qty=Math.max(0,Number(i.qty)||0),price=Math.max(0,Number(i.price)||0);
  return '<tr><td class="item"><strong>'+esc(i.name)+'</strong>'+(i.variantLabel?'<small>'+esc(i.variantLabel)+'</small>':'')+'<small>'+qty+' × '+money(price)+'</small></td><td class="amount">'+money(price*qty)+'</td></tr>';
 }).join('');
 const w=window.open('','_blank','width=440,height=760');
 if(!w)return alert('Jendela cetak diblokir browser. Izinkan pop-up untuk mencetak nota.');
 const logoUrl=new URL('assets/paoyin-logo.jpg?v=receipt-logo-print-20261221',window.location.href).href;
 const receiptId=JSON.stringify(String(order.id));
 const dateText=order.date?new Date(order.date+'T00:00:00').toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}):'-';
 w.document.write('<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nota PAOYIN</title><style>'+
 '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:12px/1.5 Arial,Helvetica,sans-serif;color:#191916;width:340px;max-width:100%;margin:16px auto;background:#fff}.brand{background:#FCDE0C;padding:12px 14px;display:flex;align-items:center;justify-content:center;gap:11px;text-align:left;border-bottom:2px solid #191916}.brand img{display:block;flex:0 0 auto;width:48px;height:48px;object-fit:contain;margin:0}.brand-copy{display:flex;flex-direction:column;align-items:flex-start;gap:2px}.brand h1{font-size:23px;letter-spacing:1.5px;margin:0;font-weight:900;line-height:1}.brand p{display:block;font-size:9px;letter-spacing:1.4px;font-weight:700;margin:2px 0 0}.paper{padding:15px 15px 17px;border:1px solid #191916;border-top:0}.heading{text-align:center;font-weight:800;font-size:13px;margin:0 0 13px}.meta{display:flex;justify-content:space-between;gap:8px;margin:4px 0;color:#454545;font-size:10px}.meta span:last-child{text-align:right;overflow-wrap:anywhere;font-weight:600}.rule{border:0;border-top:1px dashed #999;margin:11px 0}.status{background:#fff;border:2px solid #191916;text-align:center;font-weight:900;letter-spacing:1.2px;padding:8px;margin:13px 0 13px;font-size:12px}.source{font-size:10px;color:#555;margin:0 0 8px}table{width:100%;border-collapse:collapse}td{padding:9px 0;border-bottom:1px dashed #c8c8c8;vertical-align:top}.item{padding-right:10px}.item strong{display:block;font-size:12px;line-height:1.35}.item small{display:block;color:#555;font-size:10px;line-height:1.45}.amount{text-align:right;white-space:nowrap;font-weight:800;font-size:11px}.total{display:flex;justify-content:space-between;align-items:center;margin-top:15px;padding:11px 10px;background:#FCDE0C;border:2px solid #191916;font-weight:900}.total span{font-size:12px;letter-spacing:.5px}.total strong{font-size:19px}.thanks{text-align:center;margin:16px 0 3px;font-weight:800;font-size:12px}.footer{text-align:center;font-size:9px;color:#666;margin:0}.actions{display:flex;gap:8px;margin-top:16px}.actions button{flex:1;border:0;border-radius:7px;padding:10px;background:#191916;color:#FCDE0C;font-weight:bold;font-size:12px}.actions .whatsapp-share-btn{display:flex;align-items:center;justify-content:center;gap:6px;background:#25D366;color:#fff}.actions .whatsapp-share-btn svg{display:block;flex:0 0 19px}.actions .close{background:#eee;color:#191916}@page{size:80mm auto;margin:4mm}@media print{body{width:72mm;margin:0 auto}.brand{border-radius:0}.paper{border-radius:0}.actions{display:none}}'+
 '</style></head><body><header class="brand"><img src="'+logoUrl+'" alt="Logo PAOYIN"><div class="brand-copy"><h1>PAOYIN</h1><p>KEDAI KOPI</p></div></header><main class="paper"><p class="heading">Terima kasih sudah memilih PAOYIN</p><div class="meta"><span>No. Pesanan</span><span>'+esc(order.id)+'</span></div><div class="meta"><span>Tanggal</span><span>'+esc(dateText)+'</span></div><div class="meta"><span>Atas nama</span><span>'+esc(order.customerName||'Customer umum')+'</span></div><div class="meta"><span>Sumber</span><span>'+esc(order.source||'Kasir')+'</span></div><div class="status">'+(paid?'LUNAS':'BELUM DIBAYAR')+'</div><table><tbody>'+lines+'</tbody></table><div class="total"><span>TOTAL</span><strong>'+money(order.total)+'</strong></div><p class="thanks">Sampai jumpa lagi, Paople!</p><p class="footer">Terima kasih telah mendukung Kedai PAOYIN.</p><div class="actions"><button class="whatsapp-share-btn" onclick="shareReceiptWhatsApp()" aria-label="Bagikan nota melalui WhatsApp" title="Bagikan nota melalui WhatsApp"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" focusable="false" fill="currentColor"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.1 0C5.55 0 .22 5.33.22 11.9c0 2.1.55 4.15 1.6 5.96L.12 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.44h.01c6.55 0 11.88-5.33 11.89-11.89a11.8 11.8 0 0 0-3.48-8.42ZM12.1 21.77a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.65-.24-.38a9.86 9.86 0 1 1 8.38 4.64Zm5.42-7.39c-.3-.15-1.77-.87-2.05-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.5 1.69.64.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z"/></svg><span>Bagikan WhatsApp</span></button><button onclick="saveReceiptJpg()">Simpan JPG</button><button onclick="window.print()">Cetak</button><button class="close" onclick="window.close()">Tutup</button></div></main><script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script><script>async function makeReceiptFile(){const actions=document.querySelector(".actions");actions.style.display="none";try{if(!window.html2canvas)throw new Error("Fitur JPG belum termuat. Coba muat ulang nota.");const canvas=await html2canvas(document.body,{backgroundColor:"#ffffff",scale:3,useCORS:true});return await new Promise(resolve=>canvas.toBlob(blob=>resolve(blob),"image/jpeg",0.94));}finally{actions.style.display="flex";}}async function saveReceiptJpg(){try{const blob=await makeReceiptFile();if(!blob)throw new Error("Gagal membuat gambar nota.");const a=document.createElement("a");a.download="Nota-PAOYIN-"+'+receiptId+'+".jpg";a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);}catch(e){alert(e.message||"Gagal membuat JPG.");}}async function shareReceiptWhatsApp(){try{const blob=await makeReceiptFile();if(!blob)throw new Error("Gagal membuat gambar nota.");const file=new File([blob],"Nota-PAOYIN-"+'+receiptId+'+".jpg",{type:"image/jpeg"});if(navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){await navigator.share({files:[file],title:"Nota PAOYIN",text:"Terima kasih sudah berbelanja di Kedai PAOYIN."});}else{await saveReceiptJpg();alert("Perangkat ini belum mendukung berbagi gambar langsung. JPG sudah diunduh, silakan lampirkan ke WhatsApp.");}}catch(e){if(e.name!=="AbortError")alert(e.message||"Gagal membagikan nota.");}}</script></body></html>');
 w.document.close();
 w.focus();
}
function renderUnpaidPosOrders(){
 const target=$('#unpaid-pos-orders');if(!target)return;
 const open=(db.orders||[]).filter(x=>x.paymentStatus!=='Lunas'&&x.status!=='Dibatalkan');
 target.innerHTML=open.length?tbl(['Tanggal','Sumber','Atas nama','Item','Total','Status','Aksi'],open.slice().reverse().map(o=>'<tr><td>'+esc(o.date)+'</td><td>'+esc(o.source)+'</td><td>'+esc(o.customerName||'-')+'</td><td>'+o.items.map(i=>esc(i.name)+' × '+Number(i.qty||0)).join('<br>')+'</td><td>'+money(o.total)+'</td><td>'+esc(o.paymentStatus)+'</td><td>'+cashierIconAction('print','Cetak nota',"printPosOrder('"+o.id+"')")+cashierIconAction('edit','Edit pesanan',"editUnpaidPosOrder('"+o.id+"')")+cashierIconAction('check','Konfirmasi pembayaran',"confirmPosOrderPayment('"+o.id+"')",'dark')+cashierIconAction('cancel','Batalkan pesanan',"cancelPosOrder('"+o.id+"')",'danger')+'</td></tr>')):note('Tidak ada pesanan belum dibayar.');
}
function editPaidPosOrder(orderId){
 const order=(db.orders||[]).find(x=>x.id===orderId);
 if(!order||order.paymentStatus!=='Lunas'||order.status==='Dibatalkan')return alert('Pesanan lunas tidak ditemukan.');
 const sale=db.sales.find(x=>x.id===(order.saleId||''));
 if(!sale)return alert('Data penjualan terkait tidak ditemukan. Edit dibatalkan agar kas dan stok tetap akurat.');
 const before=JSON.stringify(sale);
 editSale(sale.id);
 if(JSON.stringify(sale)===before)return;
 Object.assign(order,{date:sale.date,customerName:sale.customerName||'',items:(sale.items||[]).map(i=>({...i})),total:sale.total,source:sale.source||order.source,method:sale.method,accountId:sale.accountId,updatedAt:new Date().toISOString()});
 save();
 page('kasir');
}
async function renderPaidPosOrders(){
 const target=$('#paid-pos-orders');if(!target)return;
 db.orders=db.orders||[];
 let changed=false;
 (db.sales||[]).filter(s=>!s.refunded).forEach(s=>{
  if(!db.orders.some(o=>o.saleId===s.id)){
   db.orders.push({id:id(),saleId:s.id,date:s.date,timestamp:s.timestamp,items:(s.items||[]).map(i=>({...i})),total:s.total,source:s.source||(s.onlineOrderId?'Website':'Kasir'),customerName:s.customerName||'',status:'Dibayar',paymentStatus:'Lunas',method:s.method,accountId:s.accountId,paidAt:s.timestamp});
   changed=true;
  }
 });
 if(changed)save();
 const paid=db.orders.filter(x=>x.paymentStatus==='Lunas'&&x.status!=='Dibatalkan'&&isCountableSale(db.sales.find(s=>s.id===(x.saleId||''))));
 const localRows=paid.slice().sort((a,b)=>new Date(b.timestamp||b.date||0)-new Date(a.timestamp||a.date||0)).map(o=>{
  const sale=db.sales.find(s=>s.id===(o.saleId||''));
  const itemText=(o.items||[]).map(i=>esc(i.name)+(i.variantLabel?' <small class="muted">('+esc(i.variantLabel)+')</small>':'')+' × '+Number(i.qty||0)).join('<br>');
  return '<tr><td>'+esc(o.date||'-')+'</td><td>'+esc(o.source||'Kasir')+'</td><td>'+esc(o.customerName||sale?.customerName||'-')+'</td><td>'+itemText+'</td><td><b>'+money(o.total)+'</b></td><td>'+esc(o.method||sale?.method||'-')+'</td><td>'+esc(o.saleId||o.id||'-')+'</td><td><div class="actions">'+cashierIconAction('edit','Edit pesanan',"editPaidPosOrder('"+o.id+"')")+cashierIconAction('print','Cetak nota',"printPosOrder('"+o.id+"')")+'</div></td></tr>';
 });
 target.innerHTML=tbl(['Tanggal','Sumber','Atas nama','Item','Total','Metode','No. transaksi','Aksi'],localRows);
 if(!cloudReady||!cloud)return;
 const {data,error}=await cloud.from('paoyin_online_orders').select('*').eq('payment_status','Lunas').eq('status','Selesai').order('created_at',{ascending:false}).limit(100);
 if(error){target.insertAdjacentHTML('beforeend',note('Pesanan website lunas belum dapat dimuat: '+esc(error.message)));return}
 const online=(data||[]).filter(o=>!o.recorded_sale_id);
 if(!online.length)return;
 const rows=online.map(o=>{
  const items=(o.items||[]).map(i=>esc(i.name)+' × '+Number(i.quantity||0)+(i.variantLabel?' <small class="muted">('+esc(i.variantLabel)+')</small>':'')).join('<br>');
  return '<tr><td>'+esc(o.created_at?new Date(o.created_at).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta'}):'-')+'</td><td>Website</td><td>'+esc(o.customer_name||'-')+'</td><td>'+items+'</td><td><b>'+money(Number(o.total)||0)+'</b></td><td>'+esc(o.payment_method||'-')+'</td><td>'+esc(o.order_code||o.id)+'</td><td><div class="actions">'+cashierIconAction('edit','Edit pesanan',"editOnlinePaidOrder('"+o.id+"')")+cashierIconAction('print','Cetak nota',"printOnlinePaidOrderReceipt('"+o.id+"')")+cashierIconAction('manage','Kelola pesanan',"page('pesanan')")+'</div></td></tr>';
 });
 target.insertAdjacentHTML('beforeend','<h3>Pesanan website yang sudah lunas</h3>'+tbl(['Tanggal','Sumber','Atas nama','Item','Total','Metode','Kode pesanan','Aksi'],rows));
}
async function editOnlinePaidOrder(orderId){
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap.');
 if(!['owner','manager','operational','cashier'].includes(cloudMember?.role))return alert('Akun ini tidak memiliki izin mengedit pesanan.');
 const {data:o,error}=await cloud.from('paoyin_online_orders').select('*').eq('id',orderId).eq('payment_status','Lunas').is('recorded_sale_id',null).single();
 if(error||!o)return alert('Pesanan tidak ditemukan, belum lunas, atau sudah dicatat ke penjualan. Perbarui melalui transaksi terkait.');
 const ask=(label,value)=>{const v=prompt(label,value??'');return v===null?null:v.trim()};
 const customerName=ask('Nama customer',o.customer_name||'');if(customerName===null)return;
 const items=[];
 for(const old of (o.items||[])){
  const qtyText=ask('Jumlah '+old.name+' (isi 0 untuk menghapus)',String(old.quantity??1));if(qtyText===null)return;
  const qty=Number(qtyText);if(!Number.isInteger(qty)||qty<0)return alert('Jumlah menu tidak valid.');
  if(qty>0)items.push({...old,quantity:qty});
 }
 while(true){
  const name=ask('Tambahkan menu? Ketik nama menu persis, atau kosong untuk selesai','');if(name===null)return;if(!name)break;
  const p=db.products.find(x=>x.active==='Aktif'&&x.name.toLowerCase()===name.toLowerCase());
  if(!p)return alert('Menu aktif tidak ditemukan di Produk & Menu.');
  if(items.some(x=>x.product_id===p.id))return alert('Menu tersebut sudah ada dalam pesanan.');
  const qty=Number(ask('Jumlah '+p.name,'1'));if(!Number.isInteger(qty)||qty<1)return alert('Jumlah harus bilangan bulat minimal 1.');
  items.push({product_id:p.id,name:p.name,price:Number(p.price)||0,quantity:qty,options:{},variantLabel:''});
 }
 if(!items.length)return alert('Pesanan harus memiliki minimal satu menu.');
 const calculated=items.reduce((sum,x)=>sum+(Number(x.price)||0)*(Number(x.quantity)||0),0);
 const total=Number(ask('Total akhir pesanan (Rp)',String(calculated)));if(!Number.isFinite(total)||total<0)return alert('Total pesanan tidak valid.');
 if(!confirm('Simpan perubahan pesanan lunas ini? Pastikan total sesuai pembayaran yang sudah diterima. Total baru: '+money(total)))return;
 const {data,error:saveError}=await cloud.from('paoyin_online_orders').update({customer_name:customerName,items,total,updated_at:new Date().toISOString()}).eq('id',orderId).eq('payment_status','Lunas').is('recorded_sale_id',null).select('id').maybeSingle();
 if(saveError)return alert('Gagal menyimpan perubahan pesanan: '+saveError.message);
 if(!data)return alert('Pesanan berubah atau sudah tercatat di penjualan. Muat ulang daftar Kasir.');
 alert('Pesanan website berhasil diperbarui.');await renderPaidPosOrders();
}
function printOnlinePaidOrderReceipt(orderId){
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap.');
 cloud.from('paoyin_online_orders').select('*').eq('id',orderId).eq('payment_status','Lunas').single().then(({data:o,error})=>{
  if(error||!o)return alert('Pesanan website tidak ditemukan atau belum lunas.');
  const temp={id:o.order_code||o.id,date:new Date(o.created_at).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}),timestamp:o.created_at,customerName:o.customer_name||'',source:'Website',items:(o.items||[]).map(i=>({id:i.product_id,name:i.name,price:Number(i.price)||0,qty:Number(i.quantity)||0,variantLabel:i.variantLabel||''})),total:Number(o.total)||0,source:'Website',paymentStatus:'Lunas',method:o.payment_method||'QRIS'};
  db.orders=db.orders||[];db.orders.push(temp);
  try{printPosOrder(temp.id)}finally{db.orders=db.orders.filter(x=>x!==temp)}
 });
}

async function confirmPosOrderPayment(orderId){
 if(window.__paoyinPosPaymentBusy)return;
 window.__paoyinPosPaymentBusy=true;
 try{
 const order=(db.orders||[]).find(x=>x.id===orderId);if(!order||order.paymentStatus==='Lunas'||order.status==='Dibatalkan')return alert('Pesanan tidak ditemukan, sudah dibayar, atau sudah dibatalkan.');
 const method=prompt('Metode pembayaran: Tunai / QRIS / Transfer','QRIS');if(method===null)return;
 if(!['Tunai','QRIS','Transfer'].includes(method.trim()))return alert('Metode pembayaran tidak valid.');
 const accountName=prompt('Nama akun penerimaan',db.accounts.find(x=>x.id===($('#sale-account')?.value||'cash'))?.name||db.accounts[0]?.name||'Kas Kedai');if(accountName===null)return;
 const account=db.accounts.find(x=>x.name.toLowerCase()===accountName.trim().toLowerCase());if(!account)return alert('Akun penerimaan tidak ditemukan.');
 const activeShift=db.shifts.find(x=>x.status==='Berjalan');
 if(activeShift&&account.id!==activeShift.accountId)return alert('Akun penerimaan harus sama dengan akun shift yang sedang berjalan ('+(db.accounts.find(x=>x.id===activeShift.accountId)?.name||'akun shift')+'). Pesanan belum ditandai lunas.');
 const saleId=order.saleId||id(),existingSale=db.sales.find(x=>x.id===saleId);
 if(existingSale){
  if(!db.ledger.some(x=>x.reference===saleId&&x.source?.startsWith('Penjualan')))db.ledger.push({id:id(),date:existingSale.date,accountId:existingSale.accountId,direction:'in',amount:existingSale.total,source:'Penjualan '+existingSale.source,reference:saleId});
  order.paymentStatus='Lunas';order.status='Dibayar';order.paidAt=existingSale.timestamp;order.saleId=saleId;order.method=existingSale.method;order.accountId=existingSale.accountId;save();return alert('Transaksi sebelumnya sudah tercatat. Pesanan diselaraskan tanpa membuat penjualan atau poin ganda.');
 }
 let consumption;try{consumption=calculateSaleConsumption(order.items||[])}catch(e){return alert(e.message||'Stok belum mencukupi.')}
 const sale={id:saleId,date:today(),timestamp:new Date().toISOString(),customerName:order.customerName||'',shiftId:db.shifts.find(x=>x.status==='Berjalan')?.id||null,items:order.items,total:order.total,cogs:consumption.cogs,source:order.source,method:method.trim(),accountId:account.id,orderId:order.id,customerEmail:order.customerEmail||''};
 if(order.customerEmail){if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap. Pesanan belum ditandai lunas.');const {error}=await cloud.rpc('paoyin_award_cashier_points',{p_customer_email:order.customerEmail,p_sale_id:sale.id,p_items:sale.items});if(error)return alert('Pembayaran belum dicatat: poin customer gagal diproses. '+error.message);}
 applySaleConsumption(sale,consumption);
 db.sales.push(sale);db.ledger.push({id:id(),date:sale.date,accountId:account.id,direction:'in',amount:sale.total,source:'Penjualan '+sale.source,reference:sale.id});
 order.paymentStatus='Lunas';order.status='Dibayar';order.paidAt=sale.timestamp;order.saleId=sale.id;order.method=sale.method;order.accountId=account.id;save();alert('Pembayaran dikonfirmasi. Penjualan, HPP, pemakaian stok, dan uang masuk sudah dicatat.');page('kasir');
 }finally{window.__paoyinPosPaymentBusy=false}
}
function cancelPosOrder(orderId){const order=(db.orders||[]).find(x=>x.id===orderId);if(!order)return;if(!confirm('Batalkan pesanan ini? Pesanan batal tidak masuk penjualan.'))return;order.status='Dibatalkan';order.cancelledAt=new Date().toISOString();save();page('kasir')}
async function checkout(){
 if(window.__paoyinCheckoutBusy)return;
 if(!cart.length)return alert('Keranjang kosong');
 window.__paoyinCheckoutBusy=true;
 try{
  const customerName=String($('#sale-customer-name')?.value||'').trim();const customerEmail=String($('#sale-customer-email')?.value||'').trim();
  const activeShift=db.shifts.find(x=>x.status==='Berjalan');
  const selectedAccountId=$('#sale-account').value;
  if(activeShift&&selectedAccountId!==activeShift.accountId)throw Error('Akun penerimaan harus sama dengan akun shift yang sedang berjalan ('+(db.accounts.find(x=>x.id===activeShift.accountId)?.name||'akun shift')+').');
  const items=posSaleItems(),consumption=calculateSaleConsumption(items);
  const sale={id:id(),date:today(),timestamp:new Date().toISOString(),customerName,shiftId:activeShift?.id||null,items,total:cart.reduce((s,x)=>s+(x.unitPrice??x.price)*x.qty,0),cogs:consumption.cogs,source:$('#sale-source').value,method:$('#method').value,accountId:$('#sale-account').value,customerEmail};
  if(customerEmail){
   if(!cloudReady||!cloud)throw Error('Koneksi PAOYIN belum siap. Transaksi belum dicatat.');
   const {error:pointError}=await cloud.rpc('paoyin_award_cashier_points',{p_customer_email:customerEmail,p_sale_id:sale.id,p_items:sale.items});
   if(pointError)throw Error('Transaksi belum disimpan: akun customer tidak valid atau poin gagal dicatat. '+pointError.message);
  }
  if(db.sales.some(x=>x.id===sale.id))throw Error('Nomor transaksi sudah tercatat. Muat ulang kasir sebelum mencoba lagi.');
  applySaleConsumption(sale,consumption);
  db.sales.push(sale);db.ledger.push({id:id(),date:sale.date,accountId:sale.accountId,direction:'in',amount:sale.total,source:'Penjualan '+sale.source,reference:sale.id});
  cart=[];save();alert((customerEmail?'Penjualan dicatat dan poin customer berhasil ditambahkan.':'Penjualan berhasil dicatat. Poin tidak ditambahkan karena email akun customer tidak diisi.')+' HPP dihitung dari nominal manual tiap menu.');page('dashboard');
 }catch(e){alert(e.message||'Penjualan belum berhasil dicatat.')}
 finally{window.__paoyinCheckoutBusy=false}
}
function resep(){
 app.innerHTML=note('Atur kebutuhan bahan untuk satu porsi menu. Pastikan satuan resep sama dengan satuan stok bahan baku.');
 form('Tambah komposisi resep',[
  sel('Produk/menu','productId',opts(db.products)),
  sel('Bahan baku','ingredientId',opts(db.ingredients)),
  field('Jumlah bahan untuk 1 porsi','qty','number','min="0.001" step="0.001" required')
 ],d=>{
  const p=db.products.find(x=>x.id===d.get('productId'));
  const it=db.ingredients.find(x=>x.id===d.get('ingredientId'));
  const q=+d.get('qty');
  if(!p||!it||q<=0) throw Error('Pilih produk, bahan, dan jumlah yang benar.');
  if(db.recipes.some(x=>x.productId===p.id&&x.ingredientId===it.id)) throw Error('Bahan ini sudah ada di resep produk tersebut.');
  db.recipes.push({id:id(),productId:p.id,productName:p.name,ingredientId:it.id,ingredientName:it.name,unit:it.unit,qty:q});
 });
 app.innerHTML+='<h2>Komposisi resep</h2>'+tbl(['Menu','Bahan baku','Kebutuhan per porsi','Aksi'],db.recipes.map(x=>'<tr><td>'+esc(x.productName)+'</td><td>'+esc(x.ingredientName)+'</td><td>'+x.qty+' '+esc(x.unit)+rowActions('resep',x.id)+'</tr>'));
}
function monthBounds(month){
 const [year,number]=month.split('-').map(Number);
 const last=new Date(Date.UTC(year,number,0)).getUTCDate();
 return {from:month+'-01',to:month+'-'+String(last).padStart(2,'0')};
}
function buildMonthlyReport(month){
 const {from,to}=monthBounds(month),inRange=x=>String(x.date||'')>=from&&String(x.date||'')<=to;
 const sales=(db.sales||[]).filter(x=>inRange(x)&&isCountableSale(x));
 const expenses=(db.expenses||[]).filter(inRange);
 const refunds=(db.refunds||[]).filter(inRange);
 const saleTotal=sales.reduce((a,x)=>a+(+x.total||0),0);
 const cogs=sales.reduce((a,x)=>a+saleHppTotal(x),0);
 const expenseTotal=expenses.reduce((a,x)=>a+(+x.amount||0),0);
 const salaryRows=expenses.filter(x=>String(x.category||'').toLowerCase().includes('gaji'));
 const salary=salaryRows.reduce((a,x)=>a+(+x.amount||0),0);
 const personalRows=expenses.filter(x=>x.fundType==='personal_due');
 const personalPaid=expenses.filter(x=>x.fundType==='personal_due'||x.fundType==='capital').reduce((a,x)=>a+(+x.amount||0),0);
 const businessPaid=expenses.filter(x=>x.fundType==='business').reduce((a,x)=>a+(+x.amount||0),0);
 const ownerCapitalPaid=expenses.filter(x=>x.fundType==='capital').reduce((a,x)=>a+(+x.amount||0),0);
 const cups=sales.reduce((a,x)=>a+(x.items||[]).reduce((n,i)=>n+(+i.qty||0),0),0);
 const ledger=(db.ledger||[]).filter(inRange);
 const cashIn=ledger.filter(x=>x.direction==='in').reduce((a,x)=>a+(+x.amount||0),0);
 const cashOut=ledger.filter(x=>x.direction==='out').reduce((a,x)=>a+(+x.amount||0),0);
 const personalIds=new Set(personalRows.map(x=>x.id));
 const personalDue=(db.funding||[]).filter(x=>x.type==='Utang penggantian'&&personalIds.has(x.expenseId)).reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
 const salaryIds=new Set(salaryRows.map(x=>x.id));
 const salaryBusinessDue=(db.expenseDues||[]).filter(x=>salaryIds.has(x.expenseId)).reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
 const salaryPersonalDue=(db.funding||[]).filter(x=>x.type==='Utang penggantian'&&salaryIds.has(x.expenseId)).reduce((a,x)=>a+Math.max(0,(+x.amount||0)-(+x.paidAmount||0)),0);
 const refunded=refunds.reduce((a,x)=>a+(+x.amount||0),0);
 return {month,from,to,sales:sales.length,cups,saleTotal,cogs,expenseTotal,salary,personalPaid,businessPaid,ownerCapitalPaid,personalDue,salaryDue:salaryBusinessDue+salaryPersonalDue,refunds:refunded,cashIn,cashOut,gross:saleTotal-cogs,net:saleTotal-cogs-expenseTotal};
}
function ensureMonthlyReports(){
 db.monthlyReports=Array.isArray(db.monthlyReports)?db.monthlyReports:[];
 const currentMonth=today().slice(0,7),lastMonth=new Date(Date.UTC(Number(currentMonth.slice(0,4)),Number(currentMonth.slice(5,7))-1,1));
 lastMonth.setUTCMonth(lastMonth.getUTCMonth()-1);
 const endMonth=lastMonth.toISOString().slice(0,7);
 const dates=[...(db.sales||[]),...(db.expenses||[]),...(db.ledger||[]),...(db.refunds||[])].map(x=>String(x.date||'').slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x)&&x<=endMonth).sort();
 if(!dates.length)return;
 const first=dates[0],cursor=new Date(Date.UTC(Number(first.slice(0,4)),Number(first.slice(5,7))-1,1));
 let changed=false;
 while(cursor.toISOString().slice(0,7)<=endMonth){
  const month=cursor.toISOString().slice(0,7),report=buildMonthlyReport(month);
  const existing=db.monthlyReports.find(x=>x.month===month);
  if(!existing||JSON.stringify(existing.data)!==JSON.stringify(report)){
   if(existing){existing.data=report;existing.updatedAt=new Date().toISOString()}
   else db.monthlyReports.push({id:id(),month,data:report,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
   changed=true;
  }
  cursor.setUTCMonth(cursor.getUTCMonth()+1);
 }
 if(changed){db.monthlyReports.sort((a,b)=>b.month.localeCompare(a.month));save()}
}
function monthlyReportRows(month){
 const {from,to}=monthBounds(month),inRange=x=>String(x.date||'')>=from&&String(x.date||'')<=to,rows=[];
 (db.sales||[]).filter(x=>inRange(x)&&isCountableSale(x)).forEach(x=>rows.push({Jenis:'Penjualan',Tanggal:x.date,Keterangan:x.orderCode||x.id,Nominal:+x.total||0,Status:'Selesai'}));
 (db.expenses||[]).filter(inRange).forEach(x=>rows.push({Jenis:'Pengeluaran',Tanggal:x.date,Keterangan:(x.category||'')+' · '+(x.memo||'')+' · dibayar oleh '+(x.payerName||'-'),Nominal:+x.amount||0,Sumber:x.fundType==='personal_due'?'Uang pribadi — perlu diganti':x.fundType==='capital'?'Pemilik menanggung sebagai modal':'Kas/rekening usaha'}));
 (db.refunds||[]).filter(inRange).forEach(x=>rows.push({Jenis:'Refund',Tanggal:x.date,Keterangan:x.saleId||x.id,Nominal:+x.amount||0,Status:'Dikembalikan'}));
 return rows;
}
function createPaoyinPdfFile(lines,filename){
 const clean=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[–—−]/g,'-').replace(/[•·]/g,'-').replace(/×/g,'x').replace(/[^\x20-\x7E]/g,'?');
 const wrap=(value,max=88)=>{const words=clean(value).split(/\s+/),out=[];let line='';for(const word of words){if(!word)continue;if(line&&line.length+word.length+1>max){out.push(line);line=word;}else line+=(line?' ':'')+word;}if(line||!out.length)out.push(line);return out;};
 const expanded=lines.flatMap(x=>wrap(x)),chunks=[];for(let i=0;i<expanded.length;i+=48)chunks.push(expanded.slice(i,i+48));if(!chunks.length)chunks.push(['PAOYIN']);
 const objects=[],add=o=>(objects.push(o),objects.length),catalogId=add(''),pagesId=add(''),fontId=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),pageIds=[];
 chunks.forEach(chunk=>{
  const content=['BT','/F1 10 Tf','50 790 Td','14 TL',...chunk.flatMap((line,i)=>[i?'T*':'','('+line.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')+') Tj']).filter(Boolean),'ET'].join('\n');
  const streamId=add('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
  pageIds.push(add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 '+fontId+' 0 R >> >> /Contents '+streamId+' 0 R >>'));
 });
 objects[catalogId-1]='<< /Type /Catalog /Pages '+pagesId+' 0 R >>';
 objects[pagesId-1]='<< /Type /Pages /Kids ['+pageIds.map(x=>x+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>';
 let pdf='%PDF-1.4\n',offsets=[0];
 objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
 const xref=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
 for(let i=1;i<offsets.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';
 pdf+='trailer\n<< /Size '+(objects.length+1)+' /Root '+catalogId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
 return new File([pdf],filename,{type:'application/pdf'});
}
function downloadPaoyinPdf(file){
 const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.style.display='none';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function monthlyReportPdfFile(month){
 const d=buildMonthlyReport(month),details=monthlyReportRows(month);
 const lines=['PAOYIN - REKAP BULANAN','Periode: '+month,'','RINGKASAN',
  'Penjualan: '+money(d.saleTotal),'Jumlah transaksi: '+d.sales,'Cup terjual: '+d.cups,
  'HPP bahan terjual: '+money(d.cogs),'Laba kotor: '+money(d.gross),
  'Pengeluaran keseluruhan: '+money(d.expenseTotal),'Gaji barista: '+money(d.salary),
  'Dibayar dari uang pribadi: '+money(d.personalPaid),'Utang penggantian pribadi belum lunas: '+money(d.personalDue),
  'Gaji belum dibayar: '+money(d.salaryDue),'Refund tercatat: '+money(d.refunds),
  'Laba/rugi sementara: '+money(d.net),'Kas masuk: '+money(d.cashIn),'Kas keluar: '+money(d.cashOut),'','RINCIAN TRANSAKSI'];
 details.forEach((x,i)=>{lines.push((i+1)+'. '+(x.Jenis||'-')+' | '+(x.Tanggal||'-')+' | '+money(x.Nominal||0));if(x.Keterangan)lines.push('   Keterangan: '+x.Keterangan);if(x.Sumber)lines.push('   Sumber: '+x.Sumber);if(x.Status)lines.push('   Status: '+x.Status);});
 return createPaoyinPdfFile(lines,'Rekap-PAOYIN-'+month+'.pdf');
}
function downloadMonthlyReport(month){
 if(!month)return alert('Pilih bulan laporan terlebih dahulu.');
 try{downloadPaoyinPdf(monthlyReportPdfFile(month));}
 catch(e){alert('Gagal membuat PDF: '+(e.message||'kesalahan tidak diketahui'));}
}
function monthlyReportHtml(month){
 const d=buildMonthlyReport(month),title='Rekap Bulanan PAOYIN · '+month;
 const rows=[['Penjualan',money(d.saleTotal)],['Jumlah transaksi',String(d.sales)],['Cup terjual',String(d.cups)],['HPP bahan terjual',money(d.cogs)],['Laba kotor',money(d.gross)],['Pengeluaran keseluruhan',money(d.expenseTotal)],['Gaji barista',money(d.salary)],['Dibayar dari uang pribadi',money(d.personalPaid)],['Utang penggantian pribadi belum lunas',money(d.personalDue)],['Gaji belum dibayar',money(d.salaryDue)],['Refund tercatat',money(d.refunds)],['Laba/rugi sementara',money(d.net)],['Kas masuk',money(d.cashIn)],['Kas keluar',money(d.cashOut)]];
 const details=monthlyReportRows(month);
 return '<!doctype html><html lang="id"><meta charset="utf-8"><title>'+esc(title)+'</title><style>*{box-sizing:border-box}body{font:14px Arial,sans-serif;color:#191916;padding:30px;max-width:900px;margin:auto}.brand{display:flex;align-items:center;gap:14px;border-bottom:5px solid #FCDE0C;padding-bottom:16px}.mark{width:54px;height:54px;border-radius:14px;background:#FCDE0C;display:grid;place-items:center;font-weight:900;font-size:22px}.brand h1{margin:0;font-size:23px}.brand p{margin:4px 0 0;color:#666;font-size:11px;letter-spacing:2px}.period{margin:20px 0;color:#555}.summary{display:grid;grid-template-columns:1fr 1fr;gap:8px 18px}.summary div{padding:9px 0;border-bottom:1px solid #ddd}.summary b{display:block;margin-top:4px}table{width:100%;border-collapse:collapse;margin-top:20px;font-size:11px}th,td{text-align:left;padding:7px;border-bottom:1px solid #ddd;vertical-align:top}th{background:#FCDE0C}@media print{body{padding:0}}</style><h1>PAOYIN</h1><p class="period">Rekap Bulanan · '+esc(month)+'</p><div class="summary">'+rows.map(x=>'<div>'+esc(x[0])+'<b>'+esc(x[1])+'</b></div>').join('')+'</div><h2>Rincian Transaksi</h2><table><thead><tr><th>Jenis</th><th>Tanggal</th><th>Keterangan</th><th>Nominal</th><th>Sumber / Status</th></tr></thead><tbody>'+details.map(x=>'<tr><td>'+esc(x.Jenis||'-')+'</td><td>'+esc(x.Tanggal||'-')+'</td><td>'+esc(x.Keterangan||'-')+'</td><td>'+esc(money(x.Nominal||0))+'</td><td>'+esc([x.Sumber,x.Status].filter(Boolean).join(' · ')||'-')+'</td></tr>').join('')+'</tbody></table></html>';
}
function printMonthlyReport(month){downloadMonthlyReport(month)}
async function shareMonthlyReport(month){
 if(!month)return alert('Pilih bulan laporan terlebih dahulu.');
 try{
  const file=monthlyReportPdfFile(month);
  if(navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
   await navigator.share({files:[file],title:'Laporan PAOYIN '+month,text:'Rekap bulanan PAOYIN periode '+month+'.'});
  }else{
   downloadMonthlyReport(month);
   alert('PDF sudah disiapkan. Perangkat ini tidak mendukung berbagi file langsung; lampirkan PDF yang terunduh ke WhatsApp.');
  }
 }catch(e){if(e.name!=='AbortError')alert('Tidak dapat membagikan PDF: '+(e.message||'kesalahan tidak diketahui'));}
}
function saleMarginRows(from,to){
 const totals=new Map();
 const sales=(db.sales||[]).filter(x=>String(x.date||'')>=from&&String(x.date||'')<=to&&isCountableSale(x));
 for(const sale of sales){
  for(const item of sale.items||[]){
   const product=db.products.find(p=>p.id===item.id)||db.products.find(p=>String(p.name||'').toLowerCase()===String(item.name||'').toLowerCase());
   const key=product?.id||String(item.id||item.name||'unknown');
   const hppKnown=!!product&&hppMap.has(product.id);
   const qty=Number(item.qty)||0,price=Number(item.price??item.unitPrice)||0;
   const row=totals.get(key)||{name:item.name||product?.name||'Menu tidak ditemukan',qty:0,revenue:0,hpp:0,hppKnown:true};
   row.qty+=qty;row.revenue+=price*qty;
   if(hppKnown)row.hpp+=(Number(hppMap.get(product.id))||0)*qty;else row.hppKnown=false;
   totals.set(key,row);
  }
 }
 return [...totals.values()].map(x=>({...x,margin:x.hppKnown?x.revenue-x.hpp:null,percent:x.hppKnown&&x.revenue>0?(x.revenue-x.hpp)/x.revenue*100:null})).sort((a,b)=>b.revenue-a.revenue);
}
function saleMarginTable(rows){
 if(!rows.length)return '<p class="muted">Belum ada produk terjual pada periode ini.</p>';
 const complete=rows.every(x=>x.hppKnown),sum=key=>rows.reduce((n,x)=>n+(Number(x[key])||0),0),revenue=sum('revenue'),hpp=sum('hpp'),margin=revenue-hpp;
 return '<div class="table-wrap"><table><thead><tr><th>Produk</th><th>Terjual</th><th>Penjualan</th><th>Margin keuntungan</th><th>Margin %</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+x.qty+'</td><td>'+money(x.revenue)+'</td><td>'+(x.hppKnown?money(x.margin):'HPP belum diisi')+'</td><td>'+(x.hppKnown&&x.percent!==null?x.percent.toFixed(1).replace('.',',')+'%':'—')+'</td></tr>').join('')+'</tbody><tfoot><tr><th>TOTAL</th><th>'+rows.reduce((n,x)=>n+x.qty,0)+'</th><th>'+money(revenue)+'</th><th>'+(complete?money(margin):'Belum lengkap')+'</th><th>'+(complete&&revenue>0?(margin/revenue*100).toFixed(1).replace('.',',')+'%':'—')+'</th></tr></tfoot></table></div>'+(complete?'':'<p class="muted">Margin total belum lengkap karena ada produk yang belum memiliki HPP.</p>');
}
function simpleFinanceReportData(from,to){
 const all=(db.ledger||[]).slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 const inRange=x=>String(x.date||'')>=from&&String(x.date||'')<=to;
 const period=all.filter(inRange);
 const accountName=id=>db.accounts.find(a=>a.id===id)?.name||'Akun tidak ditemukan';
 const relatedNote=t=>{
  const expense=(db.expenses||[]).find(x=>x.id===t.reference);
  if(expense)return [expense.category,expense.memo].filter(Boolean).join(' · ');
  const sale=(db.sales||[]).find(x=>x.id===t.reference);
  if(sale)return [sale.customerName,sale.items?.map(i=>(i.name||'Menu')+' × '+(i.qty||1)).join(', ')].filter(Boolean).join(' · ');
  const refund=(db.refunds||[]).find(x=>x.id===t.reference);
  if(refund)return [refund.reason,refund.memo].filter(Boolean).join(' · ');
  const settlement=(db.settlements||[]).find(x=>x.obligationId===t.reference&&x.date===t.date&&(+x.amount||0)===(+t.amount||0));
  if(settlement)return [settlement.personName,settlement.memo].filter(Boolean).join(' · ');
  const purchase=(db.purchases||[]).find(x=>x.id===t.reference);
  if(purchase)return [purchase.itemName,purchase.supplier,purchase.memo].filter(Boolean).join(' · ');
  return t.memo||t.description||'—';
 };
 const enrich=t=>({...t,accountName:accountName(t.accountId),note:relatedNote(t)});
 const income=period.filter(t=>t.direction==='in').map(enrich);
 const outflow=period.filter(t=>t.direction==='out').map(enrich);
 const personal=(db.funding||[]).filter(x=>x.type==='Utang penggantian'&&inRange(x)).map(x=>{
  const expense=(db.expenses||[]).find(e=>e.id===x.expenseId);
  const paid=Math.max(0,+x.paidAmount||0),amount=Math.max(0,+x.amount||0);
  return {date:x.date,source:'Penggantian uang pribadi',note:[x.personName,expense?.category,expense?.memo||x.memo].filter(Boolean).join(' · '),personName:x.personName||'—',amount,paid,remaining:Math.max(0,amount-paid),status:x.status|| (paid>=amount?'Lunas':paid?'Dibayar sebagian':'Belum diganti'),accountName:'Belum memengaruhi kas kedai'};
 }).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
 const business=outflow.filter(t=>!String(t.source||'').toLowerCase().includes('pribadi'));
 const sum=rows=>rows.reduce((a,x)=>a+(+x.amount||0),0);
 const accounts=(db.accounts||[]).map(a=>{
  const moves=all.filter(t=>t.accountId===a.id&&String(t.date||'')<=to);
  const masuk=sum(moves.filter(t=>t.direction==='in')),keluar=sum(moves.filter(t=>t.direction==='out'));
  return {name:a.name,opening:+a.opening||0,income:masuk,outflow:keluar,balance:(+a.opening||0)+masuk-keluar};
 });
 const unknown=all.filter(t=>!db.accounts.some(a=>a.id===t.accountId)&&String(t.date||'')<=to);
 if(unknown.length)accounts.push({name:'Akun tidak ditemukan',opening:0,income:sum(unknown.filter(t=>t.direction==='in')),outflow:sum(unknown.filter(t=>t.direction==='out')),balance:sum(unknown.filter(t=>t.direction==='in'))-sum(unknown.filter(t=>t.direction==='out'))});
 const balance=accounts.reduce((a,x)=>a+x.balance,0);
 return {from,to,income,business,personal,accounts,cashIn:sum(income),businessOut:sum(business),personalOut:sum(personal),balance};
}
function defaultFinanceReportFrom(){
 const dates=(db.funding||[]).filter(x=>x.type==='Utang penggantian'&&x.date).map(x=>String(x.date)).sort();
 return dates[0]||today().slice(0,8)+'01';
}
window.financeDetailTable = function(rows){
 if(!Array.isArray(rows)||!rows.length)return '<p class="muted">Belum ada transaksi pada periode ini.</p>';
 const total=rows.reduce((n,t)=>n+(+t.amount||0),0);
 return '<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Akun</th><th>Nominal</th></tr></thead><tbody>'+rows.map(t=>'<tr><td>'+esc(t.date||'—')+'</td><td><b>'+esc(t.note||t.memo||t.description||t.source||'—')+'</b></td><td>'+esc(t.accountName||'—')+'</td><td>'+money(t.amount)+'</td></tr>').join('')+'</tbody><tfoot><tr><th colspan="3">TOTAL</th><th>'+money(total)+'</th></tr></tfoot></table></div>';
};
function financePersonalDetailTable(rows){
 if(!rows.length)return '<p class="muted">Belum ada catatan penggantian uang pribadi pada periode ini.</p>';
 const total=rows.reduce((s,t)=>({amount:s.amount+(+t.amount||0),paid:s.paid+(+t.paid||0),remaining:s.remaining+(+t.remaining||0)}),{amount:0,paid:0,remaining:0});
 return '<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Orang / Keperluan</th><th>Total pengeluaran</th><th>Sudah diganti</th><th>Sisa</th><th>Status</th></tr></thead><tbody>'+rows.map(t=>'<tr><td>'+esc(t.date||'—')+'</td><td><b>'+esc(t.personName)+'</b><div class="muted">'+esc(t.note||'—')+'</div></td><td>'+money(t.amount)+'</td><td>'+money(t.paid)+'</td><td>'+money(t.remaining)+'</td><td>'+esc(t.status)+'</td></tr>').join('')+'</tbody><tfoot><tr><th colspan="2">TOTAL</th><th>'+money(total.amount)+'</th><th>'+money(total.paid)+'</th><th>'+money(total.remaining)+'</th><th></th></tr></tfoot></table></div>';
}
function financeAccountTable(rows){
 const total=rows.reduce((s,a)=>({opening:s.opening+(+a.opening||0),income:s.income+(+a.income||0),outflow:s.outflow+(+a.outflow||0),balance:s.balance+(+a.balance||0)}),{opening:0,income:0,outflow:0,balance:0});
 return '<div class="table-wrap"><table><thead><tr><th>Akun</th><th>Saldo awal</th><th>Masuk</th><th>Keluar</th><th>Saldo akhir</th></tr></thead><tbody>'+rows.map(a=>'<tr><td>'+esc(a.name)+'</td><td>'+money(a.opening)+'</td><td>'+money(a.income)+'</td><td>'+money(a.outflow)+'</td><td><b>'+money(a.balance)+'</b></td></tr>').join('')+'</tbody><tfoot><tr><th>TOTAL SALDO PAOYIN</th><th>'+money(total.opening)+'</th><th>'+money(total.income)+'</th><th>'+money(total.outflow)+'</th><th><b>'+money(total.balance)+'</b></th></tr></tfoot></table></div>';
}
function exportSimpleFinanceExcel(){
 const from=$('#report-from')?.value||window.reportFrom||defaultFinanceReportFrom(),to=$('#report-to')?.value||window.reportTo||today();
 if(from>to)return alert('Tanggal awal tidak boleh melewati tanggal akhir.');
 const d=simpleFinanceReportData(from,to),marginRows=saleMarginRows(from,to),rows=[
  ...marginRows.map(x=>({Bagian:'Margin Keuntungan Produk',Produk:x.name,Terjual:x.qty,Penjualan:x.revenue,MarginKeuntungan:x.margin??'HPP belum diisi',MarginPersen:x.percent===null?'':x.percent})),
  {Bagian:'Ringkasan',Tanggal:'',Keterangan:'Uang Masuk',Akun:'',Nominal:d.cashIn},
  {Bagian:'Ringkasan',Tanggal:'',Keterangan:'Pengeluaran Kedai',Akun:'',Nominal:d.businessOut},
  {Bagian:'Ringkasan',Tanggal:'',Keterangan:'Penggantian Uang Pribadi',Akun:'',Nominal:d.personalOut},
  {Bagian:'Ringkasan',Tanggal:'',Keterangan:'Saldo',Akun:'',Nominal:d.balance},
  ...d.income.map(t=>({Bagian:'Uang Masuk',Tanggal:t.date,Keterangan:(t.source||'')+' · '+(t.note||''),Akun:t.accountName,Nominal:t.amount})),
  ...d.business.map(t=>({Bagian:'Pengeluaran Kedai',Tanggal:t.date,Keterangan:(t.source||'')+' · '+(t.note||''),Akun:t.accountName,Nominal:t.amount})),
  ...d.personal.map(t=>({Bagian:'Penggantian Uang Pribadi',Tanggal:t.date,Keterangan:t.note,TotalPengeluaran:t.amount,SudahDiganti:t.paid,Sisa:t.remaining,Status:t.status})),
  ...d.accounts.map(a=>({Bagian:'Rincian Saldo',Tanggal:'',Keterangan:a.name,Akun:a.name,SaldoAwal:a.opening,UangMasuk:a.income,UangKeluar:a.outflow,Nominal:a.balance}))
 ];
 downloadRowsCSV(rows,'Laporan-Keuangan-PAOYIN-'+from+'-sampai-'+to+'.csv');
}
function createPaoyinTablePdfFile(title,subtitle,sections,filename){
 const escPdf=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[–—−]/g,'-').replace(/[•·]/g,'-').replace(/×/g,'x').replace(/[^ -~]/g,'?').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const wrap=(v,max)=>{const words=String(v??'—').split(/\s+/),out=[];let line='';for(const word of words){if(!word)continue;if(line&&line.length+word.length+1>max){out.push(line);line=word;}else line+=(line?' ':'')+word;}if(line||!out.length)out.push(line);return out;};
 const W=595,H=842,left=42,right=42,usable=W-left-right,bottom=42,objects=[],add=o=>(objects.push(o),objects.length),catalogId=add(''),pagesId=add(''),fontId=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),pageIds=[];
 let ops=[],y=H-48;
 const txt=(x,yy,size,str,bold=false)=>{ops.push('0 g','BT','/'+(bold?'F2':'F1')+' '+size+' Tf',x.toFixed(2)+' '+yy.toFixed(2)+' Td','('+escPdf(str)+') Tj','ET');};
 const line=(x1,y1,x2,y2)=>ops.push('0.72 G 0.5 w '+x1.toFixed(2)+' '+y1.toFixed(2)+' m '+x2.toFixed(2)+' '+y2.toFixed(2)+' l S 0 G');
 const rect=(x,yy,w,h,fill)=>ops.push((fill?'0.93 0.93 0.93 rg ':'0.55 G 0.5 w ')+x.toFixed(2)+' '+yy.toFixed(2)+' '+w.toFixed(2)+' '+h.toFixed(2)+' re '+(fill?'f':'S')+' 0 g 0 G');
 const newPage=()=>{if(ops.length){const stream=ops.join('\n'),streamId=add('<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');pageIds.push(add('<< /Type /Page /Parent '+pagesId+' 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 '+fontId+' 0 R /F2 '+fontId+' 0 R >> >> /Contents '+streamId+' 0 R >>'));}ops=[];y=H-48;};
 const ensure=h=>{if(y-h<bottom){newPage();txt(left,y,9,title,true);y-=22;}};
 txt(left,y,17,'PAOYIN',true);y-=22;txt(left,y,12,title,true);y-=17;txt(left,y,8,subtitle);y-=22;
 const drawTable=(section)=>{
  ensure(40);txt(left,y,10,section.title,true);y-=14;
  const widths=section.widths||section.headers.map(()=>usable/section.headers.length),headers=section.headers;
  const renderRow=(cells,isHead,isTotal)=>{
   const maxChars=widths.map(w=>Math.max(8,Math.floor((w-9)/(isHead?4.1:3.7))));
   const wrapped=cells.map((v,i)=>wrap(v,maxChars[i]));
   const n=Math.max(1,...wrapped.map(a=>a.length)),rowH=Math.max(18,n*9+7);
   ensure(rowH);
   if(isHead)rect(left,y-rowH+2,usable,rowH,true);
   else if(isTotal)rect(left,y-rowH+2,usable,rowH,false);
   let x=left;
   for(let i=0;i<widths.length;i++){
    const lines=wrapped[i];for(let j=0;j<lines.length;j++)txt(x+4,y-10-j*9,7.2,lines[j],isHead||isTotal);
    x+=widths[i];if(i<widths.length-1)line(x,y-rowH+2,x,y+2);
   }
   line(left,y-rowH+2,left+usable,y-rowH+2);y-=rowH;
  };
  renderRow(headers,true,false);
  (section.rows||[]).forEach(r=>renderRow(r,false,false));
  if(section.total)renderRow(section.total,false,true);
  y-=14;
 };
 sections.forEach(drawTable);
 newPage();
 objects[catalogId-1]='<< /Type /Catalog /Pages '+pagesId+' 0 R >>';
 objects[pagesId-1]='<< /Type /Pages /Kids ['+pageIds.map(x=>x+' 0 R').join(' ')+'] /Count '+pageIds.length+' >>';
 let pdf='%PDF-1.4\n',offsets=[0];objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
 const xref=pdf.length;pdf+='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';for(let i=1;i<offsets.length;i++)pdf+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';pdf+='trailer\n<< /Size '+(objects.length+1)+' /Root '+catalogId+' 0 R >>\nstartxref\n'+xref+'\n%%EOF';
 return new File([pdf],filename,{type:'application/pdf'});
}
function exportSimpleFinancePDF(){
 const from=$('#report-from')?.value||window.reportFrom||defaultFinanceReportFrom(),to=$('#report-to')?.value||window.reportTo||today();
 if(from>to)return alert('Tanggal awal tidak boleh melewati tanggal akhir.');
 try{
  const d=simpleFinanceReportData(from,to),marginRows=saleMarginRows(from,to);
  const sum=rows=>rows.reduce((n,x)=>n+(Number(x.amount)||0),0);
  const sections=[
   {title:'RINGKASAN KEUANGAN',headers:['Keterangan','Nominal'],widths:[usableWidth(0.68),usableWidth(0.32)],rows:[['Uang masuk',money(d.cashIn)],['Pengeluaran kedai',money(d.businessOut)],['Penggantian uang pribadi',money(d.personalOut)],['Saldo',money(d.balance)]]},
   {title:'MARGIN KEUNTUNGAN PER PRODUK',headers:['Produk','Terjual','Penjualan','Margin','Margin %'],widths:[150,48,100,110,103],rows:marginRows.map(x=>[x.name,String(x.qty),money(x.revenue),x.hppKnown?money(x.margin):'HPP belum diisi',x.hppKnown&&x.percent!==null?x.percent.toFixed(1).replace('.',',')+'%':'—']),total:marginRows.length?['TOTAL',String(marginRows.reduce((n,x)=>n+x.qty,0)),money(marginRows.reduce((n,x)=>n+x.revenue,0)),marginRows.every(x=>x.hppKnown)?money(marginRows.reduce((n,x)=>n+x.margin,0)):'Belum lengkap','']:null},
   {title:'RINCIAN UANG MASUK',headers:['Tanggal','Keterangan','Akun','Nominal'],widths:[76,210,115,110],rows:d.income.map(x=>[x.date,x.note||'—',x.accountName,money(x.amount)]),total:['TOTAL','','',money(sum(d.income))]},
   {title:'RINCIAN PENGELUARAN KEDAI',headers:['Tanggal','Keterangan','Akun','Nominal'],widths:[76,210,115,110],rows:d.business.map(x=>[x.date,x.note||'—',x.accountName,money(x.amount)]),total:['TOTAL','','',money(sum(d.business))]},
   {title:'RINCIAN PENGGANTIAN UANG PRIBADI',headers:['Tanggal','Orang / Keperluan','Total','Dibayar','Sisa','Status'],widths:[58,145,76,72,68,82],rows:d.personal.map(x=>[x.date,x.note||x.personName,money(x.amount),money(x.paid),money(x.remaining),x.status]),total:['TOTAL','',money(sum(d.personal)),money(d.personal.reduce((n,x)=>n+x.paid,0)),money(d.personal.reduce((n,x)=>n+x.remaining,0)),'']},
   {title:'ASAL SALDO PER AKUN',headers:['Akun','Saldo awal','Masuk','Keluar','Saldo akhir'],widths:[130,90,90,90,101],rows:d.accounts.map(x=>[x.name,money(x.opening),money(x.income),money(x.outflow),money(x.balance)]),total:['TOTAL SALDO PAOYIN',money(d.accounts.reduce((n,x)=>n+x.opening,0)),money(d.accounts.reduce((n,x)=>n+x.income,0)),money(d.accounts.reduce((n,x)=>n+x.outflow,0)),money(d.balance)]}
  ];
  const sectionsFixed=sections.map(s=>({...s,widths:s.widths.map((w,i)=>s.headers.length===2?(i===0?usableWidth(0.68):usableWidth(0.32)):w)}));
  downloadPaoyinPdf(createPaoyinTablePdfFile('LAPORAN KEUANGAN','Periode: '+from+' sampai '+to,sectionsFixed,'Laporan-Keuangan-PAOYIN-'+from+'-sampai-'+to+'.pdf'));
 }catch(e){alert('Gagal membuat PDF: '+(e.message||'kesalahan tidak diketahui'));}
}
function usableWidth(ratio){return 511*ratio;}
async function laporan(){
 const from=window.reportFrom||defaultFinanceReportFrom(),to=window.reportTo||today();
 let hppLoadError='';try{await loadHppData()}catch(e){hppLoadError=e?.message||'HPP tidak dapat dimuat'}
 const d=simpleFinanceReportData(from,to),marginRows=saleMarginRows(from,to);
 app.innerHTML=
 '<div class="panel"><h2>Periode laporan</h2><div class="filter-row"><label>Dari tanggal<input class="field" id="report-from" type="date" value="'+from+'"></label><label>Sampai tanggal<input class="field" id="report-to" type="date" value="'+to+'"></label><button class="btn dark" onclick="applyReportFilter()">Terapkan</button><button class="btn" onclick="resetReportFilter()">Semua data</button></div></div>'+
 '<p class="muted">Ringkasan keuangan PAOYIN · '+esc(from)+' sampai '+esc(to)+'</p>'+
 '<div class="grid">'+[
  ['Uang Masuk',money(d.cashIn)],
  ['Pengeluaran Kedai',money(d.businessOut)],
  ['Penggantian Uang Pribadi',money(d.personalOut)],
  ['Saldo',money(d.balance)]
 ].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div>'+
 (hppLoadError?'<p class="muted">Data margin belum dapat dimuat: '+esc(hppLoadError)+'</p>':'')+
 '<details class="panel"><summary><b>Margin Keuntungan per Produk</b></summary>'+saleMarginTable(marginRows)+'</details>'+
 '<details class="panel" open><summary><b>Rincian Uang Masuk · '+money(d.cashIn)+'</b></summary>'+window.financeDetailTable(d.income)+'</details>'+
 '<details class="panel"><summary><b>Rincian Pengeluaran Kedai · '+money(d.businessOut)+'</b></summary>'+window.financeDetailTable(d.business)+'</details>'+
 '<details class="panel"><summary><b>Rincian Penggantian Uang Pribadi · '+money(d.personalOut)+'</b></summary>'+financePersonalDetailTable(d.personal)+'</details>'+
 '<details class="panel"><summary><b>Asal Saldo · '+money(d.balance)+'</b></summary><p class="muted">Saldo awal + uang masuk − uang keluar, dihitung per akun sampai tanggal '+esc(to)+'.</p>'+financeAccountTable(d.accounts)+'</details>'+
 '<div class="actions" style="margin-top:16px"><button class="btn" onclick="exportSimpleFinanceExcel()">Unduh Excel (CSV)</button><button class="btn dark" onclick="exportSimpleFinancePDF()">Unduh PDF</button></div>';
}
function applyReportFilter(){const a=$('#report-from')?.value||'',b=$('#report-to')?.value||today();if(a&&b<a)return alert('Tanggal awal tidak boleh melewati tanggal akhir.');window.reportFrom=a;window.reportTo=b;page('laporan')}
function resetReportFilter(){window.reportFrom=defaultFinanceReportFrom();window.reportTo=today();page('laporan')}
function openMonthlyReport(month){const b=monthBounds(month);window.reportFrom=b.from;window.reportTo=b.to;page('laporan')}
function downloadSelectedMonthlyReport(){const month=$('#monthly-report-month')?.value;if(!month)return alert('Belum ada rekap bulanan tersimpan.');downloadMonthlyReport(month)}
function printSelectedMonthlyReport(){const month=$('#monthly-report-month')?.value;if(!month)return alert('Belum ada rekap bulanan tersimpan.');printMonthlyReport(month)}
function shareSelectedMonthlyReport(){const month=$('#monthly-report-month')?.value;if(!month)return alert('Pilih bulan laporan terlebih dahulu.');shareMonthlyReport(month)}
function applyReportFilter(){const a=$('#report-from')?.value||'',b=$('#report-to')?.value||today();if(a&&b<a)return alert('Tanggal awal tidak boleh melewati tanggal akhir.');window.reportFrom=a;window.reportTo=b;page('laporan')}
function resetReportFilter(){window.reportFrom=defaultFinanceReportFrom();window.reportTo=today();page('laporan')}

function riwayat(){
 const from=window.salesFrom||today().slice(0,8)+'01',to=window.salesTo||today();
 const filtered=db.sales.filter(x=>x.date>=from&&x.date<=to);
 const rows=filtered.slice().reverse().map(x=>{const items=(x.items||[]).map(i=>esc(i.name)+(i.variantLabel?' <small class="muted">('+esc(i.variantLabel)+')</small>':'')+' × '+i.qty).join(', ');const a=db.accounts.find(z=>z.id===x.accountId);return '<tr><td>'+esc(x.date)+'</td><td>'+esc(x.id)+'</td><td>'+items+'</td><td>'+money(x.total)+'</td><td>'+esc(x.method)+'</td><td>'+esc(a?.name||'-')+'</td><td>'+(x.refunded?'Direfund':'Aktif')+'</td><td>'+(x.refunded?'-':'<button class="btn" onclick="editSale(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteSale(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>')+'</td></tr>'});
 const countable=filtered.filter(isCountableSale);const total=countable.reduce((a,x)=>a+(+x.total||0),0);
 app.innerHTML='<div class="panel"><h2>Filter riwayat penjualan</h2><div class="filter-row"><label>Dari tanggal<input class="field" id="sales-from" type="date" value="'+from+'"></label><label>Sampai tanggal<input class="field" id="sales-to" type="date" value="'+to+'"></label><button class="btn dark" onclick="applySalesFilter()">Terapkan</button><button class="btn" onclick="resetSalesFilter()">Bulan ini</button></div></div><div class="grid">'+[['Jumlah transaksi',countable.length],['Penjualan bersih',money(total)],['Rata-rata transaksi',money(countable.length?total/countable.length:0)]].map(x=>'<div class="card"><div class="metric-label">'+x[0]+'</div><div class="metric">'+x[1]+'</div></div>').join('')+'</div><h2>Riwayat transaksi kasir</h2>'+tbl(['Tanggal','No. transaksi','Pesanan','Total','Metode','Masuk ke akun','Status','Aksi'],rows)+'<button class="btn" onclick="exportCSV(\'sales\')">Unduh semua CSV penjualan</button> <button class="btn" onclick="exportFilteredSales()">Unduh CSV sesuai filter</button>';
}
function applySalesFilter(){const a=$('#sales-from')?.value||'',b=$('#sales-to')?.value||today();if(a&&b<a)return alert('Tanggal awal tidak boleh melewati tanggal akhir.');window.salesFrom=a;window.salesTo=b;page('riwayat')}
function resetSalesFilter(){window.salesFrom=today().slice(0,8)+'01';window.salesTo=today();page('riwayat')}
function exportFilteredSales(){const from=window.salesFrom||today().slice(0,8)+'01',to=window.salesTo||today(),rows=db.sales.filter(x=>x.date>=from&&x.date<=to);downloadRowsCSV(rows,'PAOYIN-penjualan-'+from+'-sampai-'+to+'.csv')}

function editStockCount(rid){const x=db.movements.find(z=>z.id===rid&&z.type==='Penyesuaian');if(!x)return alert('Data opname tidak ditemukan.');if(!Number.isFinite(+x.diff))return alert('Data opname lama belum menyimpan angka selisih asli, jadi tidak aman diedit.');const actual=Number(askEdit('Jumlah fisik hasil hitung',x.actualQty));if(!Number.isFinite(actual)||actual<0)return alert('Jumlah tidak valid.');const date=askEdit('Tanggal',x.date);if(date===null)return;const memo=askEdit('Catatan',x.userMemo||'');if(memo===null)return;const it=db.ingredients.find(z=>z.id===x.ingredientId);if(!it)return alert('Bahan baku tidak ditemukan.');const nextDiff=+(actual-(+x.beforeQty||0)).toFixed(3),delta=+(nextDiff-(+x.diff||0)).toFixed(3);it.qty=+(it.qty+delta).toFixed(3);x.date=date;x.actualQty=actual;x.diff=nextDiff;x.qty=Math.abs(nextDiff);x.reason=nextDiff>0?'Stok fisik lebih banyak':'Stok fisik lebih sedikit';x.userMemo=memo;x.memo='Sebelum '+x.beforeQty+'; hasil hitung '+actual+'. '+memo;save();page('sKedaipname')}
function deleteStockCount(rid){const x=db.movements.find(z=>z.id===rid&&z.type==='Penyesuaian');if(!x)return;if(!Number.isFinite(+x.diff))return alert('Data opname lama tidak menyimpan selisih asli, jadi tidak aman dihapus otomatis.');if(!confirm('Hapus penyesuaian opname ini? Selisih stok akan dibalik.'))return;const it=db.ingredients.find(z=>z.id===x.ingredientId);if(it)it.qty=+(it.qty-(+x.diff||0)).toFixed(3);db.movements=db.movements.filter(z=>z.id!==rid);save();page('sKedaipname')}

function sKedaipname(){
 app.innerHTML=note('Stok opname digunakan untuk mencocokkan jumlah fisik dengan catatan aplikasi. Selisih disimpan sebagai penyesuaian stok dan masuk ke riwayat pergerakan bahan.');
 form('Catat hasil stok opname',[field('Tanggal','date','date','value="'+today()+'" required'),sel('Bahan baku','ingredientId',opts(db.ingredients)),field('Jumlah fisik hasil hitung','actual','number','min="0" step="0.001" required'),field('Catatan','memo')],d=>{
  const it=db.ingredients.find(x=>x.id===d.get('ingredientId')),actual=+d.get('actual');
  if(!it||!Number.isFinite(actual)||actual<0)throw Error('Pilih bahan dan masukkan jumlah fisik yang benar.');
  const before=+it.qty||0,diff=+(actual-before).toFixed(3);
  if(diff===0)throw Error('Jumlah fisik sama dengan catatan. Tidak ada penyesuaian.');
  it.qty=actual;
  db.movements.push({id:id(),date:d.get('date'),itemName:it.name,ingredientId:it.id,qty:Math.abs(diff),diff,beforeQty:before,actualQty:actual,userMemo:d.get('memo')||'',unit:it.unit,type:'Penyesuaian',reason:diff>0?'Stok fisik lebih banyak':'Stok fisik lebih sedikit',memo:'Sebelum '+before+'; hasil hitung '+actual+'. '+(d.get('memo')||'')});
 });
 app.innerHTML+='<h2>Riwayat penyesuaian stok</h2>'+tbl(['Tanggal','Bahan','Selisih','Keterangan','Catatan','Aksi'],db.movements.filter(x=>x.type==='Penyesuaian').slice().reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.itemName)+'</td><td>'+x.qty+' '+esc(x.unit)+'</td><td>'+esc(x.reason)+'</td><td>'+esc(x.memo)+'</td><td><button class="btn" onclick="editStockCount(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteStockCount(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'));
}
async function rekonsiliasi(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML=note('Rekonsiliasi hanya dapat dikelola Owner dan Manager.');return}
 const todayDate=today();
 const accountOptions=db.accounts.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
 app.innerHTML=note('Catat saldo aktual kas fisik, rekening bank, dan QRIS. Saldo seharusnya dihitung dari saldo awal akun dan seluruh transaksi kas sampai tanggal yang dipilih. Selisih tercatat sebagai rekonsiliasi, tidak mengubah transaksi asli.')+
 '<section class="panel"><h2>Rekonsiliasi saldo</h2><form id="reconciliation-form" class="entry-form"><div class="form-field"><label>Tanggal</label><input class="field" name="reconciliation_date" type="date" value="'+todayDate+'" required></div><div class="form-field"><label>Jenis saldo</label><select class="field" name="channel" required><option value="cash">Kas fisik</option><option value="bank">Bank / Transfer</option><option value="qris">QRIS</option></select></div><div class="form-field"><label>Akun</label><select class="field" name="account_id" required>'+accountOptions+'</select></div><div class="form-field"><label>Saldo seharusnya (otomatis)</label><input class="field" name="expected_amount" type="number" readonly></div><div class="form-field"><label>Saldo aktual (Rp)</label><input class="field" name="actual_amount" type="number" min="0" required></div><div class="form-field"><label>Catatan</label><input class="field" name="note" type="text" placeholder="Keterangan selisih (opsional)"></div><button class="btn dark entry-submit" type="submit">Simpan rekonsiliasi</button></form><p id="reconciliation-difference" class="notice">Pilih akun dan tanggal untuk menghitung saldo seharusnya.</p></section><section class="panel"><h2>Riwayat rekonsiliasi</h2><div id="reconciliation-history">Memuat data…</div></section>';
 const formEl=$('#reconciliation-form'),expectedField=formEl.elements.expected_amount,dateField=formEl.elements.reconciliation_date,accountField=formEl.elements.account_id,actualField=formEl.elements.actual_amount,channelField=formEl.elements.channel,diff=$('#reconciliation-difference');
 const calcExpected=()=>{const ac=db.accounts.find(x=>x.id===accountField.value);if(!ac){expectedField.value='0';return 0}const expected=(+ac.opening||0)+db.ledger.filter(x=>x.accountId===ac.id&&x.date<=dateField.value).reduce((sum,x)=>sum+(x.direction==='in'?+x.amount:-x.amount),0);expectedField.value=Math.round(expected);if(actualField.value!==''){const d=Number(actualField.value)-expected;diff.textContent='Selisih: '+money(d)+' ('+(d>0?'lebih':d<0?'kurang':'sesuai')+')'}return expected};
 [dateField,accountField,actualField,channelField].forEach(el=>el.addEventListener('change',calcExpected));actualField.addEventListener('input',calcExpected);calcExpected();
 const history=$('#reconciliation-history');
 const load=async()=>{const {data,error}=await cloud.from('paoyin_reconciliations').select('reconciliation_date,channel,account_label,expected_amount,actual_amount,difference,note,confirmed_at').order('reconciliation_date',{ascending:false}).limit(100);if(error){history.textContent='Riwayat belum dapat dimuat: '+error.message;return}history.innerHTML=tbl(['Tanggal','Jenis','Akun','Seharusnya','Aktual','Selisih','Catatan'],(data||[]).map(x=>'<tr><td>'+esc(x.reconciliation_date)+'</td><td>'+({cash:'Kas fisik',bank:'Bank / Transfer',qris:'QRIS'}[x.channel]||esc(x.channel))+'</td><td>'+esc(x.account_label)+'</td><td>'+money(x.expected_amount)+'</td><td>'+money(x.actual_amount)+'</td><td><b>'+money(x.difference)+'</b><small> '+(x.difference>0?'Lebih':x.difference<0?'Kurang':'Sesuai')+'</small></td><td>'+esc(x.note||'-')+'</td></tr>'))};
 await load();
 formEl.addEventListener('submit',async e=>{e.preventDefault();const ac=db.accounts.find(x=>x.id===accountField.value);if(!ac)return alert('Pilih akun terlebih dahulu.');const expected=calcExpected(),actual=Number(actualField.value);if(!Number.isFinite(actual)||actual<0)return alert('Saldo aktual tidak valid.');const button=formEl.querySelector('button[type="submit"]');button.disabled=true;try{const {data:{user},error:userError}=await cloud.auth.getUser();if(userError)throw userError;const {error}=await cloud.from('paoyin_reconciliations').upsert({reconciliation_date:dateField.value,channel:channelField.value,account_label:ac.name,expected_amount:Math.round(expected),actual_amount:Math.round(actual),note:formEl.elements.note.value.trim()||null,confirmed_by:user.id,confirmed_at:new Date().toISOString()},{onConflict:'reconciliation_date,channel,account_label'});if(error)throw error;alert('Rekonsiliasi berhasil disimpan.');formEl.reset();dateField.value=today();calcExpected();await load()}catch(err){alert('Gagal menyimpan rekonsiliasi: '+err.message)}finally{button.disabled=false}});
}
function tutupkasir(){
 app.innerHTML=note('Hitung uang fisik atau saldo rekening pada akhir hari. Sistem menghitung saldo yang seharusnya berdasarkan saldo awal dan transaksi sampai tanggal yang dipilih. Selisih dicatat sebagai penyesuaian.');
 form('Tutup kas harian',[field('Tanggal tutup','date','date','value="'+today()+'" required'),sel('Akun kas/rekening','accountId',opts(db.accounts)),field('Saldo fisik / saldo aktual (Rp)','actual','number','min="0" required'),field('Catatan','memo')],d=>{
  const date=d.get('date'),accountId=d.get('accountId'),actual=+d.get('actual'),account=db.accounts.find(x=>x.id===accountId);
  if(!account||!Number.isFinite(actual)||actual<0)throw Error('Periksa akun dan saldo aktual.');
  if(db.cashClosings.some(x=>x.date===date&&x.accountId===accountId))throw Error('Akun ini sudah ditutup pada tanggal tersebut. Tidak boleh membuat tutup kas ganda.');
  const expected=(+account.opening||0)+db.ledger.filter(x=>x.accountId===accountId&&x.date<=date).reduce((sum,x)=>sum+(x.direction==='in'?+x.amount:-x.amount),0);
  const difference=+(actual-expected).toFixed(2),closing={id:id(),date,accountId,expected,actual,difference,memo:d.get('memo')};
  db.cashClosings.push(closing);
  if(difference!==0)db.ledger.push({id:id(),date,accountId,direction:difference>0?'in':'out',amount:Math.abs(difference),source:'Penyesuaian tutup kasir',reference:closing.id});
 });
 app.innerHTML+='<h2>Riwayat tutup kas</h2>'+tbl(['Tanggal','Akun','Saldo seharusnya','Saldo aktual','Selisih','Catatan','Aksi'],db.cashClosings.slice().reverse().map(x=>{const a=db.accounts.find(y=>y.id===x.accountId);return '<tr><td>'+esc(x.date)+'</td><td>'+esc(a?.name||'-')+'</td><td>'+money(x.expected)+'</td><td>'+money(x.actual)+'</td><td>'+money(x.difference)+'</td><td>'+esc(x.memo||'-')+'</td><td><button class="btn" onclick="editCashClosing(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteCashClosing(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'}));
}

function retur(){
 const eligible=db.sales.filter(x=>!x.refunded);
 app.innerHTML=note('Retur/refund membatalkan seluruh transaksi yang dipilih. Uang refund dicatat keluar dari akun. Bahan yang sudah dipakai untuk membuat minuman tidak otomatis dikembalikan ke stok.');
 form('Catat retur / refund',[
  sel('Transaksi penjualan','saleId',eligible.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.date)+' — '+esc(x.id)+' — '+money(x.total)+'</option>').join('')),
  field('Tanggal refund','date','date','value="'+today()+'" required'),
  sel('Uang refund keluar dari akun','accountId',opts(db.accounts)),
  sel('Alasan','reason',['Pesanan salah','Paople membatalkan','Kualitas produk','Pembayaran ganda','Lainnya'].map(x=>'<option>'+x+'</option>').join('')),
  field('Catatan','memo')
 ],async d=>{
  const sale=db.sales.find(x=>x.id===d.get('saleId'));
  if(!sale||sale.refunded)throw Error('Transaksi tidak ditemukan atau sudah direfund.');
  if(!db.accounts.some(x=>x.id===d.get('accountId')))throw Error('Pilih akun refund.');
  const {data:loyaltyResult,error:loyaltyError}=await cloud.rpc('paoyin_refund_cashier_sale_points',{p_sale_id:sale.id});
  if(loyaltyError)throw Error('Refund dibatalkan karena penyesuaian poin belum berhasil: '+loyaltyError.message);
  sale.refunded=true;sale.refundedAt=new Date().toISOString();
  const r={id:id(),saleId:sale.id,date:d.get('date'),amount:+sale.total,accountId:d.get('accountId'),reason:d.get('reason'),memo:d.get('memo'),loyaltyReversed:!loyaltyResult?.no_loyalty_record,loyaltyPointsReversed:Number(loyaltyResult?.reversed)||0};
  db.refunds.push(r);
  db.ledger.push({id:id(),date:r.date,accountId:r.accountId,direction:'out',amount:r.amount,source:'Refund penjualan',reference:r.id,...(activeShiftIdForAccount(r.accountId)?{shiftId:activeShiftIdForAccount(r.accountId)}:{})});
 });
 app.innerHTML+='<h2>Riwayat refund</h2>'+tbl(['Tanggal','No. transaksi','Nominal','Alasan','Catatan','Aksi'],db.refunds.slice().reverse().map(x=>'<tr><td>'+esc(x.date)+'</td><td>'+esc(x.saleId)+'</td><td>'+money(x.amount)+'</td><td>'+esc(x.reason)+'</td><td>'+esc(x.memo||'-')+'</td><td><button class="btn" onclick="editRefund(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteRefund(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'));
}
function shift(){
 const jakartaDate=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
 const todayKey=today();
 const todayShift=db.shifts.find(x=>jakartaDate(x.openedAt)===todayKey);
 const running=db.shifts.find(x=>x.status==='Berjalan');
 const staffRoles=new Set(['owner','manager','kasir','barista','operational','operasional','kasir + barista','kasir/barista']);
 const staff=db.people.filter(x=>staffRoles.has(String(x.role||'').trim().toLowerCase()));
 const employeeOptions=()=>staff.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+esc(x.role)+'</option>').join('');
 app.innerHTML=note('PAOYIN menggunakan satu shift kerja per hari. Buka shift saat operasional dimulai, lalu tutup setelah operasional selesai. Penjualan dan uang keluar yang dicatat selama shift berjalan akan ditautkan otomatis. Perkiraan saldo = modal awal + penjualan − uang keluar yang tertaut.');
 if(running){
  const runningDay=jakartaDate(running.openedAt);
  const isOverdue=runningDay!==todayKey;
  const shiftSales=db.sales.filter(x=>x.shiftId===running.id);
  const salesTotal=shiftSales.filter(x=>x.accountId===running.accountId&&isCountableSale(x)).reduce((a,x)=>a+(+x.total||0),0);
  const outflowTotal=shiftOutflowTotal(running);
  const expected=(+running.openingCash||0)+salesTotal-outflowTotal;
  if(isOverdue)app.innerHTML+=note('Perhatian: shift dari '+esc(runningDay)+' belum ditutup. Tutup shift tersebut terlebih dahulu sebelum membuka shift hari ini.');
  app.innerHTML+='<div class="panel"><h2>Shift sedang berjalan</h2><p><b>'+esc(running.employeeName)+'</b> · Dibuka '+new Date(running.openedAt).toLocaleString('id-ID')+'</p><p>Modal kas awal: '+money(running.openingCash)+' · Penjualan tertaut: '+money(salesTotal)+' · Uang keluar tertaut: '+money(outflowTotal)+' · Perkiraan: '+money(expected)+'</p></div>';
  form('Tutup shift',[
   field('Saldo aktual saat tutup (Rp)','actual','number','min="0" required'),
   field('Catatan','closeMemo')
  ],d=>{
   const actual=+d.get('actual');
   if(!Number.isFinite(actual)||actual<0)throw Error('Masukkan saldo aktual yang benar.');
   running.closedAt=new Date().toISOString();running.actual=actual;running.expected=expected;running.difference=actual-expected;running.status='Selesai';running.closeMemo=d.get('closeMemo');
  });
 }else if(todayShift){
  app.innerHTML+='<div class="panel"><h2>Shift hari ini sudah ditutup</h2><p>Shift '+esc(todayShift.employeeName)+' sudah tercatat untuk hari ini. Satu hari hanya menggunakan satu shift, jadi shift kedua tidak perlu dibuka.</p><p>Mulai shift berikutnya pada hari operasional berikutnya.</p></div>';
 }else{
  form('Buka shift hari ini',[
   sel('Karyawan','employeeId',employeeOptions()),
   sel('Akun penerimaan shift','accountId',opts(db.accounts)),
   field('Modal kas awal (Rp)','openingCash','number','min="0" value="0" required'),
   field('Catatan','memo')
  ],d=>{
   if(!staff.some(x=>x.id===d.get('employeeId')))throw Error('Pilih karyawan PAOYIN, bukan supplier atau pihak lain.');
   if(db.shifts.some(x=>x.status==='Berjalan'))throw Error('Masih ada shift yang berjalan. Tutup shift tersebut terlebih dahulu.');
   if(db.shifts.some(x=>jakartaDate(x.openedAt)===todayKey))throw Error('Shift hari ini sudah pernah dibuka. Satu hari hanya boleh satu shift.');
   const p=staff.find(x=>x.id===d.get('employeeId'));
   db.shifts.push({id:id(),employeeId:d.get('employeeId'),employeeName:p?.name||'-',accountId:d.get('accountId'),openingCash:+d.get('openingCash'),openedAt:new Date().toISOString(),status:'Berjalan',memo:d.get('memo')});
  });
 }
 app.innerHTML+='<h2>Riwayat shift</h2>'+tbl(['Karyawan','Mulai','Selesai','Modal awal','Perkiraan akhir','Aktual','Selisih','Status','Aksi'],db.shifts.slice().reverse().map(x=>'<tr><td>'+esc(x.employeeName)+'</td><td>'+new Date(x.openedAt).toLocaleString('id-ID')+'</td><td>'+(x.closedAt?new Date(x.closedAt).toLocaleString('id-ID'):'-')+'</td><td>'+money(x.openingCash)+'</td><td>'+(x.expected===undefined?'-':money(x.expected))+'</td><td>'+(x.actual===undefined?'-':money(x.actual))+'</td><td>'+(x.difference===undefined?'-':money(x.difference))+'</td><td>'+esc(x.status)+'</td><td><button class="btn" onclick="editShift(\''+x.id+'\')" aria-label="Edit" title="Edit"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button> <button class="btn" onclick="deleteShift(\''+x.id+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>'));
}
function editRefund(rid){
 const x=db.refunds.find(z=>z.id===rid);if(!x)return alert('Data refund tidak ditemukan.');
 const led=db.ledger.filter(z=>z.reference===rid&&z.source==='Refund penjualan');if(led.length!==1)return alert('Catatan kas refund tidak dapat diidentifikasi dengan aman.');
 const date=askEdit('Tanggal refund',x.date);if(date===null)return;
 const reason=askEdit('Alasan refund',x.reason);if(reason===null)return;
 const memo=askEdit('Catatan',x.memo||'');if(memo===null)return;
 const accountName=askEdit('Nama akun refund',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
 const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');
 x.date=date;x.reason=reason;x.memo=memo;x.accountId=account.id;
 led[0].date=date;led[0].accountId=account.id;led[0].amount=x.amount;
 save();page('retur');alert('Data refund dan catatan kas berhasil diperbarui.');
}
function deleteRefund(rid){
 const x=db.refunds.find(z=>z.id===rid);if(!x)return;
 const led=db.ledger.filter(z=>z.reference===rid&&z.source==='Refund penjualan');if(led.length!==1)return alert('Catatan kas refund tidak dapat diidentifikasi dengan aman.');
 if(x.loyaltyReversed)return alert('Refund ini sudah membalik poin pelanggan dan menjadi bagian dari riwayat audit. Refund tidak dapat dihapus. Jika ada kesalahan, hubungi Owner untuk koreksi.');
 if(!confirm('Hapus refund ini? Status penjualan akan dikembalikan dan catatan kas refund dihapus.'))return;
 const sale=db.sales.find(z=>z.id===x.saleId);if(sale){sale.refunded=false;delete sale.refundedAt}
 db.ledger=db.ledger.filter(z=>z!==led[0]);db.refunds=db.refunds.filter(z=>z.id!==rid);
 save();page('retur');
}
function editCashClosing(rid){
 const x=db.cashClosings.find(z=>z.id===rid);if(!x)return;
 const old=db.ledger.filter(z=>z.reference===rid&&z.source==='Penyesuaian tutup kasir');if(old.length>1)return alert('Penyesuaian kas terkait tidak unik.');
 const date=askEdit('Tanggal tutup (YYYY-MM-DD)',x.date);if(date===null)return;
 const accountName=askEdit('Nama akun',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
 const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');
 const actual=Number(askEdit('Saldo aktual (Rp)',x.actual));if(!Number.isFinite(actual)||actual<0)return alert('Saldo aktual tidak valid.');
 const memo=askEdit('Catatan',x.memo||'');if(memo===null)return;
 if(db.cashClosings.some(z=>z.id!==rid&&z.date===date&&z.accountId===account.id))return alert('Akun tersebut sudah ditutup pada tanggal itu.');
 const expected=(+account.opening||0)+db.ledger.filter(z=>z.id!==old[0]?.id&&z.accountId===account.id&&z.date<=date).reduce((s,z)=>s+(z.direction==='in'?+z.amount:-z.amount),0);
 const diff=+(actual-expected).toFixed(2);Object.assign(x,{date,accountId:account.id,actual,expected,difference:diff,memo});
 if(diff===0){if(old[0])db.ledger=db.ledger.filter(z=>z!==old[0])}
 else if(old[0])Object.assign(old[0],{date,accountId:account.id,direction:diff>0?'in':'out',amount:Math.abs(diff)});
 else db.ledger.push({id:id(),date,accountId:account.id,direction:diff>0?'in':'out',amount:Math.abs(diff),source:'Penyesuaian tutup kasir',reference:rid});
 save();page('tutupkasir');
}
function deleteCashClosing(rid){
 const x=db.cashClosings.find(z=>z.id===rid);if(!x)return;
 const led=db.ledger.filter(z=>z.reference===rid&&z.source==='Penyesuaian tutup kasir');if(led.length>1)return alert('Penyesuaian kas terkait tidak unik.');
 if(!confirm('Hapus tutup kas ini? Penyesuaian saldo yang dibuat oleh tutup kas juga akan dibalik.'))return;
 db.ledger=db.ledger.filter(z=>z!==led[0]);db.cashClosings=db.cashClosings.filter(z=>z.id!==rid);save();page('tutupkasir');
}
function editShift(rid){
 const x=db.shifts.find(z=>z.id===rid);if(!x)return;
 const jakartaDate=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
 const staffRoles=new Set(['owner','manager','kasir','barista','operational','operasional','kasir + barista','kasir/barista']);
 const staff=db.people.filter(p=>staffRoles.has(String(p.role||'').trim().toLowerCase()));
 const employeeName=askEdit('Nama karyawan',x.employeeName);if(employeeName===null)return;
 const person=staff.find(p=>p.name.toLowerCase()===employeeName.toLowerCase());if(!person)return alert('Nama karyawan harus terdaftar sebagai Owner, Manager, Kasir, atau Barista di menu Orang & Supplier.');
 const opening=Number(askEdit('Modal kas awal (Rp)',x.openingCash));if(!Number.isFinite(opening)||opening<0)return alert('Modal awal tidak valid.');
 const openedText=askEdit('Waktu mulai (YYYY-MM-DDTHH:mm)',new Date(x.openedAt).toISOString().slice(0,16));if(openedText===null)return;
 const openedAt=new Date(openedText);if(Number.isNaN(openedAt.getTime()))return alert('Waktu mulai tidak valid.');
 const newDay=jakartaDate(openedAt);
 if(db.shifts.some(z=>z.id!==rid&&jakartaDate(z.openedAt)===newDay))return alert('Tanggal tersebut sudah memiliki shift. Satu hari hanya boleh satu shift.');
 if(x.status==='Berjalan'&&newDay!==today())return alert('Shift yang masih berjalan tidak boleh dipindahkan ke tanggal lain. Tutup shift terlebih dahulu.');
 const linkedSales=db.sales.filter(z=>z.shiftId===rid);
 const linkedOutflows=db.ledger.filter(z=>z.shiftId===rid&&z.direction==='out');
 const oldDay=jakartaDate(x.openedAt);
 if(newDay!==oldDay&&(linkedSales.length||linkedOutflows.length))return alert('Tanggal shift tidak bisa diubah karena sudah memiliki transaksi tertaut. Ini untuk menjaga tanggal penjualan dan pengeluaran tetap akurat.');
 let accountId=x.accountId;
 if(!linkedSales.length&&!linkedOutflows.length){
  const accountName=askEdit('Akun penerimaan shift',db.accounts.find(a=>a.id===x.accountId)?.name||'');if(accountName===null)return;
  const account=db.accounts.find(a=>a.name.toLowerCase()===accountName.toLowerCase());if(!account)return alert('Akun tidak ditemukan.');
  accountId=account.id;
 }
 const memo=askEdit('Catatan',x.memo||'');if(memo===null)return;
 Object.assign(x,{employeeId:person.id,employeeName:person.name,openingCash:opening,openedAt:openedAt.toISOString(),accountId,memo});
 if(x.status==='Selesai'){
  const total=db.sales.filter(z=>z.shiftId===rid&&z.accountId===x.accountId&&isCountableSale(z)).reduce((a,z)=>a+(+z.total||0),0);
  const outflows=db.ledger.filter(z=>z.shiftId===rid&&z.accountId===x.accountId&&z.direction==='out').reduce((a,z)=>a+(+z.amount||0),0);
  x.expected=opening+total-outflows;x.difference=(+x.actual||0)-x.expected;
 }
 save();page('shift');alert(linkedSales.length||linkedOutflows.length?'Shift diperbarui. Akun penerimaan dipertahankan karena sudah terhubung dengan transaksi.':'Data shift berhasil diperbarui.');
}
function deleteShift(rid){
 const x=db.shifts.find(z=>z.id===rid);if(!x)return;
 if(db.sales.some(s=>s.shiftId===rid)||db.ledger.some(z=>z.shiftId===rid))return alert('Shift tidak bisa dihapus karena sudah terhubung dengan penjualan atau transaksi kas.');
 if(x.status==='Berjalan')return alert('Tutup shift terlebih dahulu sebelum menghapusnya.');
 if(!confirm('Hapus catatan shift ini?'))return;
 db.shifts=db.shifts.filter(z=>z.id!==rid);save();page('shift');
}
function restoreBackup(input){
 const file=input.files&&input.files[0];if(!file)return;
 if(!confirm('Pulihkan backup akan MENGGANTI seluruh data yang sedang ada di browser ini. Lanjutkan hanya jika file backup benar.')){input.value='';return}
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const parsed=JSON.parse(reader.result);
   const required=['products','ingredients','recipes','ledger','accounts','sales'];
   if(!parsed||typeof parsed!=='object'||required.some(k=>!Array.isArray(parsed[k])))throw Error('Format backup PAOYIN tidak valid.');
   const fresh=empty();for(const k of Object.keys(fresh))if(parsed[k]!==undefined)fresh[k]=parsed[k];
   for(const k of Object.keys(fresh))if(fresh[k]===undefined)fresh[k]=empty()[k];
   db=fresh;save();alert('Backup berhasil dipulihkan.');page('dashboard');
  }catch(e){alert('Gagal memulihkan backup: '+e.message)}
 };
 reader.readAsText(file);input.value='';
}
async function auditPage(){
 app.innerHTML=note('Riwayat aktivitas pusat PAOYIN. Catatan dibuat otomatis saat data operasional tersimpan ke database, tanpa menyalin isi data pelanggan atau nominal transaksi.')+'<div class="section-head"><h2>Aktivitas terbaru</h2><button class="btn" type="button" onclick="auditPage()">Muat ulang</button></div><div id="central-audit-list">Memuat riwayat aktivitas…</div>';
 const host=document.querySelector('#central-audit-list');
 if(!cloudReady||!cloud){host.innerHTML=note('Koneksi database belum siap. Coba muat ulang setelah status sinkronisasi aktif.');return}
 const {data,error}=await cloud.from('paoyin_audit_logs').select('created_at,actor_email,action,changed_sections').order('created_at',{ascending:false}).limit(200);
 if(error){host.innerHTML=note('Riwayat aktivitas belum dapat dimuat: '+esc(error.message));return}
 const actionLabel={INSERT:'Membuat data usaha',UPDATE:'Memperbarui data usaha',DELETE:'Menghapus data usaha'};
 host.innerHTML=tbl(['Waktu','Akun','Aktivitas','Bagian yang berubah'],(data||[]).map(x=>'<tr><td>'+new Date(x.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+'</td><td>'+esc(x.actor_email||'Sistem')+'</td><td>'+esc(actionLabel[x.action]||x.action)+'</td><td>'+esc((x.changed_sections||[]).join(', ')||'—')+'</td></tr>'))+'<p class="muted">Menampilkan maksimal 200 perubahan terbaru. Log tersimpan di database pusat.</p>';
}

function downloadRowsCSV(rows,filename){
 if(!Array.isArray(rows))return alert('Data tidak tersedia.');
 const keys=[...new Set(rows.flatMap(x=>Object.keys(x)))],cell=v=>'"'+String(typeof v==='object'?JSON.stringify(v??''):v??'').replace(/"/g,'""')+'"';
 const csv=[keys.map(cell).join(','),...rows.map(x=>keys.map(k=>cell(x[k])).join(','))].join('\r\n');
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportCSV(collection){
 const rows=db[collection];if(!Array.isArray(rows))return alert('Data tidak tersedia.');
 downloadRowsCSV(rows,'PAOYIN-'+collection+'-'+today()+'.csv');
}

function exportAllData(){
 const collections=['sales','expenses','expenseDues','orders','purchases','movements','ledger','funding','payables','settlements','refunds','shifts','cashClosings','products','ingredients','recipes','people','accounts'];
 const rows=[];
 collections.forEach(section=>(Array.isArray(db[section])?db[section]:[]).forEach(record=>{
  const safe={...record};
  delete safe.hpp;delete safe.cogs;delete safe.hppEach;
  if(Array.isArray(safe.items))safe.items=safe.items.map(item=>{const copy={...item};delete copy.hpp;delete copy.hppEach;delete copy.cogs;return copy});
  rows.push({Bagian:section,ID:safe.id||safe.orderCode||'',Tanggal:safe.date||safe.createdAt||'',Keterangan:safe.name||safe.memo||safe.description||safe.orderCode||'',Nominal:safe.amount??safe.total??'',Detail:JSON.stringify(safe)});
 }));
 if(!rows.length)return alert('Belum ada data untuk diekspor.');
 downloadRowsCSV(rows,'PAOYIN-Semua-Data-'+today()+'.csv');
}

function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='PAOYIN-backup-'+today()+'.json';a.click()}
app.addEventListener('submit',e=>{
 if(e.target.id==='bank-accounts-settings'){
  e.preventDefault();const d=new FormData(e.target),accounts=[];
  for(let i=0;i<2;i++){const bankName=String(d.get('bankName'+i)||'').trim(),accountName=String(d.get('accountName'+i)||'').trim(),accountNumber=String(d.get('accountNumber'+i)||'').trim();if(bankName&&accountName&&accountNumber)accounts.push({bank_name:bankName,account_name:accountName,account_number:accountNumber});else if(bankName||accountName||accountNumber){alert('Lengkapi nama bank, pemilik, dan nomor rekening untuk setiap rekening yang diisi.');return}}
  if(!accounts.length){alert('Isi minimal satu rekening bank PAOYIN.');return}
  db.payment=db.payment||{};db.payment.accounts=accounts;db.payment.bankName=accounts[0].bank_name;db.payment.accountName=accounts[0].account_name;db.payment.accountNumber=accounts[0].account_number;db.payment.instructions=String(d.get('instructions')||'').trim();save();alert('Data rekening bank berhasil disimpan.');page('pengaturan');return;
 }
 if(e.target.id==='whatsapp-settings'){
  e.preventDefault();const d=new FormData(e.target);db.payment=db.payment||{};db.payment.whatsapp=String(d.get('whatsapp')||'').trim();save();alert('Nomor WhatsApp tujuan berhasil disimpan.');page('pengaturan');return;
 }
});
function rolePages(){const role=String(cloudMember?.role||'viewer').toLowerCase();const common=['kontenwebsite','studiokonten'];const ownerPages=['dashboard','promo','poin','loyalitas','barista','upahbarista','kasir','riwayat','pesanan','retur','produk','bahan','resep','pembelian','stokkeluar','sKedaipname','pengeluaran','dana','akun','tutupkasir','rekonsiliasi','laporan','pengaturanhpp','pihak','shift','audit',...common,'ulasan','pengumuman'];if(role==='owner')return [...ownerPages,'pengaturan'];if(role==='manager')return ownerPages;if(role==='operational')return ['dashboard','kasir','barista','riwayat','pesanan','produk',...common];return ['dashboard',...common] }
function canOpenPage(p){if(p==='pengaturanhpp'&&!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return false;return p==='home'||p==='kontenwebsite'||p==='studiokonten'||!cloudMember||rolePages().includes(p)}
function applyRoleNavigation(){const allowed=new Set([...rolePages(),'home']);document.querySelectorAll('.nav[data-page]').forEach(b=>{b.hidden=!allowed.has(b.dataset.page)});document.querySelectorAll('.nav-group').forEach(g=>{const visible=[...g.querySelectorAll('.nav[data-page]')].some(b=>!b.hidden)||[...g.querySelectorAll('a.nav')].length>0;g.hidden=!visible});}
const siteContentDefaults={"loadingEyebrow":"","brandSlogan":"","heroTitleFirst":"Temukan jeda","heroTitleSecond":"favoritmu.","heroDescription":"Teman untuk hari yang sibuk, obrolan yang panjang, dan momen kecil yang berarti.","heroButton":"JELAJAHI MENU","heroFootLeft":"PAOYIN Kedai","heroFootRight":"MADE TO BRIGHTEN YOUR DAY","introEyebrow":"HELLO, GOOD PEOPLE","introText":"Setiap hari punya ceritanya sendiri. Kami percaya, segelas minuman yang dibuat dengan sepenuh hati bisa membuat hari terasa sedikit lebih baik.","menuEyebrow":"MADE FRESH FOR YOU","menuTitleFirst":"Menu","menuTitleSecond":"PAOYIN.","menuDescription":"Pilih yang paling kamu suka. Siapkan, lalu nikmati.","orderEyebrow":"YOUR ORDER, YOUR WAY","orderTitleFirst":"Nikmati dengan","orderTitleSecond":"caramu sendiri.","pickupTitle":"Ambil di kedai","pickupDescription":"Pesan lebih dulu, lalu ambil pesananmu di PAOYIN.","pickupButton":"Pilih menu untuk diambil","deliveryTitle":"Pesan antar","deliveryDescription":"Duduk santai, kami siapkan pesanan untuk diantar.","deliveryButton":"Pilih menu untuk diantar","footerCopyright":"© PAOYIN Kedai","footerBackTop":"KEMBALI KE ATAS ↑","sceneWelcome":"Hai! Selamat datang di PAOYIN 👋"};
function studiokonten(){
 app.innerHTML=note('Studio Konten PAOYIN · editor bebas untuk Instagram Story 9:16. Geser elemen langsung di kanvas, ubah warna dan ukuran, lalu unduh JPG.')+
 '<div class="studio-layout"><section class="panel studio-editor"><h2>Konten & Teks</h2><label>Jenis desain</label><select class="field" id="studio-type"><option value="quote">Kata-kata / Motivasi</option><option value="promo">Promosi Menu</option><option value="info">Pengumuman</option></select><label>Judul</label><input class="field" id="studio-title" maxlength="70" value="Selamat menikmati harimu!"><label>Isi tulisan</label><textarea class="field" id="studio-body" rows="4" maxlength="240">Luangkan waktu sejenak, nikmati kopi favoritmu, dan biarkan hari terasa lebih baik.</textarea><label>Teks kecil bawah</label><input class="field" id="studio-footer" maxlength="70" value="A LITTLE PAUSE, A BETTER DAY"><div class="studio-control-group"><h3>Tulisan tambahan</h3><label>Nama / tulisan utama atas</label><input class="field" id="studio-brand" maxlength="40" value="PAOYIN"><label>Kalimat kecil di bawah nama</label><input class="field" id="studio-kicker" maxlength="70" value="A LITTLE PAUSE, A BETTER DAY"><label>Tulisan bawah kanan</label><input class="field" id="studio-footer-main" maxlength="70" value="PAOYIN Kedai"><label>Kalimat paling bawah</label><input class="field" id="studio-footer-sub" maxlength="70" value="GOOD COFFEE, GOOD DAY."></div><div class="studio-control-group studio-font-group"><h3>Jenis font per tulisan</h3><p class="muted">Atur font tiap tulisan secara terpisah.</p><div class="studio-font-grid"><div><label>Judul</label><select class="field studio-font-choice" id="studio-font-title"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Isi tulisan</label><select class="field studio-font-choice" id="studio-font-body"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Teks kecil bawah</label><select class="field studio-font-choice" id="studio-font-footer"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Nama / tulisan utama atas</label><select class="field studio-font-choice" id="studio-font-brand"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Kalimat kecil di bawah nama</label><select class="field studio-font-choice" id="studio-font-kicker"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Tulisan bawah kanan</label><select class="field studio-font-choice" id="studio-font-footer-main"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div><div><label>Kalimat paling bawah</label><select class="field studio-font-choice" id="studio-font-footer-sub"><option value="Arial">Font biasa</option><option value="BaksoSapi">Bakso Sapi</option></select></div></div></div><div class="studio-control-group"><h3>Warna desain</h3><div class="studio-color-grid"><label>Latar<input type="color" id="studio-bg" value="#203d32"></label><label>Tulisan<input type="color" id="studio-ink" value="#fff9ed"></label><label>Aksen<input type="color" id="studio-accent" value="#e8c95f"></label></div><label>Tema cepat</label><select class="field" id="studio-palette"><option value="forest">Forest · krem · emas</option><option value="cream">Krem · hijau · emas</option><option value="sage">Sage · hijau tua</option><option value="night">Gelap · putih · peach</option></select></div><div class="studio-control-group"><h3>Atur ukuran</h3><label>Ukuran judul <span id="studio-title-size-value">78</span> px</label><input class="field studio-range" type="range" id="studio-title-size" min="36" max="120" value="78"><label>Ukuran isi <span id="studio-body-size-value">39</span> px</label><input class="field studio-range" type="range" id="studio-body-size" min="22" max="64" value="39"><label>Ukuran karakter <span id="studio-character-size-value">100</span>%</label><input class="field studio-range" type="range" id="studio-character-size" min="35" max="250" value="100"><label>Perataan tulisan</label><select class="field" id="studio-align"><option value="left">Rata kiri</option><option value="center">Tengah</option><option value="right">Rata kanan</option></select></div><div class="studio-control-group"><h3>Atur posisi</h3><p class="muted">Kamu juga bisa langsung menarik judul, isi, atau karakter di kanvas.</p><div class="studio-position-grid"><label>Judul X<input class="field" type="range" id="studio-title-x" min="30" max="850" value="90"></label><label>Judul Y<input class="field" type="range" id="studio-title-y" min="150" max="1450" value="440"></label><label>Isi X<input class="field" type="range" id="studio-body-x" min="30" max="850" value="90"></label><label>Isi Y<input class="field" type="range" id="studio-body-y" min="250" max="1650" value="760"></label><label>Karakter X<input class="field" type="range" id="studio-character-x" min="0" max="1080" value="0"></label><label>Karakter Y<input class="field" type="range" id="studio-character-y" min="0" max="1920" value="720"></label></div><div class="studio-char-align-actions"><button class="btn" type="button" id="studio-character-top">Mentok atas</button><button class="btn" type="button" id="studio-character-bottom">Mentok bawah</button></div><button class="btn" type="button" id="studio-reset-layout">Reset tata letak</button></div><div class="studio-actions"><button class="btn dark" type="button" id="studio-download">Download JPG</button><button class="btn" type="button" id="studio-share">Bagikan ke WhatsApp</button></div><p class="muted" id="studio-status">Ukuran 1080 × 1920 px · Instagram Story.</p></section><section class="panel studio-preview-panel"><div class="studio-preview-head"><h2>Preview · tarik elemen untuk mengatur posisi</h2><span class="muted">9:16</span></div><canvas id="studio-canvas" width="1080" height="1920" aria-label="Editor desain Instagram Story PAOYIN"></canvas><p class="muted studio-hint">Tip: klik dan geser judul, isi tulisan, atau karakter barista langsung pada gambar.</p></section></div>';
 const $=id=>document.getElementById(id);
 const canvas=$('studio-canvas'),ctx=canvas.getContext('2d'),type=$('studio-type'),title=$('studio-title'),body=$('studio-body'),foot=$('studio-footer'),brand=$('studio-brand'),kicker=$('studio-kicker'),footerMain=$('studio-footer-main'),footerSub=$('studio-footer-sub'),status=$('studio-status');
 const barista=new Image();let baristaCrop=null;barista.src='assets/uploads/character/paoyin-barista.png';
 const defaults={titleX:90,titleY:440,bodyX:90,bodyY:760,charX:0,charY:720};
 const pos={...defaults};let titleSize=78,bodySize=39,charScale=1,align='left',drag=null;
 let palette={bg:'#203d32',ink:'#fff9ed',accent:'#e8c95f'};const fontFamily=id=>$('studio-font-'+id).value==='BaksoSapi'?'"BaksoSapi", Arial, sans-serif':'Arial, sans-serif';const fontSpec=(id,weight,size)=>weight+' '+size+'px '+fontFamily(id);
 const palettes={forest:{bg:'#203d32',ink:'#fff9ed',accent:'#e8c95f'},cream:{bg:'#f4e9ce',ink:'#203d32',accent:'#b4872f'},sage:{bg:'#e8eee5',ink:'#203d32',accent:'#98702c'},night:{bg:'#25272b',ink:'#fffaf2',accent:'#efa88b'}};
 const wrap=(txt,max,font)=>{ctx.font=font;const lines=[];let line='';for(const word of String(txt||' ').split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>max&&line){lines.push(line);line=word}else line=next}if(line)lines.push(line);return lines};
 function draw(){
  ctx.clearRect(0,0,1080,1920);ctx.fillStyle=palette.bg;ctx.fillRect(0,0,1080,1920);
  ctx.fillStyle=palette.accent;ctx.globalAlpha=.13;ctx.beginPath();ctx.arc(1080,0,390,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(0,1920,580,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=palette.accent;ctx.lineWidth=5;ctx.strokeRect(42,42,996,1836);
  ctx.textAlign='left';ctx.fillStyle=palette.ink;ctx.font=fontSpec('brand','800',52);ctx.fillText((brand.value||'').toUpperCase(),88,142);
  ctx.font=fontSpec('kicker','600',24);ctx.fillText(kicker.value||'',90,190,900);
  ctx.fillStyle=palette.accent;ctx.fillRect(90,246,140,10);
  ctx.fillStyle=palette.ink;ctx.textAlign=align;ctx.font=fontSpec('title','800',titleSize);
  const tx=pos.titleX,ty=pos.titleY,tw=align==='left'?880:align==='center'?880:880;
  const titleLines=wrap(title.value||'PAOYIN',tw,fontSpec('title','800',titleSize));
  titleLines.slice(0,5).forEach((line,i)=>ctx.fillText(line,tx,ty+i*(titleSize*1.22),tw));
  ctx.font=fontSpec('body','400',bodySize);
  const bodyLines=wrap(body.value||' ',880,fontSpec('body','400',bodySize));
  bodyLines.slice(0,12).forEach((line,i)=>ctx.fillText(line,pos.bodyX,pos.bodyY+i*(bodySize*1.5),880));
  if(barista.complete&&barista.naturalWidth){
   const crop=baristaCrop||{x:0,y:0,w:barista.naturalWidth,h:barista.naturalHeight};
   const ratio=crop.w/crop.h;let h=1050*charScale,w=h*ratio;
   if(w>820*charScale){w=820*charScale;h=w/ratio}
   const x=pos.charX,y=pos.charY;
   ctx.drawImage(barista,crop.x,crop.y,crop.w,crop.h,x,y,w,h);
  }
  ctx.textAlign='left';ctx.fillStyle=palette.ink;ctx.font=fontSpec('footer-main','800',26);ctx.fillText((footerMain.value||'').toUpperCase(),535,1780,440);
  ctx.font=fontSpec('footer-sub','600',21);ctx.fillText(footerSub.value||'',535,1820,440);
 }
 const sliders={titleX:'studio-title-x',titleY:'studio-title-y',bodyX:'studio-body-x',bodyY:'studio-body-y',charX:'studio-character-x',charY:'studio-character-y'};
 function characterBounds(){if(!barista.complete||!barista.naturalWidth)return{w:0,h:0,minX:0,maxX:1080,minY:0,maxY:1920};const crop=baristaCrop||{w:barista.naturalWidth,h:barista.naturalHeight};const ratio=crop.w/crop.h;let h=1050*charScale,w=h*ratio;if(w>820*charScale){w=820*charScale;h=w/ratio}return{w,h,minX:Math.min(0,1080-w),maxX:Math.max(0,1080-w),minY:Math.min(0,1920-h),maxY:Math.max(0,1920-h)}}
 function syncPositions(){const b=characterBounds(),sx=$('studio-character-x'),sy=$('studio-character-y');sx.min=Math.round(b.minX);sx.max=Math.round(b.maxX);sy.min=Math.round(b.minY);sy.max=Math.round(b.maxY);pos.charX=Math.max(b.minX,Math.min(b.maxX,pos.charX));pos.charY=Math.max(b.minY,Math.min(b.maxY,pos.charY));for(const [key,id] of Object.entries(sliders))$(id).value=pos[key]}
 function syncSizes(){$('studio-title-size-value').textContent=titleSize;$('studio-body-size-value').textContent=bodySize;$('studio-character-size-value').textContent=Math.round(charScale*100)}
 [title,body,foot,brand,kicker,footerMain,footerSub,type].forEach(el=>el.addEventListener('input',draw));document.querySelectorAll('.studio-font-choice').forEach(el=>el.addEventListener('change',async()=>{if(el.value==='BaksoSapi'){try{await document.fonts.load('52px BaksoSapi')}catch(e){status.textContent='Font Bakso Sapi belum berhasil dimuat.'}}draw()}));
 $('studio-bg').addEventListener('input',e=>{palette.bg=e.target.value;draw()});
 $('studio-ink').addEventListener('input',e=>{palette.ink=e.target.value;draw()});
 $('studio-accent').addEventListener('input',e=>{palette.accent=e.target.value;draw()});
 $('studio-palette').addEventListener('change',e=>{palette={...palettes[e.target.value]};$('studio-bg').value=palette.bg;$('studio-ink').value=palette.ink;$('studio-accent').value=palette.accent;draw()});
 $('studio-title-size').addEventListener('input',e=>{titleSize=+e.target.value;syncSizes();draw()});
 $('studio-body-size').addEventListener('input',e=>{bodySize=+e.target.value;syncSizes();draw()});
 $('studio-character-size').addEventListener('input',e=>{charScale=+e.target.value/100;syncSizes();syncPositions();draw()});
 $('studio-align').addEventListener('change',e=>{align=e.target.value;draw()});
 for(const [key,id] of Object.entries(sliders))$(id).addEventListener('input',e=>{pos[key]=+e.target.value;draw()});
 const alignCharacterY=edge=>{const b=characterBounds();pos.charY=edge==='top'?0:1920-b.h;syncPositions();draw()};$('studio-character-top').addEventListener('click',()=>alignCharacterY('top'));$('studio-character-bottom').addEventListener('click',()=>alignCharacterY('bottom'));
 $('studio-reset-layout').addEventListener('click',()=>{Object.assign(pos,defaults);titleSize=78;bodySize=39;charScale=1;align='left';$('studio-title-size').value=78;$('studio-body-size').value=39;$('studio-character-size').value=100;$('studio-align').value='left';syncPositions();syncSizes();draw()});
 function point(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*1080/r.width,y:(e.clientY-r.top)*1920/r.height}}
 canvas.addEventListener('pointerdown',e=>{const p=point(e);let target=null;if(p.y>pos.titleY-titleSize*1.4&&p.y<pos.titleY+titleSize*5&&p.x>pos.titleX-30&&p.x<pos.titleX+920)target='title';else if(p.y>pos.bodyY-bodySize*1.4&&p.y<pos.bodyY+bodySize*13&&p.x>pos.bodyX-30&&p.x<pos.bodyX+950)target='body';else if(barista.complete&&barista.naturalWidth){const b=characterBounds();if(p.x>=pos.charX&&p.x<=pos.charX+b.w&&p.y>=pos.charY&&p.y<=pos.charY+b.h)target='character';}if(!target)return;drag={target,last:p};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'});
 canvas.addEventListener('pointermove',e=>{if(!drag){canvas.style.cursor='grab';return}const p=point(e),dx=p.x-drag.last.x,dy=p.y-drag.last.y;drag.last=p;if(drag.target==='title'){pos.titleX=Math.max(0,Math.min(900,pos.titleX+dx));pos.titleY=Math.max(100,Math.min(1650,pos.titleY+dy))}else if(drag.target==='body'){pos.bodyX=Math.max(0,Math.min(900,pos.bodyX+dx));pos.bodyY=Math.max(250,Math.min(1750,pos.bodyY+dy))}else{const b=characterBounds();pos.charX=Math.max(b.minX,Math.min(b.maxX,pos.charX+dx));pos.charY=Math.max(b.minY,Math.min(b.maxY,pos.charY+dy))}syncPositions();draw()});
 const stopDrag=()=>{drag=null;canvas.style.cursor='grab'};canvas.addEventListener('pointerup',stopDrag);canvas.addEventListener('pointercancel',stopDrag);
 barista.onload=()=>{try{const c=document.createElement('canvas'),cx=c.getContext('2d',{willReadFrequently:true});c.width=barista.naturalWidth;c.height=barista.naturalHeight;cx.drawImage(barista,0,0);const pixels=cx.getImageData(0,0,c.width,c.height).data;let left=c.width,top=c.height,right=-1,bottom=-1;for(let y=0;y<c.height;y++){for(let x=0;x<c.width;x++){if(pixels[(y*c.width+x)*4+3]>8){if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y}}}if(right>=left&&bottom>=top)baristaCrop={x:left,y:top,w:right-left+1,h:bottom-top+1};}catch(err){baristaCrop=null}syncPositions();draw()};canvas.style.cursor='grab';syncPositions();syncSizes();draw();
 const fileName=()=>('paoyin-story-'+type.value+'-'+new Date().toISOString().slice(0,10)+'.jpg');
 const makeBlob=()=>new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.95));
 $('studio-download').addEventListener('click',async()=>{draw();const blob=await makeBlob();if(!blob){status.textContent='Gagal membuat JPG. Coba lagi.';return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fileName();a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);status.textContent='JPG Story berhasil diunduh.'});
 $('studio-share').addEventListener('click',async()=>{draw();const blob=await makeBlob();if(!blob){status.textContent='Gagal membuat JPG. Coba download terlebih dahulu.';return}const file=new File([blob],fileName(),{type:'image/jpeg'});try{if(navigator.canShare?.({files:[file]})&&navigator.share){await navigator.share({files:[file],title:'Konten PAOYIN',text:title.value||'Salam dari PAOYIN'});status.textContent='Menu berbagi dibuka. Pilih WhatsApp untuk mengirim JPG.'}else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fileName();a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);window.open('https://wa.me/?text='+encodeURIComponent((title.value||'Konten PAOYIN')+' — Salam dari PAOYIN'),'_blank','noopener');status.textContent='JPG diunduh. Lampirkan gambar tersebut di WhatsApp yang baru dibuka.'}}catch(err){if(err.name!=='AbortError')status.textContent='Tidak bisa membuka menu berbagi. Download JPG lalu kirim manual melalui WhatsApp.'}});
}
async function ulasan(){
 app.innerHTML=note('Ulasan hanya berasal dari Paople yang memiliki pesanan berstatus Selesai. Ulasan baru harus disetujui sebelum tampil di website.')+'<div class="section-head"><h2>Ulasan Paople</h2><button class="btn" type="button" onclick="ulasan()">Muat ulang</button></div><div id="reviews-admin-content">Memuat ulasan…</div>';
 const target=document.querySelector('#reviews-admin-content');
 const {data,error}=await cloud.from('paoyin_customer_reviews').select('id,order_id,rating,comment,display_name,status,created_at,paoyin_online_orders(order_code,customer_name)').order('created_at',{ascending:false}).limit(200);
 if(error){target.innerHTML=note('Gagal memuat ulasan: '+esc(error.message));return}
 const rows=(data||[]).map(r=>{const order=r.paoyin_online_orders||{},stars='★'.repeat(Number(r.rating))+'☆'.repeat(5-Number(r.rating));const state=r.status==='approved'?'<span style="color:#16794b;font-weight:700">Tampil di website</span>':r.status==='hidden'?'<span class="muted">Disembunyikan</span>':'<span style="color:#9a6b00;font-weight:700">Menunggu persetujuan</span>';const actions=r.status==='approved'?'<button class="btn" type="button" onclick="setReviewStatus(\''+r.id+'\',\'hidden\')">Sembunyikan</button>':r.status==='hidden'?'<button class="btn dark" type="button" onclick="setReviewStatus(\''+r.id+'\',\'approved\')">Tampilkan</button>':'<button class="btn dark" type="button" onclick="setReviewStatus(\''+r.id+'\',\'approved\')">Setujui & tampilkan</button> <button class="btn" type="button" onclick="setReviewStatus(\''+r.id+'\',\'hidden\')">Sembunyikan</button>';return '<tr><td><b>'+esc(order.order_code||'Pesanan')+'</b><div class="muted">'+new Date(r.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+'</div></td><td><b>'+esc(r.display_name)+'</b><div class="muted">'+esc(order.customer_name||'')+'</div></td><td><span style="color:#a47c00">'+stars+'</span><div style="max-width:420px;white-space:normal">'+esc(r.comment)+'</div></td><td>'+state+'</td><td>'+actions+'</td></tr>'});
 const all=data||[],approved=all.filter(r=>r.status==='approved'),pending=all.filter(r=>r.status==='pending'),hidden=all.filter(r=>r.status==='hidden'),avg=approved.length?approved.reduce((sum,r)=>sum+Number(r.rating||0),0)/approved.length:0;
 const summary='<div class="stats-grid"><div class="stat"><small>Rata-rata bintang</small><strong>'+(approved.length?avg.toFixed(1).replace('.',',')+' / 5':'—')+'</strong><div class="muted">'+(approved.length?'★'.repeat(Math.round(avg))+'☆'.repeat(5-Math.round(avg)):'Belum ada ulasan tampil')+'</div></div><div class="stat"><small>Ulasan tampil</small><strong>'+approved.length+'</strong></div><div class="stat"><small>Menunggu persetujuan</small><strong>'+pending.length+'</strong></div><div class="stat"><small>Disembunyikan</small><strong>'+hidden.length+'</strong></div></div>';
 target.innerHTML=summary+tbl(['Pesanan / Waktu','Nama','Rating & Ulasan','Status','Aksi'],rows);if(!rows.length)target.innerHTML=summary+note('Belum ada ulasan Paople.');
}
async function setReviewStatus(reviewId,status){
 if(!['approved','hidden'].includes(status)||!['owner','manager'].includes(cloudMember?.role))return alert('Akses tidak diizinkan.');
 if(!confirm(status==='approved'?'Tampilkan ulasan ini di website?':'Sembunyikan ulasan ini?'))return;
 const {error}=await cloud.from('paoyin_customer_reviews').update({status,updated_at:new Date().toISOString()}).eq('id',reviewId);
 if(error){alert('Gagal memperbarui ulasan: '+esc(error.message));return}
 await ulasan();
}
async function kontenwebsite(){
 app.innerHTML=note('Atur teks sambutan di halaman utama website PAOYIN. Bagian rekomendasi dan ulasan dikelola otomatis dari menu dan ulasan Paople.')+
 '<form id="site-content-form"><div class="panel"><h2>Tampilan Pembuka</h2><div class="entry-form"><label>Judul baris pertama</label><input class="field" name="heroTitleFirst" maxlength="100"><label>Judul baris kedua</label><input class="field" name="heroTitleSecond" maxlength="100"><label>Kalimat sambutan</label><textarea class="field" name="heroDescription" rows="3" maxlength="500"></textarea><label>Teks tombol katalog</label><input class="field" name="heroButton" maxlength="80"></div></div><div class="panel"><h2>Teks Sambutan Halaman Utama</h2><div class="entry-form"><label>Tulisan yang tampil di bagian sambutan website</label><textarea class="field" name="introText" rows="3" maxlength="500"></textarea></div></div><div class="panel"><h2>Sapaan Ilustrasi</h2><div class="entry-form"><label>Sapaan karakter pada ilustrasi</label><textarea class="field" name="sceneWelcome" rows="3" maxlength="500"></textarea></div></div><div class="panel"><h2>Slogan PAOYIN</h2><div class="entry-form"><label>Slogan</label><input class="field" name="brandSlogan" maxlength="140"></div></div><div class="actions"><button class="btn dark" type="submit">Simpan Perubahan</button></div><p class="muted" id="site-content-status">Memuat konten website…</p></form>';
 const form=document.querySelector('#site-content-form'),status=document.querySelector('#site-content-status');
 const keys=['heroTitleFirst','heroTitleSecond','heroDescription','heroButton','introText','sceneWelcome','brandSlogan'];
 try{
  const {data,error}=await cloud.from('paoyin_site_content').select('content,updated_at').eq('id','main').maybeSingle();if(error)throw error;
  const content={...siteContentDefaults,...(data?.content||{})};for(const key of keys)form.elements.namedItem(key).value=content[key]??'';
  status.textContent=data?.updated_at?'Konten terakhir disimpan: '+new Date(data.updated_at).toLocaleString('id-ID'):'Belum ada perubahan tersimpan.';
 }catch(e){status.textContent='Gagal memuat konten: '+e.message}
 form.addEventListener('submit',async e=>{
  e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;button.textContent='Menyimpan…';status.textContent='Menyimpan konten website…';
  try{
   const {data:existing,error:readError}=await cloud.from('paoyin_site_content').select('content').eq('id','main').maybeSingle();if(readError)throw readError;
   const content={...siteContentDefaults,...(existing?.content||{})};for(const key of keys)content[key]=String(form.elements.namedItem(key)?.value??'').trim();
   const {error}=await cloud.from('paoyin_site_content').upsert({id:'main',content,updated_at:new Date().toISOString()},{onConflict:'id'});if(error)throw error;
   status.textContent='Berhasil disimpan. Tulisan website PAOYIN sudah diperbarui.';
  }catch(err){status.textContent='Gagal menyimpan: '+err.message}
  finally{button.disabled=false;button.textContent='Simpan Perubahan'}
 });
}

async function loadPromoSettings(){
 const host=document.querySelector('#promo-settings-panel');if(!host)return;
 host.innerHTML='<h2>Voucher PAOYIN</h2><p class="muted">Memuat pengaturan voucher…</p>';
 try{
  const [{data:buy3,error:e3},{data:buy2,error:e2},{data:state,error:es}]=await Promise.all([
   cloud.from('paoyin_promo_settings').select('*').eq('id',1).single(),
   cloud.from('paoyin_buy2_promo').select('*').eq('id',1).single(),
   cloud.from('paoyin_state').select('payload').eq('id','paoyin_main').single()
  ]);
  if(e3)throw e3;if(e2)throw e2;if(es)throw es;
  const products=Array.isArray(state?.payload?.products)?state.payload.products.filter(p=>p.active==='Aktif'): [];
  const dateState=(row)=>{const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});if(row.stopped_at)return 'Dihentikan';if(!row.launched_at)return 'Draft';if(row.end_date&&today>row.end_date)return 'Selesai';if(row.start_date&&today<row.start_date)return 'Terjadwal';return 'Sedang Berlangsung'};
  const buy3Status=dateState(buy3),buy2Status=dateState(buy2);
  const draftPromos=[
   ...(!buy3.launched_at&&!buy3.stopped_at&&buy3.promo_name?.trim()?[{key:'buy3',type:'Voucher 1',name:buy3.promo_name,start:buy3.start_date,end:buy3.end_date}]:[]),
   ...(!buy2.launched_at&&!buy2.stopped_at&&buy2.promo_name?.trim()?[{key:'buy2',type:'Voucher 2',name:buy2.promo_name,start:buy2.start_date,end:buy2.end_date}]:[])
  ];
  const draftList=draftPromos.length?draftPromos.map(d=>'<article class="panel" style="padding:12px;margin:8px 0;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap"><div><b>'+esc(d.name)+'</b><p class="muted">'+d.type+' · Draft</p><small class="muted">'+esc(d.start||'—')+' sampai '+esc(d.end||'—')+'</small></div><button class="btn dark" type="button" onclick="launchPromo(\''+d.key+'\')">LAUNCH PROMO</button></article>').join(''):'<p class="muted">Belum ada promo berstatus Draft. Simpan pengaturan promo untuk memasukkannya ke daftar ini.</p>';
  const productChoices=products.map(p=>'<label class="check-row" style="display:flex;gap:9px;align-items:center;padding:7px 0"><input type="checkbox" name="eligible_product_ids" value="'+esc(p.id)+'" '+((buy2.eligible_product_ids||[]).includes(p.id)?'checked':'')+'> '+esc(p.name)+' <span class="muted">('+money(Number(p.price)||0)+')</span></label>').join('')||'<p class="muted">Belum ada menu aktif.</p>';
  const rewardChoices='<option value="">Pilih menu gratis</option>'+products.map(p=>'<option value="'+esc(p.id)+'" '+(buy3.reward_product_id===p.id?'selected':'')+'>'+esc(p.name)+' ('+money(Number(p.price)||0)+')</option>').join('');
  host.innerHTML='<h2>Voucher PAOYIN</h2><p class="muted">Atur voucher di sini. Menyimpan pengaturan hanya membuat Draft. Voucher baru tampil kepada pelanggan setelah kamu menekan LAUNCH PROMO pada kartu di Daftar Draft Promo. Periode berjalan otomatis sesuai tanggal (WIB).</p>'+
   '<section class="panel" style="padding:14px;margin:14px 0"><h3>Daftar Draft Promo</h3><p class="muted">Daftar promo yang sudah disimpan sebagai Draft dan belum diluncurkan.</p>'+draftList+'</section>'+
   '<section class="panel" style="padding:14px;margin:14px 0"><h3>Voucher 1</h3><p class="muted">Status: <b>'+buy3Status+'</b></p><form id="promo-settings-form" class="entry-form" onsubmit="savePromoSettings(event)"><label>Nama Promo</label><input class="field" type="text" name="promo_name" maxlength="80" value="'+esc(buy3.promo_name||'')+'" placeholder="Tulis nama promo" required><div class="grid"><div><label>Tanggal mulai</label><input class="field" type="date" name="start_date" value="'+esc(buy3.start_date||'')+'" required></div><div><label>Tanggal berakhir</label><input class="field" type="date" name="end_date" value="'+esc(buy3.end_date||'')+'" required></div></div><label>Minimal item berbayar</label><input class="field" type="number" name="min_items" min="1" max="100" value="'+Number(buy3.min_items||3)+'" required><label>Menu yang gratis</label><select class="field" name="reward_product_id" required>'+rewardChoices+'</select><small class="muted">Menu ini otomatis masuk ke keranjang pelanggan setelah Voucher 1 dipakai.</small><p id="promo-settings-status" class="muted">Simpan sebagai Draft sebelum meluncurkan.</p><button class="btn dark" type="submit">Simpan Draft</button> <button class="btn" type="button" onclick="endPromo(\'buy3\')">Akhiri Promo</button></form></section>'+
   '<section class="panel" style="padding:14px;margin:14px 0"><h3>Voucher 2</h3><p class="muted">Status: <b>'+buy2Status+'</b>. Dua item boleh berbeda, asalkan keduanya termasuk menu yang dicentang.</p><form id="buy2-promo-form" class="entry-form" onsubmit="saveBuy2PromoSettings(event)"><label>Nama Promo</label><input class="field" type="text" name="promo_name" maxlength="80" value="'+esc(buy2.promo_name||'')+'" placeholder="Tulis nama promo" required><div class="grid"><div><label>Tanggal mulai</label><input class="field" type="date" name="start_date" value="'+esc(buy2.start_date||'')+'" required></div><div><label>Tanggal berakhir</label><input class="field" type="date" name="end_date" value="'+esc(buy2.end_date||'')+'" required></div></div><label>Harga untuk setiap 2 item (Rp)</label><input class="field" type="number" name="bundle_price" min="1" step="1" value="'+Number(buy2.bundle_price||19000)+'" required><label>Menu yang ikut voucher</label><div style="border:1px solid #ddd;border-radius:10px;padding:10px;max-height:260px;overflow:auto">'+productChoices+'</div><p class="muted">Pilih minimal satu menu. Pelanggan boleh menggabungkan dua menu berbeda dari pilihan ini.</p><p id="buy2-promo-status" class="muted">Simpan sebagai Draft sebelum meluncurkan.</p><button class="btn dark" type="submit">Simpan Draft</button> <button class="btn" type="button" onclick="endPromo(\'buy2\')">Akhiri Promo</button></form></section>';
 }catch(err){host.innerHTML='<h2>Voucher PAOYIN</h2><p class="muted">Pengaturan voucher belum dapat dimuat: '+esc(err.message)+'</p>'}
}
async function savePromoSettings(event){
 event.preventDefault();const form=event.currentTarget,status=form.querySelector('#promo-settings-status');
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){alert('Hanya Owner dan Manager yang dapat mengelola promo.');return}
 const promoName=form.elements.promo_name.value.trim(),start=form.elements.start_date.value,end=form.elements.end_date.value,min=Number(form.elements.min_items.value),rewardId=form.elements.reward_product_id.value;
 if(!promoName||promoName.length>80||!start||!end||end<start||!Number.isInteger(min)||min<1||min>100||!rewardId){alert('Isi Nama Promo, periode, minimal item, dan pilih menu gratis.');return}
 const button=form.querySelector('[type="submit"]');button.disabled=true;
 try{const {data:state,error:stateError}=await cloud.from('paoyin_state').select('payload').eq('id','paoyin_main').single();if(stateError)throw stateError;const rewardProduct=(state?.payload?.products||[]).find(p=>p.id===rewardId&&p.active==='Aktif');if(!rewardProduct)throw new Error('Menu gratis sudah tidak aktif. Pilih menu aktif lainnya.');
 const {error}=await cloud.from('paoyin_promo_settings').update({promo_name:promoName,reward_product_id:rewardProduct.id,reward_product_name:rewardProduct.name,enabled:false,launched_at:null,stopped_at:null,start_date:start,end_date:end,min_items:min,updated_at:new Date().toISOString(),updated_by:cloudUser?.id||null}).eq('id',1);if(error)throw error;if(status)status.textContent='Draft tersimpan. Tekan LAUNCH PROMO jika sudah siap.';await loadPromoSettings();alert('Draft berhasil disimpan.')}
 catch(err){if(status)status.textContent='Gagal menyimpan: '+err.message;alert('Gagal menyimpan: '+err.message)}
 finally{button.disabled=false}
}
async function saveBuy2PromoSettings(event){
 event.preventDefault();const form=event.currentTarget,status=form.querySelector('#buy2-promo-status');
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){alert('Hanya Owner dan Manager yang dapat mengelola promo.');return}
 const promoName=form.elements.promo_name.value.trim(),start=form.elements.start_date.value,end=form.elements.end_date.value,price=Number(form.elements.bundle_price.value),ids=[...form.querySelectorAll('input[name="eligible_product_ids"]:checked')].map(x=>x.value);
 if(!promoName||promoName.length>80||!start||!end||end<start||!Number.isInteger(price)||price<1||!ids.length){alert('Isi Nama Promo, periode, harga paket, dan pilih minimal satu menu promo.');return}
 const button=form.querySelector('[type="submit"]');button.disabled=true;
 try{const {error}=await cloud.from('paoyin_buy2_promo').update({promo_name:promoName,bundle_price:price,eligible_product_ids:ids,start_date:start,end_date:end,launched_at:null,stopped_at:null,updated_at:new Date().toISOString(),updated_by:cloudUser?.id||null}).eq('id',1);if(error)throw error;if(status)status.textContent='Draft tersimpan. Tekan LAUNCH PROMO jika sudah siap.';await loadPromoSettings();alert('Draft berhasil disimpan.')}
 catch(err){if(status)status.textContent='Gagal menyimpan: '+err.message;alert('Gagal menyimpan: '+err.message)}
 finally{button.disabled=false}
}
async function launchPromo(key){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){alert('Hanya Owner dan Manager yang dapat mengelola promo.');return}
 if(!confirm('Luncurkan voucher ini? Pelanggan akan dapat melihatnya sesuai tanggal mulai.'))return;
 const table=key==='buy3'?'paoyin_promo_settings':'paoyin_buy2_promo';const {data:promo,error:readError}=await cloud.from(table).select('promo_name').eq('id',1).single();if(readError||!promo?.promo_name?.trim()){alert(readError?'Nama promo belum dapat diperiksa: '+readError.message:'Isi dan simpan Nama Promo terlebih dahulu.');return}
 const now=new Date().toISOString();let result;
 if(key==='buy3')result=await cloud.from('paoyin_promo_settings').update({enabled:true,launched_at:now,stopped_at:null,updated_at:now}).eq('id',1);
 else result=await cloud.from('paoyin_buy2_promo').update({launched_at:now,stopped_at:null,updated_at:now}).eq('id',1);
 if(result.error){alert('Voucher gagal diluncurkan: '+result.error.message);return}
 alert('Voucher berhasil diluncurkan!');loadPromoSettings();
}
async function endPromo(key){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){alert('Hanya Owner dan Manager yang dapat mengelola promo.');return}
 if(!confirm('Akhiri voucher ini sekarang?'))return;
 const now=new Date().toISOString();let result;
 if(key==='buy3')result=await cloud.from('paoyin_promo_settings').update({enabled:false,stopped_at:now,updated_at:now}).eq('id',1);
 else result=await cloud.from('paoyin_buy2_promo').update({stopped_at:now,updated_at:now}).eq('id',1);
 if(result.error){alert('Voucher gagal diakhiri: '+result.error.message);return}
 alert('Voucher sudah dihentikan.');loadPromoSettings();
}

function announcementDateValue(value){if(!value)return '';const d=new Date(value);return Number.isNaN(d.getTime())?'':new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function announcementDateLabel(value){return value?new Date(value).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}):'Tanpa batas'}
async function loadAnnouncements(){
 const host=document.querySelector('#announcement-list');if(!host)return;
 host.innerHTML='<p class="muted">Memuat pengumuman…</p>';
 const {data,error}=await cloud.from('paoyin_announcements').select('*').order('created_at',{ascending:false});
 if(error){host.innerHTML=note('Pengumuman gagal dimuat: '+esc(error.message));return}
 host.innerHTML=(data||[]).map(a=>'<article class="announcement-admin-card"><div class="announcement-admin-top"><div><b>'+esc(a.title)+'</b><p class="muted">'+(a.display_type==='popup'?'Popup':'Banner')+' · '+(a.audience==='all'?'Semua Paople':a.audience==='member'?'Member login':'Pengunjung belum login')+'</p></div><span class="announcement-status '+(a.active?'is-active':'')+'">'+(a.active?'Aktif':'Draft / Nonaktif')+'</span></div><p>'+esc(a.body)+'</p><small class="muted">Jadwal: '+announcementDateLabel(a.starts_at)+' — '+announcementDateLabel(a.ends_at)+'</small><div class="announcement-admin-actions"><button class="btn" type="button" onclick="editAnnouncement(\''+a.id+'\')">Edit</button><button class="btn" type="button" onclick="toggleAnnouncement(\''+a.id+'\','+(!a.active)+')">'+(a.active?'Nonaktifkan':'Aktifkan')+'</button><button class="btn danger" type="button" onclick="deleteAnnouncement(\''+a.id+'\')">Hapus</button></div></article>').join('')||note('Belum ada pengumuman. Buat pengumuman pertama untuk Paople.');
}
function resetAnnouncementForm(){const f=document.querySelector('#announcement-form');if(!f)return;f.reset();f.elements.announcement_id.value='';f.elements.display_type.value='popup';f.elements.audience.value='all';f.elements.button_action.value='referral';f.elements.active.checked=false;const title=document.querySelector('#announcement-form-title');if(title)title.textContent='Buat Pengumuman'}
async function editAnnouncement(id){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Hanya Owner dan Manager yang dapat mengelola pengumuman.');
 const {data,error}=await cloud.from('paoyin_announcements').select('*').eq('id',id).single();if(error||!data)return alert('Pengumuman tidak ditemukan.');
 const f=document.querySelector('#announcement-form');if(!f)return;
 f.elements.announcement_id.value=data.id;f.elements.title.value=data.title;f.elements.body.value=data.body;f.elements.button_label.value=data.button_label;f.elements.button_action.value=data.button_action;f.elements.display_type.value=data.display_type;f.elements.audience.value=data.audience;f.elements.starts_at.value=announcementDateValue(data.starts_at);f.elements.ends_at.value=announcementDateValue(data.ends_at);f.elements.active.checked=!!data.active;
 document.querySelector('#announcement-form-title').textContent='Edit Pengumuman';f.scrollIntoView({behavior:'smooth',block:'start'});
}
async function toggleAnnouncement(id,active){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
 const {error}=await cloud.from('paoyin_announcements').update({active,updated_at:new Date().toISOString()}).eq('id',id);
 if(error)return alert('Status pengumuman gagal diubah: '+error.message);await loadAnnouncements();
}
async function deleteAnnouncement(id){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
 if(!confirm('Hapus pengumuman ini?'))return;
 const {error}=await cloud.from('paoyin_announcements').delete().eq('id',id);
 if(error)return alert('Pengumuman gagal dihapus: '+error.message);await loadAnnouncements();
}
function pengumuman(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML='<div class="panel"><h2>Pengumuman</h2><p class="muted">Hanya Owner dan Manager yang dapat membuat atau mengubah pengumuman.</p></div>';return}
 app.innerHTML=note('Kelola informasi yang akan tampil di website pelanggan PAOYIN. Pengumuman yang dijadwalkan hanya muncul selama periode aktif.')+'<section class="panel announcement-editor"><h2 id="announcement-form-title">Buat Pengumuman</h2><form id="announcement-form" class="entry-form"><input type="hidden" name="announcement_id"><div class="form-field"><label>Judul pengumuman</label><input class="field" name="title" maxlength="100" required placeholder="Contoh: Ajak temanmu ke PAOYIN!"></div><div class="form-field"><label>Isi pengumuman</label><textarea class="field" name="body" rows="4" maxlength="1000" required placeholder="Tulis informasi yang ingin disampaikan kepada Paople."></textarea></div><div class="announcement-form-grid"><div class="form-field"><label>Tampilan</label><select class="field" name="display_type"><option value="popup">Popup</option><option value="banner">Banner</option></select></div><div class="form-field"><label>Ditampilkan kepada</label><select class="field" name="audience"><option value="all">Semua Paople</option><option value="member">Member yang login</option><option value="guest">Pengunjung belum login</option></select></div><div class="form-field"><label>Teks tombol</label><input class="field" name="button_label" maxlength="40" value="Ajak Teman Sekarang"></div><div class="form-field"><label>Aksi tombol</label><select class="field" name="button_action"><option value="referral">Buka fitur referral</option><option value="menu">Lihat menu</option><option value="none">Tanpa aksi</option></select></div><div class="form-field"><label>Mulai ditampilkan</label><input class="field" name="starts_at" type="datetime-local"></div><div class="form-field"><label>Berakhir ditampilkan</label><input class="field" name="ends_at" type="datetime-local"></div></div><label class="announcement-active"><input type="checkbox" name="active"> Aktifkan pengumuman</label><div class="announcement-form-actions"><button class="btn dark" type="submit">Simpan Pengumuman</button><button class="btn" type="button" onclick="resetAnnouncementForm()">Kosongkan Form</button></div></form></section><section class="panel"><h2>Daftar Pengumuman</h2><div id="announcement-list"><p class="muted">Memuat…</p></div></section>';
 const f=document.querySelector('#announcement-form');
 f.addEventListener('submit',async e=>{e.preventDefault();const d=new FormData(f),id=d.get('announcement_id'),starts=d.get('starts_at'),ends=d.get('ends_at');
  if(starts&&ends&&new Date(ends)<=new Date(starts))return alert('Waktu berakhir harus setelah waktu mulai.');
  const payload={title:String(d.get('title')||'').trim(),body:String(d.get('body')||'').trim(),button_label:String(d.get('button_label')||'').trim()||'Lihat selengkapnya',button_action:d.get('button_action'),display_type:d.get('display_type'),audience:d.get('audience'),starts_at:starts?new Date(starts).toISOString():null,ends_at:ends?new Date(ends).toISOString():null,active:f.elements.active.checked,updated_at:new Date().toISOString()};
  if(!payload.title||!payload.body)return alert('Judul dan isi pengumuman wajib diisi.');
  const result=id?await cloud.from('paoyin_announcements').update(payload).eq('id',id):await cloud.from('paoyin_announcements').insert({...payload,created_by:cloudUser?.id||null});
  if(result.error)return alert('Pengumuman gagal disimpan: '+result.error.message);
  alert('Pengumuman berhasil disimpan.');resetAnnouncementForm();await loadAnnouncements();
 });
 loadAnnouncements();
}

function promo(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML='<div class="panel"><h2>Promo</h2><p class="muted">Hanya Owner dan Manager yang dapat mengatur promo PAOYIN.</p></div>';return}
 app.innerHTML='<div class="panel" id="promo-settings-panel"><h2>Promo PAOYIN</h2><p class="muted">Memuat pengaturan promo…</p></div>';
 loadPromoSettings();
}

async function loadPaoyinPointRewards(){
 const host=document.querySelector('#point-rewards-list');if(!host)return;
 const {data,error}=await cloud.from('paoyin_point_rewards').select('*').order('created_at',{ascending:false});
 if(error){host.innerHTML=note('Gagal memuat hadiah: '+esc(error.message));return}
 const summary=r=>r.reward_type==='fixed_discount'?'Potongan langsung '+money(r.discount_amount):r.reward_type==='percent_discount'?'Potongan '+Number(r.discount_percent)+'% dari subtotal':r.reward_type==='free_menu'?'Gratis 1 menu: '+(r.menu_items||[]).map(x=>esc(x.name)).join(''): 'Gratis bundling: '+(r.menu_items||[]).map(x=>esc(x.name)+' ×'+Number(x.quantity||1)).join(' + ');
 const condition=r=>{const x=r.purchase_conditions||{type:'none'};return x.type==='minimum_items'?'Syarat: minimal '+Number(x.min_items||1)+' item':x.type==='minimum_spend'?'Syarat: minimal belanja '+money(x.min_spend):x.type==='specific_menu'?'Syarat: beli '+(x.menu_items||[]).map(m=>esc(m.name)+' ×'+Number(m.quantity||1)).join(' + '):'Tanpa syarat pembelian khusus'};
 host.innerHTML=(data||[]).map(r=>'<div class="panel" style="padding:12px;margin:10px 0"><div class="section-head"><b>'+esc(r.name)+'</b><span>'+(r.active?'Aktif':'Draft / Nonaktif')+'</span></div><p class="muted">'+esc(r.description||'')+'</p><p><b>'+Number(r.points_cost)+' poin</b> · berlaku '+Number(r.validity_days)+' hari</p><p class="muted"><b>Syarat:</b> '+condition(r)+'</p><p class="muted"><b>Hadiah:</b> '+summary(r)+'</p><div style="display:flex;gap:8px;flex-wrap:wrap">'+(!r.active?'<button class="btn point-icon-btn" type="button" aria-label="Edit draft" title="Edit draft" onclick="editPointReward(\''+r.id+'\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg><span>Edit</span></button>':'')+'<button class="btn point-icon-btn" type="button" aria-label="'+(r.active?'Nonaktifkan':'Aktifkan')+'" title="'+(r.active?'Nonaktifkan':'Aktifkan')+'" onclick="togglePointReward(\''+r.id+'\','+(!r.active)+')"><svg viewBox="0 0 24 24" aria-hidden="true">'+(r.active?'<path d="M6 6h12v12H6z"/>':'<path d="m8 5 11 7-11 7z"/>')+'</svg><span>'+(r.active?'Nonaktifkan':'Aktifkan')+'</span></button><button class="btn point-icon-btn danger" type="button" aria-label="Hapus hadiah" title="Hapus hadiah" onclick="deletePointReward(\''+r.id+'\',\''+esc(r.name).replace(/'/g,'&#39;')+'\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 5v5m4-5v5"/></svg><span>Hapus</span></button></div></div>').join('')||note('Belum ada hadiah tukar poin.');
}
async function editPointReward(id){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
 const {data:r,error}=await cloud.from('paoyin_point_rewards').select('*').eq('id',id).maybeSingle();
 if(error)return alert('Gagal memuat draft: '+error.message);
 if(!r)return alert('Draft hadiah tidak ditemukan.');
 if(r.active)return alert('Hanya hadiah berstatus Draft / Nonaktif yang dapat diedit.');
 const f=document.querySelector('#point-reward-form');if(!f)return;
 f.elements.reward_id.value=r.id;f.elements.name.value=r.name||'';f.elements.description.value=r.description||'';
 const condition=r.purchase_conditions||{type:'none'};
 f.elements.condition_type.value=condition.type||'none';togglePointRewardConditions(condition.type||'none');
 f.elements.min_items.value=condition.min_items||'';f.elements.min_spend.value=condition.min_spend||'';
 const required=condition.menu_items||[];
 f.querySelectorAll('input[name="required_menu"]').forEach(input=>{
  const item=required.find(x=>x.id===input.value);input.checked=!!item;
  if(item)input.closest('label').querySelector('[name="required_qty"]').value=Number(item.quantity||1);
 });
 f.elements.reward_type.value=r.reward_type||'fixed_discount';togglePointRewardFields(r.reward_type||'fixed_discount');
 f.elements.discount_amount.value=r.discount_amount||'';f.elements.discount_percent.value=r.discount_percent||'';
 const selected=r.menu_items||[];
 f.querySelectorAll('input[name="reward_menu"]').forEach(input=>{
  const item=selected.find(x=>x.id===input.value);input.checked=!!item;
  if(item)input.closest('label').querySelector('[name="reward_qty"]').value=Number(item.quantity||1);
 });
 f.elements.points_cost.value=r.points_cost||'';f.elements.validity_days.value=r.validity_days||30;
 document.querySelector('#point-reward-submit').textContent='Simpan Perubahan Draft';
 document.querySelector('#point-reward-cancel').hidden=false;
 f.scrollIntoView({behavior:'smooth',block:'start'});
}
function cancelEditPointReward(){
 const f=document.querySelector('#point-reward-form');if(!f)return;
 f.reset();f.elements.reward_id.value='';togglePointRewardFields('fixed_discount');togglePointRewardConditions('none');
 document.querySelector('#point-reward-submit').textContent='Simpan Hadiah sebagai Draft';
 document.querySelector('#point-reward-cancel').hidden=true;
}
async function deletePointReward(id,name){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Hanya Owner dan Manager yang dapat menghapus hadiah PAOYIN Poin.');
 const ok=confirm('Hapus hadiah "'+name+'"? Voucher yang belum dipakai dan masih berlaku akan dibatalkan, lalu poin pelanggan dikembalikan. Voucher yang sudah kedaluwarsa tidak mendapat pengembalian poin. Voucher yang sudah dipakai tidak berubah. Tindakan ini tidak bisa dibatalkan.');
 if(!ok)return;
 const {data,error}=await cloud.from('paoyin_point_rewards').delete().eq('id',id).select('id').maybeSingle();
 if(error)return alert('Gagal menghapus hadiah: '+error.message);
 if(!data)return alert('Hadiah tidak terhapus. Periksa kembali akses akun kamu.');
 alert('Hadiah berhasil dihapus. Voucher yang masih berlaku sudah dibatalkan dan poinnya dikembalikan. Voucher kedaluwarsa tidak mendapat pengembalian poin.');
 loadPaoyinPointRewards();
}
async function togglePointReward(id,active){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Hanya Owner dan Manager yang dapat mengelola PAOYIN Poin.');
 const {error}=await cloud.from('paoyin_point_rewards').update({active,updated_at:new Date().toISOString()}).eq('id',id);
 if(error)return alert('Gagal mengubah hadiah: '+error.message);loadPaoyinPointRewards();
}
function togglePointRewardFields(type){
 const menu=document.querySelector('#point-reward-menu-fields'),fixed=document.querySelector('#point-reward-fixed-fields'),percent=document.querySelector('#point-reward-percent-fields');
 if(menu)menu.hidden=!['free_menu','bundle'].includes(type);
 if(fixed)fixed.hidden=type!=='fixed_discount';
 if(percent)percent.hidden=type!=='percent_discount';
 const title=document.querySelector('#point-reward-menu-title');
 if(title)title.textContent=type==='free_menu'?'Pilih 1 menu yang digratiskan':'Pilih menu hadiah dan jumlahnya';
}
function togglePointRewardConditions(type){
 ['minimum_items','minimum_spend','specific_menu'].forEach(key=>{
  const el=document.querySelector('#point-condition-'+key);if(el)el.hidden=type!==key;
 });
}
async function savePointReward(event){
 event.preventDefault();if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
 const f=event.currentTarget,d=new FormData(f),type=String(d.get('reward_type')||'fixed_discount');
 const checked=[...f.querySelectorAll('input[name="reward_menu"]:checked')];
 const selected=checked.map(x=>({id:x.value,name:x.dataset.name,quantity:Math.max(1,Math.min(20,Number(x.closest('label').querySelector('[name="reward_qty"]').value)||1))}));
 if(type==='free_menu'&&(selected.length!==1||selected[0].quantity!==1))return alert('Untuk hadiah Gratis 1 Menu, pilih tepat satu menu dengan jumlah 1.');
 if(type==='bundle'&&!selected.length)return alert('Pilih minimal satu menu untuk hadiah bundling.');
 const amount=Number(d.get('discount_amount')||0),percent=Number(d.get('discount_percent')||0);
 if(type==='fixed_discount'&&(!Number.isInteger(amount)||amount<1))return alert('Masukkan nominal potongan yang valid.');
 if(type==='percent_discount'&&(!Number.isFinite(percent)||percent<=0||percent>100))return alert('Persentase potongan harus lebih dari 0 sampai maksimal 100%.');
 const conditionType=String(d.get('condition_type')||'none');
 let purchaseConditions={type:conditionType};
 if(conditionType==='minimum_items'){
  const minItems=Number(d.get('min_items'));if(!Number.isInteger(minItems)||minItems<1)return alert('Jumlah minimal item harus minimal 1.');
  purchaseConditions.min_items=minItems;
 }else if(conditionType==='minimum_spend'){
  const minSpend=Number(d.get('min_spend'));if(!Number.isInteger(minSpend)||minSpend<1)return alert('Minimal belanja harus lebih dari Rp0.');
  purchaseConditions.min_spend=minSpend;
 }else if(conditionType==='specific_menu'){
  const required=[...f.querySelectorAll('input[name="required_menu"]:checked')].map(x=>({id:x.value,name:x.dataset.name,quantity:Math.max(1,Math.min(20,Number(x.closest('label').querySelector('[name="required_qty"]').value)||1))}));
  if(!required.length)return alert('Pilih menu yang wajib dibeli sebagai syarat.');
  purchaseConditions.menu_items=required;
 }
 const editingId=String(d.get('reward_id')||'').trim();
 const payload={name:String(d.get('name')||'').trim(),description:String(d.get('description')||'').trim(),reward_type:type,menu_items:['free_menu','bundle'].includes(type)?selected:[],purchase_conditions:purchaseConditions,discount_amount:type==='fixed_discount'?amount:0,discount_percent:type==='percent_discount'?percent:0,points_cost:Number(d.get('points_cost')),validity_days:Number(d.get('validity_days')||30),active:false,created_by:cloudUser?.id};
 if(!payload.name||!Number.isInteger(payload.points_cost)||payload.points_cost<1||!Number.isInteger(payload.validity_days)||payload.validity_days<1||payload.validity_days>365)return alert('Periksa nama, jumlah poin, dan masa berlaku hadiah.');
 let error;
 if(editingId){
  const {data:existing,error:readError}=await cloud.from('paoyin_point_rewards').select('id,active').eq('id',editingId).maybeSingle();
  if(readError)return alert('Gagal memeriksa hadiah: '+readError.message);
  if(!existing)return alert('Hadiah tidak ditemukan.');
  if(existing.active)return alert('Hadiah aktif tidak dapat diedit. Nonaktifkan terlebih dahulu.');
  ({error}=await cloud.from('paoyin_point_rewards').update({...payload,updated_at:new Date().toISOString()}).eq('id',editingId));
 }else ({error}=await cloud.from('paoyin_point_rewards').insert(payload));
 if(error)return alert('Hadiah gagal disimpan: '+error.message);
 f.reset();togglePointRewardFields('fixed_discount');togglePointRewardConditions('none');f.querySelector('[name="reward_id"]').value='';document.querySelector('#point-reward-submit').textContent='Simpan Hadiah sebagai Draft';document.querySelector('#point-reward-cancel').hidden=true;alert(editingId?'Perubahan draft hadiah berhasil disimpan.':'Hadiah PAOYIN Poin tersimpan sebagai Draft. Aktifkan saat siap ditampilkan.');loadPaoyinPointRewards();
}

// Member tier rewards are configurable from the Loyalty management page.
async function loyalitas(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML='<div class="panel"><h2>Loyalitas Pelanggan</h2><p class="muted">Hanya Owner dan Manager yang dapat mengelola program loyalitas.</p></div>';return}
 app.innerHTML=note('Atur cara pelanggan mendapatkan PAOYIN Poin. Program di sini terpisah dari penukaran hadiah PAOYIN Poin dan promo/voucher. Perubahan pengaturan tersimpan di database PAOYIN.')+'<div id="loyalty-program-list">Memuat program loyalitas…</div>';
 const {data,error}=await cloud.from('paoyin_loyalty_programs').select('*').order('program_key');
 const host=document.querySelector('#loyalty-program-list');if(!host)return;
 if(error){host.innerHTML=note('Program loyalitas gagal dimuat: '+esc(error.message));return}
 const configs={
 birthday:{intro:'Minta tanggal dan bulan saja di profil pelanggan. Tidak meminta tahun lahir.',fields:[['points','Poin bonus ulang tahun','number']],hint:'Otomatis satu kali setiap tahun. Tanggal 29 Februari mendapat bonus pada 28 Februari di tahun non-kabisat.'},
 review:{intro:'Poin dihitung berdasarkan bintang pada ulasan pesanan yang berhasil dikirim.',fields:[['points','Poin per bintang','number']],hint:'Contoh: 5 bintang = 5 poin. Satu ulasan per pesanan.'},
 referral:{intro:'Setiap pelanggan memiliki kode ajak teman. Bonus baru diberikan setelah teman menyelesaikan transaksi pertamanya.',fields:[['referrer_points','Poin untuk pemberi kode','number'],['new_customer_points','Poin untuk teman baru','number']],hint:'Satu akun teman baru hanya boleh menghasilkan bonus referral satu kali.'},
 visits:{intro:'Bonus diberikan berdasarkan transaksi yang berstatus selesai dalam satu bulan kalender.',fields:[['completed_orders','Target transaksi selesai','number'],['points','Bonus poin','number']],hint:'Target dihitung ulang setiap awal bulan.'},
 loyal_customer:{intro:'Apresiasi tambahan saat pelanggan mencapai target transaksi selesai.',fields:[['completed_orders','Target transaksi selesai','number'],['points','Bonus poin','number']],hint:'Target awal berlaku sepanjang masa akun pelanggan; bisa diubah.'},
 manual:{intro:'Owner/Manager dapat memberi poin khusus dan wajib mencatat alasan pemberian.',fields:[],hint:'Jumlah poin ditentukan saat admin memberikan poin kepada pelanggan.'},
 member_tiers:{intro:'Tingkatan member dihitung dari total poin positif yang pernah dikumpulkan. Penukaran poin tidak menurunkan status.',fields:[],hint:'Atur nama dan batas minimal poin. Poin refund tidak dihitung sebagai poin baru.'}
 };
 host.innerHTML=(data||[]).map(p=>{
  const cfg=configs[p.program_key];if(!cfg)return '';
  const rules=p.rules||{};
  const fields=cfg.fields.map(([key,label,type])=>'<label>'+label+'</label><input class="field loyalty-rule" data-key="'+key+'" type="'+type+'" min="0" step="1" value="'+Number(key==='points'?p.points:(rules[key]??0))+'" required>').join('');
  const tierDefaults=[{name:'Okelah',min_points:0,rewards:{}},{name:'Ciamik',min_points:100,rewards:{upgrade_points:10,monthly_voucher:5000,monthly_voucher_enabled:true,exclusive_promo:true}},{name:'Haujek',min_points:300,rewards:{upgrade_points:30,monthly_voucher:10000,monthly_voucher_enabled:true,birthday_free_menu:true,exclusive_promo:true}}];
  const tierFields=p.program_key==='member_tiers'?(rules.levels||tierDefaults).map((level,index)=>{const reward=level.rewards||{};return '<div class="loyalty-tier-row"><h3>Tingkat '+(index+1)+'</h3><label>Nama Tingkat</label><input class="field loyalty-tier-name" maxlength="30" value="'+esc(level.name)+'" required><label>Minimal total poin</label><input class="field loyalty-tier-min" type="number" min="0" step="1" value="'+Number(level.min_points)+'" required><label>Bonus poin saat naik tingkat</label><input class="field loyalty-tier-upgrade" type="number" min="0" step="1" value="'+Number(reward.upgrade_points||0)+'" required><label><input class="loyalty-tier-voucher-enabled" type="checkbox" '+(reward.monthly_voucher_enabled?'checked':'')+'> Voucher diskon bulanan aktif</label><label>Nominal voucher bulanan (Rp)</label><input class="field loyalty-tier-voucher" type="number" min="0" step="1" value="'+Number(reward.monthly_voucher||0)+'" required><label><input class="loyalty-tier-birthday" type="checkbox" '+(reward.birthday_free_menu?'checked':'')+'> Gratis 1 menu pilihan saat ulang tahun</label><label><input class="loyalty-tier-exclusive" type="checkbox" '+(reward.exclusive_promo?'checked':'')+'> Akses promo khusus member</label></div>'}).join(''):' ';
  return '<section class="panel loyalty-card" data-program="'+esc(p.program_key)+'"><div class="section-head"><div><h2>'+esc(p.name)+'</h2><p class="muted">'+esc(p.description)+'</p></div><label class="check-row"><input class="loyalty-enabled" type="checkbox" '+(p.enabled?'checked':'')+'> Aktif</label></div><p>'+esc(cfg.intro)+'</p><div class="entry-form">'+fields+(tierFields||'')+'</div><p class="muted">'+esc(cfg.hint)+'</p><div class="actions"><button class="btn dark" type="button" onclick="saveLoyaltyProgram(\''+esc(p.program_key)+'\')">Simpan Pengaturan</button></div></section>';
 }).join('');
 host.insertAdjacentHTML('afterend','<section class="panel"><h2>Beri Poin Manual</h2><p class="muted">Khusus Owner dan Manager. Poin langsung masuk ke saldo pelanggan dan tercatat di riwayat dengan alasan pemberian.</p><form id="manual-loyalty-points-form" class="entry-form"><label>Email akun pelanggan</label><input class="field" name="customer_email" type="email" autocomplete="email" placeholder="email pelanggan" required><label>Jumlah poin</label><input class="field" name="points" type="number" min="1" max="100000" step="1" placeholder="Contoh: 10" required><label>Alasan pemberian</label><textarea class="field" name="reason" rows="2" minlength="3" maxlength="300" placeholder="Contoh: Kompensasi keterlambatan pesanan" required></textarea><button class="btn dark" type="submit">Berikan Poin</button></form></section>');
 document.querySelector('#manual-loyalty-points-form')?.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
  const form=event.currentTarget,button=form.querySelector('button[type="submit"]'),data=new FormData(form);
  const customer_email=String(data.get('customer_email')||'').trim(),points=Number(data.get('points')),reason=String(data.get('reason')||'').trim();
  if(!customer_email||!Number.isSafeInteger(points)||points<1||points>100000||reason.length<3)return alert('Periksa email, jumlah poin, dan alasan pemberian.');
  button.disabled=true;button.textContent='Memproses…';
  const {data:result,error}=await cloud.rpc('paoyin_admin_adjust_loyalty_points',{p_customer_email:customer_email,p_points:points,p_reason:reason});
  button.disabled=false;button.textContent='Berikan Poin';
  if(error)return alert('Poin belum diberikan: '+error.message);
  form.reset();
  alert('Berhasil! '+Number(result?.awarded||points).toLocaleString('id-ID')+' poin ditambahkan. Saldo terbaru: '+Number(result?.balance||0).toLocaleString('id-ID')+' poin.');
 });
 if(String(cloudMember?.role||'').toLowerCase()==='owner'){
  app.insertAdjacentHTML('beforeend','<section class="panel" id="birthday-correction-panel"><div class="section-head"><h2>Koreksi Ulang Tahun Pelanggan</h2><p class="muted">Khusus Owner. Pelanggan tidak dapat mengubah tanggal yang sudah disimpan; koreksi di sini akan mengganti tanggal resmi di akun pelanggan.</p></div><input class="field" id="birthday-correction-search" type="search" placeholder="Cari nama atau nomor HP pelanggan"><div id="birthday-correction-list">Memuat data ulang tahun…</div></section>');
  const birthdayHost=document.querySelector('#birthday-correction-list');
  const birthdaySearch=document.querySelector('#birthday-correction-search');
  let birthdayRows=[];
  const monthNames=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const renderBirthdayRows=()=>{
   const term=String(birthdaySearch?.value||'').trim().toLowerCase();
   const rows=birthdayRows.filter(row=>(String(row.customer_name||'')+' '+String(row.customer_phone||'')+' '+String(row.user_id||'')).toLowerCase().includes(term));
   if(!rows.length){birthdayHost.innerHTML='<p class="empty">'+(birthdayRows.length?'Tidak ada pelanggan yang cocok dengan pencarian.':'Belum ada pelanggan yang menyimpan tanggal ulang tahun.')+'</p>';return}
   birthdayHost.innerHTML='<div class="table-wrap"><table class="table"><thead><tr><th>Pelanggan</th><th>Ulang tahun tersimpan</th><th>Koreksi tanggal</th><th>Aksi</th></tr></thead><tbody>'+rows.map(row=>'<tr data-user-id="'+esc(row.user_id)+'"><td><strong>'+esc(row.customer_name||'Pelanggan')+'</strong><br><small>'+esc(row.customer_phone||String(row.user_id).slice(0,8))+'</small></td><td>'+Number(row.birthday_day)+' '+monthNames[Number(row.birthday_month)-1]+'</td><td><div class="birthday-correction-fields"><select class="field birthday-correction-day" aria-label="Tanggal ulang tahun">'+Array.from({length:31},(_,i)=>'<option value="'+(i+1)+'" '+(Number(row.birthday_day)===i+1?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select><select class="field birthday-correction-month" aria-label="Bulan ulang tahun">'+monthNames.map((m,i)=>'<option value="'+(i+1)+'" '+(Number(row.birthday_month)===i+1?'selected':'')+'>'+m+'</option>').join('')+'</select></div></td><td><button class="btn dark birthday-correction-save" type="button">Simpan koreksi</button></td></tr>').join('')+'</tbody></table></div>';
  };
  const loadBirthdayRows=async()=>{
   birthdayHost.textContent='Memuat data ulang tahun…';
   const {data,error}=await cloud.rpc('paoyin_admin_list_customer_birthdays');
   if(error){birthdayHost.innerHTML='<p class="muted">Data ulang tahun gagal dimuat: '+esc(error.message)+'</p>';return}
   birthdayRows=data||[];renderBirthdayRows();
  };
  birthdaySearch?.addEventListener('input',renderBirthdayRows);
  birthdayHost?.addEventListener('click',async event=>{
   const button=event.target.closest('.birthday-correction-save');if(!button)return;
   const row=button.closest('tr'),userId=row?.dataset.userId,month=Number(row?.querySelector('.birthday-correction-month')?.value),day=Number(row?.querySelector('.birthday-correction-day')?.value);
   if(!userId||!month||!day)return alert('Periksa tanggal ulang tahun.');
   const date=new Date(2000,month-1,day);if(date.getMonth()!==month-1||date.getDate()!==day)return alert('Tanggal tersebut tidak valid untuk bulan yang dipilih.');
   const customer=birthdayRows.find(item=>item.user_id===userId);
   if(!confirm('Koreksi tanggal ulang tahun '+(customer?.customer_name||'pelanggan ini')+' menjadi '+day+' '+monthNames[month-1]+'?'))return;
   button.disabled=true;button.textContent='Menyimpan…';
   const {error}=await cloud.rpc('paoyin_admin_correct_customer_birthday',{p_user_id:userId,p_birthday_month:month,p_birthday_day:day});
   if(error){button.disabled=false;button.textContent='Simpan koreksi';return alert('Koreksi belum berhasil: '+error.message)}
   alert('Tanggal ulang tahun pelanggan berhasil dikoreksi.');
   await loadBirthdayRows();
  });
  await loadBirthdayRows();
 }
}
async function saveLoyaltyProgram(key){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase()))return alert('Akses tidak diizinkan.');
 const card=document.querySelector('.loyalty-card[data-program="'+key+'"]');if(!card)return;
 const {data:existing,error:readError}=await cloud.from('paoyin_loyalty_programs').select('*').eq('program_key',key).maybeSingle();
 if(readError||!existing)return alert('Pengaturan program tidak ditemukan: '+(readError?.message||''));
 const rules={...(existing.rules||{})};let points=Number(existing.points||0);
 for(const input of card.querySelectorAll('.loyalty-rule')){
  const value=Number(input.value);
  if(!Number.isSafeInteger(value)||value<0)return alert('Isi jumlah poin dan target dengan bilangan bulat nol atau lebih.');
  const k=input.dataset.key;if(k==='points')points=value;else rules[k]=value;
 }
 if(key==='review'&&points<1)return alert('Poin per bintang minimal 1.');
 if(['visits','loyal_customer'].includes(key)&&(!Number.isInteger(rules.completed_orders)||rules.completed_orders<1))return alert('Target transaksi minimal 1.');
 if(key==='referral'&&(!Number.isInteger(rules.referrer_points)||!Number.isInteger(rules.new_customer_points)))return alert('Isi bonus untuk pemberi kode dan teman baru.');
 if(key==='member_tiers'){const names=[...card.querySelectorAll('.loyalty-tier-name')].map(x=>x.value.trim());const mins=[...card.querySelectorAll('.loyalty-tier-min')].map(x=>Number(x.value));const upgrade=[...card.querySelectorAll('.loyalty-tier-upgrade')].map(x=>Number(x.value));const vouchers=[...card.querySelectorAll('.loyalty-tier-voucher')].map(x=>Number(x.value));const oldLevels=rules.levels||[];if(names.length!==3||names.some(x=>!x)||new Set(names.map(x=>x.toLowerCase())).size!==3||mins.some((x,i)=>!Number.isSafeInteger(x)||x<0||(i>0&&x<=mins[i-1]))||upgrade.some(x=>!Number.isSafeInteger(x)||x<0)||vouchers.some(x=>!Number.isSafeInteger(x)||x<0))return alert('Isi tiga nama tingkat berbeda, batas poin berurutan, dan nominal hadiah yang valid.');rules.levels=names.map((name,i)=>({name,min_points:mins[i],rewards:{upgrade_points:upgrade[i],monthly_voucher:vouchers[i],monthly_voucher_enabled:card.querySelectorAll('.loyalty-tier-voucher-enabled')[i].checked,birthday_free_menu:card.querySelectorAll('.loyalty-tier-birthday')[i].checked,exclusive_promo:card.querySelectorAll('.loyalty-tier-exclusive')[i].checked}}));}
 const {error}=await cloud.from('paoyin_loyalty_programs').update({enabled:card.querySelector('.loyalty-enabled').checked,points,rules,updated_at:new Date().toISOString()}).eq('program_key',key);
 if(error)return alert('Pengaturan gagal disimpan: '+error.message);
 alert('Pengaturan '+existing.name+' berhasil disimpan.');await loyalitas();
}

async function poin(){
 if(!['owner','manager'].includes(String(cloudMember?.role||'').toLowerCase())){app.innerHTML='<div class="panel"><h2>PAOYIN Poin</h2><p class="muted">Hanya Owner dan Manager yang dapat mengelola pengaturan dan hadiah poin.</p></div>';return}
 const [{data:settings,error:e1},{data:state,error:e2}]=await Promise.all([cloud.from('paoyin_point_settings').select('*').eq('id',1).single(),cloud.from('paoyin_state').select('payload').eq('id','paoyin_main').single()]);
 if(e1||e2){app.innerHTML=note('Pengaturan poin belum dapat dimuat: '+esc((e1||e2).message));return}
 const products=(state?.payload?.products||[]).filter(p=>p.active==='Aktif');
 app.innerHTML='<div class="panel"><h2>Pengaturan PAOYIN Poin</h2><p class="muted">Setiap 1 item menu berbayar menghasilkan 1 poin. Poin diberikan setelah pesanan online lunas dan selesai, atau transaksi kasir berhasil dikaitkan ke akun customer.</p><form id="point-settings-form" class="entry-form"><label>Poin per item menu</label><input class="field" name="points_per_item" type="number" min="1" step="1" value="'+Number(settings.points_per_item||1)+'" required><label><input type="checkbox" name="enabled" '+(settings.enabled?'checked':'')+'> Program PAOYIN Poin aktif</label><button class="btn dark" type="submit">Simpan Pengaturan</button></form></div><div class="panel"><h2>Buat Hadiah PAOYIN Poin</h2><p class="muted">Pilih bentuk hadiah yang kamu inginkan. Harga dan menu hadiah akan dihitung otomatis saat pelanggan memakai voucher.</p><form id="point-reward-form" class="entry-form" onsubmit="savePointReward(event)"><input type="hidden" name="reward_id"><label>Nama Hadiah</label><input class="field" name="name" maxlength="80" required placeholder="Tulis nama hadiah"><label>Keterangan</label><textarea class="field" name="description" rows="2" placeholder="Keterangan hadiah (opsional)"></textarea><h3>Syarat Pembelian</h3><p class="muted">Atur syarat secara manual. Pilih satu jenis syarat, atau biarkan tanpa syarat khusus.</p><label>Syarat pembelian</label><select class="field" name="condition_type" onchange="togglePointRewardConditions(this.value)"><option value="none">Tidak ada syarat khusus</option><option value="minimum_items">Minimal jumlah item dalam keranjang</option><option value="minimum_spend">Minimal total belanja</option><option value="specific_menu">Wajib membeli menu tertentu</option></select><div id="point-condition-minimum_items" hidden><label>Minimal jumlah item</label><input class="field" name="min_items" type="number" min="1" step="1" placeholder="Contoh: 3"></div><div id="point-condition-minimum_spend" hidden><label>Minimal total belanja (Rp)</label><input class="field" name="min_spend" type="number" min="1" step="1" placeholder="Contoh: 50000"></div><div id="point-condition-specific_menu" hidden><label>Pilih menu yang wajib dibeli dan jumlahnya</label><div class="grid">'+products.map(p=>'<label class="check-row"><input type="checkbox" name="required_menu" value="'+esc(p.id)+'" data-name="'+esc(p.name)+'"> '+esc(p.name)+' <input class="field" style="max-width:90px" name="required_qty" data-product-id="'+esc(p.id)+'" type="number" min="1" max="20" value="1" aria-label="Jumlah '+esc(p.name)+'"></label>').join('')+'</div></div><h3>Hadiah yang Diberikan</h3><label>Jenis Hadiah</label><select class="field" name="reward_type" onchange="togglePointRewardFields(this.value)"><option value="fixed_discount">Potongan harga nominal (Rp)</option><option value="percent_discount">Potongan harga persentase (%)</option><option value="free_menu">Gratis 1 menu</option><option value="bundle">Gratis bundling beberapa menu</option></select><div id="point-reward-fixed-fields"><label>Nominal potongan (Rp)</label><input class="field" name="discount_amount" type="number" min="1" step="1" placeholder="Contoh: 10000"></div><div id="point-reward-percent-fields" hidden><label>Persentase potongan (%)</label><input class="field" name="discount_percent" type="number" min="1" max="100" step="1" placeholder="Contoh: 20"></div><div id="point-reward-menu-fields" hidden><label id="point-reward-menu-title">Pilih menu hadiah dan jumlahnya</label><p class="muted">Pilih menu aktif dan jumlah yang diberikan gratis. Menu hadiah otomatis ditambahkan saat voucher digunakan.</p><div class="grid">'+products.map(p=>'<label class="check-row"><input type="checkbox" name="reward_menu" value="'+esc(p.id)+'" data-name="'+esc(p.name)+'"> '+esc(p.name)+' <input class="field" style="max-width:90px" name="reward_qty" type="number" min="1" max="20" value="1" aria-label="Jumlah gratis '+esc(p.name)+'"></label>').join('')+'</div></div><label>Poin yang diperlukan</label><input class="field" name="points_cost" type="number" min="1" step="1" required placeholder="Contoh: 100"><label>Masa berlaku voucher (hari setelah ditukar)</label><input class="field" name="validity_days" type="number" min="1" max="365" value="30" required><button class="btn dark" id="point-reward-submit" type="submit">Simpan Hadiah sebagai Draft</button><button class="btn" id="point-reward-cancel" type="button" onclick="cancelEditPointReward()" hidden>Batal Edit</button></form></div><div class="panel"><h2>Daftar Hadiah Tukar Poin</h2><div id="point-rewards-list">Memuat hadiah…</div></div>';
 document.querySelector('#point-settings-form').onsubmit=async e=>{e.preventDefault();const d=new FormData(e.currentTarget);const {error}=await cloud.from('paoyin_point_settings').update({points_per_item:Number(d.get('points_per_item')),enabled:d.get('enabled')==='on',updated_at:new Date().toISOString(),updated_by:cloudUser?.id}).eq('id',1);if(error)alert('Gagal menyimpan: '+error.message);else alert('Pengaturan PAOYIN Poin berhasil disimpan.')};
 loadPaoyinPointRewards();
}

function sendBaristaWhatsApp(button){
 const kind=button?.dataset?.kind,orderId=button?.dataset?.orderId;
 const order=(window.__paoyinBaristaOrders||{})[kind+':'+orderId];
 if(!order)return alert('Detail pesanan tidak ditemukan. Muat ulang Antrean Barista.');
 const items=(order.items||[]).map(i=>{
  const qty=Number(i.qty??i.quantity??0);
  const variant=i.variantLabel||Object.entries(i.options||{}).map(([k,v])=>k+': '+v).join(', ');
  return '- '+(i.name||'Menu')+' × '+qty+(variant?' ('+variant+')':'');
 }).join('\n');
 const fulfillment=order.fulfillment==='delivery'?'Pesan antar':order.fulfillment==='dine_in'?'Makan di tempat':'Ambil di kedai';
 const when=order.created?new Date(order.created).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}):'-';
 const address=order.fulfillment==='delivery'?(order.delivery_address||'Alamat pengantaran belum tercatat'):'';
 const message=['*PESANAN PAOYIN*','', 'Antrean: '+(order.code||order.id),'Atas nama: '+(order.customer||'Customer umum'),'Sumber: '+(order.kind==='online'?'Website':'Kasir'),'Jenis: '+fulfillment,address?'*Alamat pengantaran:* '+address:'','*Rincian pesanan:*',items||'- Rincian menu tidak tersedia',order.note||order.notes?'Catatan: '+(order.note||order.notes):'', '', 'Total: '+money(order.total),'Pembayaran: Lunas','Waktu: '+when+' WIB','','Silakan proses sesuai antrean. Terima kasih!'].filter(Boolean).join('\n');
 const url='https://wa.me/?text='+encodeURIComponent(message);
 window.open(url,'_blank','noopener');
 db.settings=db.settings||{};db.settings.baristaWhatsappLog=db.settings.baristaWhatsappLog||{};
 db.settings.baristaWhatsappLog[kind+':'+orderId]=new Date().toISOString();
 save();
 if(current==='barista')barista();
}
function pengaturan(){
 const user=cloudUser?.email||'Tidak masuk',payment=db.payment||{};
 const legacy=payment.accounts?.length?payment.accounts:[{bank_name:payment.bankName||'Mandiri',account_name:payment.accountName||'',account_number:payment.accountNumber||''}];
 const accounts=[legacy[0]||{},legacy[1]||{}];
 const bankOptions=(value)=>['<option value="">Pilih nama bank</option>','<option value="BCA" '+(value==='BCA'?'selected':'')+'>BCA</option>','<option value="Mandiri" '+(value==='Mandiri'?'selected':'')+'>Bank Mandiri</option>'].join('');
 const accountFields=(a,i)=>'<div class="panel" style="padding:14px;margin:12px 0"><h3>Rekening '+(i+1)+'</h3><label>Nama bank</label><select class="field" name="bankName'+i+'">'+bankOptions(a.bank_name||'')+'</select><label>Nama pemilik rekening</label><input class="field" name="accountName'+i+'" value="'+esc(a.account_name||'')+'" placeholder="Nama sesuai rekening"><label>Nomor rekening</label><input class="field" name="accountNumber'+i+'" value="'+esc(a.account_number||'')+'" inputmode="numeric" placeholder="Masukkan nomor rekening"></div>';
 app.innerHTML='<div class="panel"><h2>Operasional Kedai</h2><p class="muted">Atur jam buka, libur khusus, dan jadwal tutup rutin. Perubahan otomatis terlihat di website pelanggan.</p><div id="operational-settings-controls"><p class="muted">Memuat pengaturan operasional…</p></div></div><div class="panel"><h2>Rekening bank PAOYIN</h2><p class="muted">Atur hingga dua rekening bank yang dapat dipilih pelanggan untuk pembayaran.</p><form id="bank-accounts-settings" class="entry-form">'+accountFields(accounts[0],0)+accountFields(accounts[1],1)+'<label>Instruksi pembayaran</label><textarea class="field" name="instructions">'+esc(payment.instructions||'Transfer sesuai total pesanan, lalu konfirmasi ke WhatsApp PAOYIN.')+'</textarea><button class="btn dark" type="submit">Simpan rekening bank</button></form></div><div class="panel"><h2>WhatsApp tujuan</h2><p class="muted">Nomor ini digunakan sebagai tujuan konfirmasi pesanan dan pengiriman bukti transfer dari website pemesanan. Pengaturannya terpisah dari rekening bank.</p><form id="whatsapp-settings" class="entry-form"><label>Nomor WhatsApp tujuan</label><input class="field" name="whatsapp" type="tel" inputmode="tel" value="'+esc(payment.whatsapp||'')+'" placeholder="Contoh: 087753331158"><button class="btn dark" type="submit">Simpan nomor WhatsApp</button></form></div><div class="panel"><h2>Akun PAOYIN</h2><p>Akun aktif: <b>'+esc(user)+'</b></p><p class="muted">Peran: <b>'+esc(({owner:'Owner',manager:'Manager',operational:'Operasional (Kasir + Barista)',viewer:'Viewer'}[cloudMember?.role]||cloudMember?.role||'-'))+'</b>. Data tersimpan di database pusat dan tersedia di perangkat lain untuk akun yang sudah diizinkan.</p><p class="muted" id="sync-status">'+esc(syncStatus)+'</p><div class="actions"><button class="btn dark" type="button" onclick="syncCloudNow()">Sinkronkan sekarang</button><button class="btn" type="button" onclick="pullFromCloud()">Ambil data terbaru</button><button class="btn" type="button" onclick="backup()">Unduh cadangan JSON</button></div></div><div class="panel"><h2>Perangkat</h2><p>Setiap laptop atau HP masuk dengan Gmail masing-masing yang sudah didaftarkan. Perubahan akan disinkronkan otomatis; koneksi internet diperlukan.</p><p class="muted">Jika dua perangkat mengubah data pada saat bersamaan, aplikasi akan menahan penimpaan dan meminta pemuatan data terbaru agar transaksi tidak hilang.</p></div>'+(cloudMember?.role==='owner'?'<div class="panel access-panel"><div class="access-heading"><div><h2>Akses pengguna</h2><p class="muted">Kelola siapa saja yang dapat masuk ke PAOYIN MANAGEMENT dan atur batas aksesnya.</p></div><span class="access-owner">OWNER</span></div><form id="paoyin-member-form" class="member-add-form" onsubmit="submitPaoyinMember(event)"><label>Tambah pengguna baru</label><div class="member-form-grid"><input class="field" id="new-member-email" type="email" placeholder="nama@gmail.com" required><select class="field" id="new-member-role"><option value="operational">Operasional (Kasir + Barista)</option><option value="manager">Manager</option><option value="viewer">Viewer</option></select><button class="btn dark" type="submit">Tambah akses</button></div><p class="muted">Gunakan alamat Gmail yang akan dipakai pengguna untuk login Google.</p></form><div class="member-list-head"><b>Daftar pengguna</b><button class="btn" type="button" onclick="loadPaoyinMembers()">Muat ulang</button></div><div id="paoyin-members-list">Memuat daftar pengguna…</div></div>':'');
 loadDashboardOperationalSettings();
 if(cloudMember?.role==='owner'){loadPaoyinMembers();}
}
function orderWasPlacedAfterHours(createdAt){
 const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(createdAt));
 const values=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const minutes=Number(values.hour)*60+Number(values.minute),closeMinutes=values.weekday==='Sat'?780:960;
 return minutes<540||minutes>=closeMinutes;
}


const PAOYIN_VAPID_PUBLIC_KEY='BJ0ErZV7n0_tvaDBrBmJ5pk2d6fH0CUUqeDPKykWv27zaCPFv_V1ax__3N_eyiVFzml5tHz1JoeanfWT8C8NW78';
let paoyinPushRegistration=null;
function paoyinBase64UrlBytes(value){
 const padding='='.repeat((4-value.length%4)%4);
 const raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
function paoyinPushButton(){
 if(!['owner','manager'].includes(cloudMember?.role))return;
 const host=document.querySelector('.top-right');if(!host||document.querySelector('#push-notification-toggle'))return;
 const b=document.createElement('button');b.id='push-notification-toggle';b.type='button';b.className='push-notification-toggle';
 b.setAttribute('aria-label','Aktifkan notifikasi pesanan');b.title='Aktifkan notifikasi pesanan';
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="push-notification-count" id="push-notification-count">0</span>';
 b.addEventListener('click',enablePaoyinPushNotifications);host.insertBefore(b,host.querySelector('#sync-status-pill'));
}
async function setupPaoyinPushNotifications(){
 if(!['owner','manager'].includes(cloudMember?.role)||!cloudUser?.email)return;
 paoyinPushButton();
 if(!('serviceWorker' in navigator))return;
 try{
  paoyinPushRegistration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  await paoyinPushRegistration.update().catch(()=>{});
  navigator.serviceWorker.addEventListener('message',event=>{
   if(event.data?.type==='PAOYIN_OPEN_ORDERS')page('pesanan');
   if(event.data?.type==='PAOYIN_REFRESH_BADGE')refreshPaoyinOrderBadge();
  });
  await refreshPaoyinOrderBadge();
  const existing=await paoyinPushRegistration.pushManager.getSubscription();
  if(existing){const b=document.querySelector('#push-notification-toggle');if(b){b.classList.add('is-enabled');b.title='Notifikasi pesanan aktif';b.setAttribute('aria-label','Notifikasi pesanan aktif')}}
  if(!window.__paoyinBadgeRefreshTimer)window.__paoyinBadgeRefreshTimer=setInterval(refreshPaoyinOrderBadge,15000);
 }catch(e){console.warn('Notifikasi PAOYIN belum dapat disiapkan:',e)}
}
async function enablePaoyinPushNotifications(){
 if(!['owner','manager'].includes(cloudMember?.role))return;
 if(!(window.matchMedia?.('(display-mode: standalone)').matches||window.navigator.standalone)){
  alert('Tambahkan PAOYIN MANAGEMENT ke Layar Utama iPhone terlebih dahulu, lalu buka dari ikon PAOYIN untuk mengaktifkan notifikasi.');
  return;
 }
 if(!('Notification' in window)||!('serviceWorker' in navigator)||!('PushManager' in window)){
  alert('Perangkat atau browser ini belum mendukung push notification.');return;
 }
 try{
  const permission=await Notification.requestPermission();
  if(permission!=='granted'){alert('Izin notifikasi belum diberikan. Aktifkan dari Pengaturan iPhone.');return}
  paoyinPushRegistration=paoyinPushRegistration||await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  let subscription=await paoyinPushRegistration.pushManager.getSubscription();
  if(!subscription)subscription=await paoyinPushRegistration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:paoyinBase64UrlBytes(PAOYIN_VAPID_PUBLIC_KEY)});
  const raw=subscription.toJSON();
  const {error}=await cloud.from('paoyin_push_subscriptions').upsert({
   staff_email:cloudUser.email.toLowerCase(),endpoint:raw.endpoint,p256dh:raw.keys?.p256dh,auth:raw.keys?.auth,
   user_agent:navigator.userAgent,enabled:true,updated_at:new Date().toISOString()
  },{onConflict:'endpoint'});
  if(error)throw error;
  const b=document.querySelector('#push-notification-toggle');if(b){b.classList.add('is-enabled');b.title='Notifikasi pesanan aktif';b.setAttribute('aria-label','Notifikasi pesanan aktif')}
  alert('Notifikasi PAOYIN berhasil diaktifkan di perangkat ini. Pastikan izin Lencana juga aktif di Pengaturan iPhone.');
 }catch(e){console.error('Gagal mengaktifkan notifikasi PAOYIN:',e);alert('Notifikasi belum berhasil diaktifkan: '+(e.message||e))}
}
async function refreshPaoyinOrderBadge(){
 if(!['owner','manager'].includes(cloudMember?.role)||!cloudUser?.email||!cloudReady)return 0;
 try{
  const {data:orders,error}=await cloud.from('paoyin_online_orders').select('id').not('status','in','(Selesai,Dibatalkan)').limit(1000);
  if(error)throw error;
  const ids=(orders||[]).map(o=>o.id);
  let readIds=[];
  if(ids.length){
   const {data:read,error:readError}=await cloud.from('paoyin_order_reads').select('order_id').eq('staff_email',cloudUser.email.toLowerCase()).in('order_id',ids);
   if(readError)throw readError;readIds=(read||[]).map(x=>x.order_id);
  }
  const count=Math.max(0,ids.length-readIds.length);
  const badge=document.querySelector('#push-notification-count');if(badge)badge.textContent=count>99?'99+':String(count);
  if(badge)badge.classList.toggle('has-count',count>0);
  if('setAppBadge' in navigator){if(count)await navigator.setAppBadge(count);else await navigator.clearAppBadge?.()}
  return count;
 }catch(e){console.warn('Gagal memperbarui lencana pesanan:',e);return 0}
}
async function markPaoyinOrdersRead(orderIds){
 if(!['owner','manager'].includes(cloudMember?.role)||!cloudUser?.email||!orderIds?.length)return;
 const rows=[...new Set(orderIds)].map(order_id=>({order_id,staff_email:cloudUser.email.toLowerCase()}));
 const {error}=await cloud.from('paoyin_order_reads').upsert(rows,{onConflict:'order_id,staff_email',ignoreDuplicates:true});
 if(error){console.warn('Gagal menandai pesanan sudah dilihat:',error);return}
 await refreshPaoyinOrderBadge();
}

function showOnlineAddress(orderId){const address=window.__paoyinOnlineAddresses?.[orderId]||'';if(!address)return alert('Alamat tidak tersedia.');alert('ALAMAT PENGANTARAN\n\n'+address)}
async function copyOnlineAddress(orderId,button){const address=window.__paoyinOnlineAddresses?.[orderId]||'';if(!address)return alert('Alamat tidak tersedia.');try{await navigator.clipboard.writeText(address);const old=button?.innerHTML;if(button){button.innerHTML='✓';button.title='Alamat tersalin';setTimeout(()=>{button.innerHTML=old||'⧉';button.title='Salin alamat'},1400)}else alert('Alamat berhasil disalin.')}catch(e){const area=document.createElement('textarea');area.value=address;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();const ok=document.execCommand('copy');area.remove();alert(ok?'Alamat berhasil disalin.':'Gagal menyalin alamat. Silakan salin manual.')}}

async function pesanan(){
 app.innerHTML=note('Pesanan website masuk ke sini. Tandai pembayaran setelah memeriksa transfer. Pesanan selesai dan lunas dapat dicatat ke penjualan.')+'<div class="section-head"><h2>Pesanan Paople</h2><button class="btn" type="button" onclick="pesanan()">Muat ulang</button></div><div id="online-orders-content">Memuat pesanan…</div>';
 if(!cloudReady){app.innerHTML+=note('Menunggu koneksi PAOYIN MANAGEMENT.');return}
 const target=document.querySelector('#online-orders-content');
 const {data,error}=await cloud.from('paoyin_online_orders').select('*').order('created_at',{ascending:false}).limit(100);
 if(error){target.innerHTML=note('Gagal memuat pesanan: '+esc(error.message));return}
 await markPaoyinOrdersRead((data||[]).map(o=>o.id));
 let reconciled=false;for(const order of (data||[])){const linked=(db.sales||[]).find(s=>s.onlineOrderId===order.id||s.id===order.recorded_sale_id);if(!linked)continue;if(order.status==='Dibatalkan'&&!linked.cancelled){linked.cancelled=true;linked.cancelledAt=new Date().toISOString();reconciled=true;}if(order.payment_status==='Dikembalikan'&&!linked.refunded){linked.refunded=true;linked.refundedAt=new Date().toISOString();reconciled=true;}if(order.payment_status==='Dikembalikan'){db.refunds=db.refunds||[];let refund=db.refunds.find(r=>r.saleId===linked.id);if(!refund){refund={id:id(),saleId:linked.id,date:today(),amount:Number(linked.total)||0,accountId:linked.accountId,reason:'Paople membatalkan',memo:'Rekonsiliasi refund pesanan website '+(order.order_code||order.id)};db.refunds.push(refund);reconciled=true;}if(!db.ledger.some(t=>t.direction==='out'&&t.reference===refund.id)){db.ledger.push({id:id(),date:refund.date,accountId:refund.accountId,direction:'out',amount:Number(refund.amount)||0,source:'Refund penjualan',reference:refund.id});reconciled=true;}}}
 if(reconciled){save();await syncCloudNow();}
 let autoRecorded=false;for(const paidOrder of (data||[]).filter(x=>x.status==='Selesai'&&x.payment_status==='Lunas'&&!x.recorded_sale_id)){if(await recordOnlinePaidSale(paidOrder.id,{quiet:true}))autoRecorded=true}if(autoRecorded){pesanan();return}
 const statuses=['Baru','Dikonfirmasi','Disiapkan','Siap diambil','Mencari driver','Driver ditemukan','Dalam perjalanan','Selesai','Dibatalkan'];
 const onlineCategoryOfItem=item=>{
  const product=(db.products||[]).find(p=>(item.product_id&&p.id===item.product_id)||(!item.product_id&&String(p.name||'').trim().toLowerCase()===String(item.name||'').trim().toLowerCase()));
  return String(product?.category??product?.kategori??'').trim()||'Lainnya';
 };
 const onlineCategories=['Semua',...Array.from(new Set((db.products||[]).map(p=>String(p.category??p.kategori??'').trim()).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'id'))];
 if(!onlineCategories.includes(window.__paoyinOnlineOrderCategory||'Semua'))window.__paoyinOnlineOrderCategory='Semua';
 const selectedOnlineCategory=window.__paoyinOnlineOrderCategory||'Semua';
 const visibleOnlineOrders=selectedOnlineCategory==='Semua'?(data||[]):(data||[]).filter(o=>(o.items||[]).some(item=>onlineCategoryOfItem(item)===selectedOnlineCategory));
 const onlineCategoryFilters='<div class="online-order-filters">'+onlineCategories.map(c=>'<button type="button" class="btn '+(c===selectedOnlineCategory?'dark':'')+'" onclick="setOnlineOrderCategory(\''+esc(c)+'\')">'+esc(c==='Semua'?'Semua menu':c)+'</button>').join('')+'</div>';
 window.__paoyinOnlineAddresses={};
 const renderOnlineOrder=o=>{
  const items=(o.items||[]).map(i=>'<div class="barista-item"><div class="barista-item-name">'+esc(i.name)+' <small class="online-order-category">'+esc(onlineCategoryOfItem(i))+'</small></div><strong>× '+Number(i.quantity||0)+'</strong>'+(i.variantLabel||Object.keys(i.options||{}).length?'<small>'+esc(i.variantLabel||Object.entries(i.options||{}).map(([k,v])=>k+': '+v).join(', '))+'</small>':'')+'</div>').join('');
  const when=new Date(o.created_at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  const queueBadge=orderWasPlacedAfterHours(o.created_at)?'<div class="barista-after-hours">Antrean luar jam operasional · mulai diproses pukul 09.00 WIB</div>':'';
  const fulfillment=o.fulfillment==='delivery'?'Pesan antar':o.fulfillment==='dine_in'?'Dine-in / Makan di tempat':'Pickup / Ambil di kedai';
  const address=o.fulfillment==='delivery'?(o.delivery_address||'') : '';if(address)window.__paoyinOnlineAddresses[o.id]=address;
  const addressBlock=address?'<div class="online-order-address"><b>Alamat:</b> '+esc(address)+'<div class="online-order-address-actions"><button class="btn" type="button" onclick="showOnlineAddress(\''+esc(o.id)+'\')">Lihat lengkap</button><button class="btn" type="button" onclick="copyOnlineAddress(\''+esc(o.id)+'\',this)">Salin</button></div></div>':'';
  const paymentOptions=['Belum dibayar','Menunggu verifikasi','Lunas','Dikembalikan'].map(st=>{const current=o.payment_status||'Belum dibayar';const disabled=(st==='Dikembalikan'&&!['Lunas','Dikembalikan'].includes(current))||(current==='Dikembalikan'&&st!=='Dikembalikan')||(current==='Lunas'&&!['Lunas','Dikembalikan'].includes(st));return '<option value="'+st+'" '+(disabled?'disabled ':'')+(current===st?'selected':'')+'>'+st+'</option>'}).join('');
  const paymentControl='<div class="online-order-control"><label>Pembayaran</label><select class="field" onchange="updateOnlinePaymentStatus(\''+o.id+'\',this.value)">'+paymentOptions+'</select><small>'+esc(o.payment_method||'QRIS')+'</small></div>';
  const isClosed=['Selesai','Dibatalkan'].includes(o.status);
  const statusControl=isClosed?'<span class="barista-status is-done">'+esc(o.status)+'</span>':'<div class="online-order-control"><label>Status pesanan</label><select class="field" onchange="updateOnlineOrderStatus(\''+o.id+'\',this.value)">'+statuses.filter(st=>st!=='Selesai'&&st!=='Dibatalkan'||st===o.status).map(st=>'<option value="'+st+'" '+(o.status===st?'selected':'')+'>'+st+'</option>').join('')+'</select></div>';
  const driverInfo=o.fulfillment==='delivery'?'<div class="online-order-driver">'+esc([o.driver_service,o.driver_name,o.driver_vehicle].filter(Boolean).join(' · ')||'Info pengantar belum diisi')+' <button class="btn" type="button" onclick="editOnlineDriverInfo(\''+o.id+'\')">'+(o.driver_name?'Ubah info pengantar':'Isi info pengantar')+'</button></div>':'';
  const cancelAction=o.cancel_requested_at?'<div class="online-order-cancel-request"><b>Permintaan pembatalan</b><span>'+esc(o.cancel_reason||'Tanpa alasan')+'</span><div><button class="btn dark" type="button" onclick="reviewOnlineCancellation(\''+o.id+'\',true)">Setujui</button> <button class="btn" type="button" onclick="reviewOnlineCancellation(\''+o.id+'\',false)">Tolak</button></div></div>':'';
  const cancelOrderButton=!['Selesai','Dibatalkan'].includes(o.status)&&o.payment_status!=='Lunas'&&!o.recorded_sale_id?'<button class="btn online-order-cancel" type="button" onclick="updateOnlineOrderStatus(\''+o.id+'\',\'Dibatalkan\')">Batalkan pesanan</button>':'';
  const deleteAction=o.status==='Dibatalkan'&&['Belum dibayar','Dikembalikan'].includes(o.payment_status)&&!o.recorded_sale_id?'<button class="btn online-order-delete" type="button" onclick="deleteCancelledOnlineOrder(\''+o.id+'\')" aria-label="Hapus pesanan" title="Hapus pesanan">Hapus pesanan</button>':'';
  const recordButton=o.recorded_sale_id?'<small class="muted">Tercatat '+esc(o.recorded_sale_id)+'</small>':(o.status==='Selesai'&&o.payment_status==='Lunas'?'<button class="btn dark" onclick="catatPenjualanOnline(\''+o.id+'\')">Coba catat pemasukan</button>':'');
  return '<article class="barista-order-card online-order-card"><div class="barista-order-top"><div class="barista-order-ident"><span class="barista-order-number">'+esc(o.order_code)+'</span><span class="barista-source is-online">ONLINE</span></div>'+statusControl+'</div><div class="barista-customer">'+esc(o.customer_name||'Paople')+'</div><div class="barista-order-meta"><span>'+esc(when)+' WIB</span><span>'+esc(o.customer_phone||'')+'</span><span>'+fulfillment+'</span></div>'+(o.customer_notes?'<div class="online-order-note">Catatan: '+esc(o.customer_notes)+'</div>':'')+cancelAction+addressBlock+'<div class="barista-items">'+(items||'<div class="barista-item">Rincian menu tidak tersedia</div>')+'</div>'+queueBadge+'<div class="online-order-bottom"><b class="online-order-total">'+money(o.total)+'</b>'+paymentControl+'</div>'+driverInfo+(recordButton?'<div class="online-order-record">'+recordButton+'</div>':'')+cancelOrderButton+deleteAction+'</article>';
 };
 const active=visibleOnlineOrders.filter(o=>!['Selesai','Dibatalkan'].includes(o.status));
 const done=visibleOnlineOrders.filter(o=>o.status==='Selesai');
 const cancelled=visibleOnlineOrders.filter(o=>o.status==='Dibatalkan');
 target.innerHTML=onlineCategoryFilters+'<div class="online-orders-board"><section class="barista-section online-orders-active"><div class="barista-section-heading"><div><h3>Pesanan Aktif</h3><p>Pesanan yang masih perlu diproses</p></div><span class="barista-count">'+active.length+'</span></div><div class="online-orders-grid">'+(active.map(renderOnlineOrder).join('')||'<div class="barista-empty">Tidak ada pesanan aktif.</div>')+'</div></section><details class="barista-history online-orders-history"><summary><span>Pesanan Selesai</span><span class="barista-count">'+done.length+'</span></summary><div class="barista-history-list online-orders-grid">'+(done.slice().map(renderOnlineOrder).join('')||'<div class="barista-empty">Belum ada pesanan selesai.</div>')+'</div></details><details class="barista-history online-orders-history online-orders-cancelled"><summary><span>Pesanan Dibatalkan</span><span class="barista-count">'+cancelled.length+'</span></summary><div class="barista-history-list online-orders-grid">'+(cancelled.map(renderOnlineOrder).join('')||'<div class="barista-empty">Belum ada pesanan dibatalkan.</div>')+'</div></details></div>';
 if(!(data||[]).length)target.innerHTML=note('Belum ada pesanan Paople.');
}
function setOnlineOrderCategory(category){window.__paoyinOnlineOrderCategory=category||'Semua';pesanan()}
async function updateOnlineOrderStatus(orderId,status){
 const keepBaristaQueue=!!document.querySelector('.barista-page');
 const allowed=['Baru','Dikonfirmasi','Disiapkan','Siap diambil','Mencari driver','Driver ditemukan','Dalam perjalanan','Selesai','Dibatalkan'];
 if(!allowed.includes(status))return alert('Status pesanan tidak valid.');
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap. Status belum diubah.');
 const {data:currentOrder,error:readError}=await cloud.from('paoyin_online_orders').select('status,fulfillment,payment_status,recorded_sale_id').eq('id',orderId).single();
 if(readError||!currentOrder)return alert('Status terbaru pesanan gagal dibaca. Tidak ada perubahan yang disimpan.');
 const current=currentOrder.status||'Baru';
 if(current===status)return;
 if(['Selesai','Dibatalkan'].includes(current))return alert('Pesanan yang sudah selesai atau dibatalkan tidak dapat diubah lagi.');
 const transitions={
  Baru:['Dikonfirmasi','Disiapkan','Dibatalkan'],
  Dikonfirmasi:['Disiapkan','Dibatalkan'],
  Disiapkan:['Siap diambil','Mencari driver','Driver ditemukan','Dalam perjalanan','Dibatalkan'],
  'Siap diambil':['Selesai','Dibatalkan'],
  'Mencari driver':['Driver ditemukan','Dalam perjalanan','Dibatalkan'],
  'Driver ditemukan':['Dalam perjalanan','Dibatalkan'],
  'Dalam perjalanan':['Selesai','Dibatalkan']
 };
 if(!(transitions[current]||[]).includes(status))return alert('Perubahan status tidak sesuai alur. Status saat ini: '+current+'.');
 let error=null;
 if(cloudMember?.role==='barista'){const result=await cloud.rpc('paoyin_barista_update_order_status',{p_order_id:orderId,p_status:status});error=result.error}
 else{const result=await cloud.from('paoyin_online_orders').update({status,updated_at:new Date().toISOString()}).eq('id',orderId).eq('status',current);error=result.error}
 if(error){alert('Gagal memperbarui status: '+error.message);return}
 if(status==='Dibatalkan'){const linked=(db.sales||[]).find(s=>s.onlineOrderId===orderId||s.id===currentOrder.recorded_sale_id);if(linked){linked.cancelled=true;linked.cancelledAt=new Date().toISOString();save();await syncCloudNow();}}
 if(status==='Selesai')await recordOnlinePaidSale(orderId);
 if(keepBaristaQueue)await barista();else await pesanan();
}
async function reviewOnlineCancellation(orderId,approve){
 const action=approve?'menyetujui pembatalan':'menolak permintaan pembatalan';
 if(!confirm('Yakin '+action+' pesanan ini?'))return;
 const patch=approve?{status:'Dibatalkan',updated_at:new Date().toISOString()}:{cancel_requested_at:null,cancel_reason:null,updated_at:new Date().toISOString()};
 const {error}=await cloud.from('paoyin_online_orders').update(patch).eq('id',orderId).not('cancel_requested_at','is',null);
 if(error){alert('Gagal memproses pembatalan: '+error.message);return}
 pesanan();
}
async function deleteCancelledOnlineOrder(orderId){
 if(!['owner','manager','cashier'].includes(cloudMember?.role))return alert('Akses tidak diizinkan untuk menghapus pesanan.');
 if(!confirm('Hapus permanen pesanan yang dibatalkan dan belum dibayar ini? Data tidak bisa dikembalikan.'))return;
 const {data,error}=await cloud.from('paoyin_online_orders').delete().eq('id',orderId).eq('status','Dibatalkan').in('payment_status',['Belum dibayar','Dikembalikan']).is('recorded_sale_id',null).select('id').maybeSingle();
 if(error){alert('Gagal menghapus pesanan: '+error.message);return}
 if(!data){alert('Pesanan tidak bisa dihapus. Periksa status dan pembayaran pesanan.');await pesanan();return}
 await pesanan();
}
async function editOnlineDriverInfo(orderId){
 const {data:o,error}=await cloud.from('paoyin_online_orders').select('driver_service,driver_name,driver_vehicle,driver_phone,delivery_eta,delivery_note').eq('id',orderId).single();
 if(error||!o)return alert('Data pesanan tidak ditemukan.');
 const ask=(label,value)=>{const v=prompt(label,value||'');return v===null?null:v.trim()};
 const service=ask('Metode pengantaran (ketik salah satu: Grab, Gojek, atau Kurir PAOYIN)',o.driver_service);if(service===null)return;
 const name=ask('Nama pengantar / kurir PAOYIN',o.driver_name);if(name===null)return;
 const vehicle=ask('Nomor kendaraan / plat nomor (jika ada)',o.driver_vehicle);if(vehicle===null)return;
 const phone=ask('Nomor telepon pengantar (opsional)',o.driver_phone);if(phone===null)return;
 const eta=ask('Estimasi tiba (contoh: 15–20 menit)',o.delivery_eta);if(eta===null)return;
 const note=ask('Catatan untuk Paople (opsional)',o.delivery_note);if(note===null)return;
 if(!service||!name||!vehicle)return alert('Layanan, nama driver, dan nomor kendaraan wajib diisi.');
 const {error:saveError}=await cloud.from('paoyin_online_orders').update({driver_service:service,driver_name:name,driver_vehicle:vehicle,driver_phone:phone||null,delivery_eta:eta||null,delivery_note:note||null,updated_at:new Date().toISOString()}).eq('id',orderId);
 if(saveError)return alert('Gagal menyimpan info driver: '+saveError.message);
 pesanan();
}
const onlineSaleLocks=new Set();
function onlineReceivingAccount(paymentMethod){
 const method=String(paymentMethod||'QRIS').toLowerCase();
 const accounts=db.accounts||[];
 let matches=accounts.filter(a=>{
  const type=String(a.type||'').toLowerCase(),name=String(a.name||'').toLowerCase();
  if(method.includes('qris'))return type==='qris'||name.includes('qris');
  if(method.includes('tunai')||method.includes('cash'))return type==='kas'||name.includes('kas');
  if(method.includes('transfer')||method.includes('bank'))return type==='bank'||name.includes('rekening')||name.includes('bank');
  if(method.includes('ewallet')||method.includes('e-wallet'))return type.includes('wallet')||name.includes('wallet');
  return false;
 });
 if(matches.length===1)return matches[0];
 if(!matches.length&&accounts.length===1)return accounts[0];
 return null;
}
async function recordOnlinePaidSale(orderId,{quiet=false}={}){
 if(onlineSaleLocks.has(orderId))return false;
 onlineSaleLocks.add(orderId);
 try{
  const {data:o,error}=await cloud.from('paoyin_online_orders').select('*').eq('id',orderId).single();
  if(error||!o)throw Error('Pesanan tidak ditemukan.');
  if(o.status!=='Selesai')throw Error('Penjualan online hanya dicatat setelah pesanan berstatus Selesai.');
  if(o.payment_status!=='Lunas')throw Error('Pembayaran pesanan belum Lunas.');
  if(o.recorded_sale_id){
   const linked=db.sales.find(s=>s.id===o.recorded_sale_id||s.onlineOrderId===orderId);
   if(linked)return true;
   throw Error('Pesanan sudah ditandai tercatat di server, tetapi data penjualannya belum ditemukan. Perlu pemeriksaan agar tidak terjadi transaksi ganda.');
  }
  let sale=db.sales.find(x=>x.onlineOrderId===orderId);
  if(!sale){
   const account=onlineReceivingAccount(o.payment_method);
   if(!account)throw Error('Akun penerimaan untuk metode '+(o.payment_method||'QRIS')+' belum ditemukan atau tidak unik. Periksa menu Kas & Rekening; pembayaran tetap Lunas dan bisa dicatat ulang setelah akun sesuai tersedia.');
   sale={id:id(),onlineOrderId:orderId,orderCode:o.order_code,date:new Date(o.created_at).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'}),timestamp:o.created_at,items:(o.items||[]).map(i=>({id:i.product_id,name:i.name,price:Number(i.price)||0,qty:Number(i.quantity)||0})),total:Number(o.total)||0,cogs:0,method:o.payment_method||'QRIS',accountId:account.id,source:'Website',customerName:o.customer_name||''};
   db.sales.push(sale);
   db.ledger.push({id:id(),date:today(),accountId:account.id,direction:'in',amount:sale.total,source:'Penjualan online '+o.order_code,reference:sale.id});
   save();
  }
  await syncCloudNow();
  if(cloudDirty)throw Error('Penjualan tersimpan di perangkat, tetapi sinkronisasi cloud belum berhasil. Jangan catat ulang; sistem akan menggunakan transaksi yang sama saat dicoba kembali.');
  const {data:marked,error:markError}=await cloud.from('paoyin_online_orders').update({recorded_sale_id:sale.id,updated_at:new Date().toISOString()}).eq('id',orderId).eq('payment_status','Lunas').eq('status','Selesai').is('recorded_sale_id',null).select('id,recorded_sale_id').maybeSingle();
  if(markError)throw Error('Pemasukan sudah tersimpan, tetapi penanda transaksi server gagal: '+markError.message+'. Jangan catat ulang; perlu sinkronisasi penanda.');
  if(!marked){
   const {data:latest,error:latestError}=await cloud.from('paoyin_online_orders').select('recorded_sale_id').eq('id',orderId).single();
   if(latestError||latest?.recorded_sale_id!==sale.id)throw Error('Penanda transaksi berubah di server. Periksa transaksi ini sebelum mencoba lagi agar tidak tercatat ganda.');
  }
  if(!quiet)alert('Pesanan '+o.order_code+' sudah Selesai dan Lunas, lalu dicatat sebagai penjualan dan pemasukan ke '+(db.accounts.find(a=>a.id===sale.accountId)?.name||'akun penerimaan')+'.');
  return true;
 }catch(e){if(!quiet)alert('Pembayaran sudah diperbarui, tetapi pencatatan pemasukan belum selesai: '+e.message);else console.error('Pencatatan otomatis pesanan online gagal:',e);return false}
 finally{onlineSaleLocks.delete(orderId)}
}
async function updateOnlinePaymentStatus(orderId,payment_status){
 if(!['Belum dibayar','Menunggu verifikasi','Lunas','Dikembalikan'].includes(payment_status))return;
 if(!cloudReady||!cloud)return alert('Koneksi PAOYIN belum siap. Status pembayaran belum diubah.');
 const {data:current,error:readError}=await cloud.from('paoyin_online_orders').select('payment_status,status,recorded_sale_id,order_code').eq('id',orderId).single();
 if(readError||!current)return alert('Data pembayaran terbaru gagal dibaca. Tidak ada perubahan yang disimpan.');
 if(current.payment_status===payment_status)return;
 if(payment_status==='Dikembalikan'&&!confirm('Tandai pembayaran sebagai Dikembalikan? Jika pemasukan sudah tercatat, PAOYIN akan mencatat uang refund keluar dari akun penerimaan dan membalik poin transaksi.')){pesanan();return}
 const sale=(db.sales||[]).find(x=>x.onlineOrderId===orderId||x.id===current.recorded_sale_id);
 if(payment_status==='Dikembalikan'&&current.recorded_sale_id&&!sale)return alert('Penjualan terkait belum ditemukan di data lokal. Refund tidak diproses agar saldo tidak salah.');
 const {error}=await cloud.from('paoyin_online_orders').update({payment_status,updated_at:new Date().toISOString(),payment_confirmed_at:payment_status==='Lunas'?new Date().toISOString():null}).eq('id',orderId).eq('payment_status',current.payment_status);
 if(error){alert('Gagal memperbarui pembayaran: '+error.message);return}
 if(payment_status==='Dikembalikan'&&sale&&!sale.refunded){
  try{
   const existingRefund=(db.refunds||[]).find(x=>x.saleId===sale.id);
   if(!existingRefund){
    const {data:loyaltyResult,error:loyaltyError}=await cloud.rpc('paoyin_refund_cashier_sale_points',{p_sale_id:sale.id});
    if(loyaltyError)throw Error('Poin belum berhasil disesuaikan: '+loyaltyError.message);
    const refund={id:id(),saleId:sale.id,date:today(),amount:Number(sale.total)||0,accountId:sale.accountId,reason:'Pesanan website dikembalikan',memo:'Refund otomatis pesanan '+(current.order_code||orderId),loyaltyReversed:!loyaltyResult?.no_loyalty_record,loyaltyPointsReversed:Number(loyaltyResult?.reversed)||0};
    db.refunds=db.refunds||[];db.refunds.push(refund);
    db.ledger.push({id:id(),date:refund.date,accountId:refund.accountId,direction:'out',amount:refund.amount,source:'Refund penjualan',reference:refund.id});
   }
   sale.refunded=true;sale.refundedAt=new Date().toISOString();save();await syncCloudNow();
   if(cloudDirty)throw Error('Refund tercatat di perangkat, tetapi sinkronisasi belum selesai. Jangan ubah status pembayaran lagi; periksa sinkronisasi.');
  }catch(e){
   await cloud.from('paoyin_online_orders').update({payment_status:current.payment_status,updated_at:new Date().toISOString()}).eq('id',orderId).eq('payment_status','Dikembalikan');
   alert('Status refund belum tuntas: '+e.message);pesanan();return;
  }
 }
 if(payment_status==='Lunas'&&current.status==='Selesai')await recordOnlinePaidSale(orderId);
 pesanan();
}
async function catatPenjualanOnline(orderId){
 return recordOnlinePaidSale(orderId);
}
function barista(){
 app.innerHTML=note('Layar kerja barista. Perbarui status saat minuman mulai dibuat dan saat siap diserahkan.')+'<div class="section-head"><h2>Antrean minuman</h2><button class="btn" onclick="barista()">Muat ulang</button></div><div id="barista-queue">Memuat antrean…</div>';
 cloud.from('paoyin_online_orders').select('*').not('status','in','(Selesai,Dibatalkan)').order('created_at',{ascending:true}).limit(80).then(({data,error})=>{
  const el=$('#barista-queue');if(!el)return;if(error){el.innerHTML=note('Gagal memuat antrean: '+esc(error.message));return}
  el.innerHTML=(data||[]).map(o=>'<section class="panel"><div class="section-head"><b>'+esc(o.order_code)+' · '+esc(o.customer_name)+'</b><span>'+esc(o.status)+'</span></div><p>'+((o.items||[]).map(i=>'<b>'+esc(i.name)+' × '+Number(i.quantity||0)+'</b>'+(i.variantLabel||Object.keys(i.options||{}).length?'<div class="muted" style="margin:2px 0 8px 0">'+esc(i.variantLabel||Object.entries(i.options||{}).map(([k,v])=>k+': '+v).join(', '))+'</div>':'')).join(''))+'</p><p class="muted">'+(o.fulfillment==='delivery'?'Delivery':'Pickup')+'</p>'+(orderWasPlacedAfterHours(o.created_at)?'<p style="padding:7px 10px;border-radius:8px;background:#fff0d2;color:#805500;font-size:12px;font-weight:700">Antrean luar jam operasional · mulai 09.00 WIB</p>':'')+'<div class="actions"><button class="btn" onclick="updateOnlineOrderStatus(\''+o.id+'\',\'Disiapkan\')">Mulai dibuat</button><button class="btn dark" onclick="updateOnlineOrderStatus(\''+o.id+'\',\''+(o.fulfillment==='delivery'?'Dalam perjalanan':'Siap diambil')+'\')">'+(o.fulfillment==='delivery'?'Siap diantar':'Siap diambil')+'</button></div></section>').join('')||note('Tidak ada antrean aktif.');
 });
}
const paoyinRoleLabels={owner:'Owner',manager:'Manager',operational:'Operasional (Kasir + Barista)',viewer:'Viewer'};
async function loadPaoyinMembers(){
 const el=document.querySelector('#paoyin-members-list');if(!el)return;
 el.innerHTML='<p class="muted">Memuat daftar pengguna…</p>';
 const {data,error}=await cloud.from('paoyin_members').select('email,role,active').order('email');
 if(error){el.innerHTML='<p class="access-error">Gagal memuat pengguna: '+esc(error.message)+'</p>';return}
 if(!(data||[]).length){el.innerHTML='<div class="empty">Belum ada pengguna terdaftar.</div>';return}
 el.innerHTML='<div class="member-list">'+(data||[]).map(m=>{
  const email=esc(m.email),role=paoyinRoleLabels[m.role]||m.role,normalizedRole=m.role;
  const opts=['manager','operational','viewer'].map(r=>'<option value="'+r+'" '+(normalizedRole===r?'selected':'')+'>'+paoyinRoleLabels[r]+'</option>').join('');
  const controls=m.role==='owner'?'<span class="role-owner">Owner · akses penuh</span>':'<select class="field member-role-select" id="member-role-'+email+'">'+opts+'</select><button class="btn member-save" type="button" onclick="savePaoyinMember(\''+email+'\')">Simpan</button><button class="btn '+(m.active?'member-disable':'member-enable')+'" type="button" onclick="togglePaoyinMember(\''+email+'\','+(!m.active)+')">'+(m.active?'Nonaktifkan':'Aktifkan')+'</button><button class="btn member-remove" type="button" onclick="removePaoyinMember(\''+email+'\')" aria-label="Hapus" title="Hapus"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>';
  return '<div class="member-row"><div class="member-main"><div class="member-avatar">'+esc((m.email||'?').charAt(0).toUpperCase())+'</div><div class="member-identity"><b>'+email+'</b><span>'+role+'</span></div></div><div class="member-controls">'+controls+'</div><span class="member-status '+(m.active?'is-active':'is-inactive')+'">'+(m.active?'Aktif':'Nonaktif')+'</span></div>';
 }).join('')+'</div>';
}
async function submitPaoyinMember(event){
 event.preventDefault();if(cloudMember?.role!=='owner')return alert('Hanya Owner yang dapat mengatur akses.');
 const email=(document.getElementById('new-member-email')?.value||'').trim().toLowerCase(),role=document.getElementById('new-member-role')?.value||'operational';
 if(!/^[^\s@]+@gmail\.com$/.test(email))return alert('Masukkan alamat Gmail yang valid.');
 if(!['manager','operational','viewer'].includes(role))return alert('Peran tidak valid.');
 const button=event.currentTarget.querySelector('button[type="submit"]');button.disabled=true;button.textContent='Menambahkan…';
 const {error}=await cloud.from('paoyin_members').upsert({email,role,active:true});
 button.disabled=false;button.textContent='Tambah akses';
 if(error)return alert('Gagal menambahkan Gmail: '+error.message);
 event.currentTarget.reset();alert('Akses berhasil ditambahkan. Pengguna dapat login menggunakan Gmail tersebut.');loadPaoyinMembers();
}
async function savePaoyinMember(email){
 if(cloudMember?.role!=='owner')return alert('Hanya Owner yang dapat mengatur akses.');
 const role=document.getElementById('member-role-'+email)?.value;
 if(!['manager','operational','viewer'].includes(role))return alert('Peran tidak valid.');
 const {error}=await cloud.from('paoyin_members').update({role}).eq('email',email);
 if(error)return alert('Gagal mengubah peran: '+error.message);loadPaoyinMembers();
}
async function togglePaoyinMember(email,active){
 if(cloudMember?.role!=='owner')return alert('Hanya Owner yang dapat mengatur akses.');
 if(!confirm('Yakin '+(active?'mengaktifkan':'menonaktifkan')+' akses '+email+'?'))return;
 const {error}=await cloud.from('paoyin_members').update({active}).eq('email',email);
 if(error)return alert('Gagal mengubah status akun: '+error.message);loadPaoyinMembers();
}
async function removePaoyinMember(email){
 if(cloudMember?.role!=='owner')return alert('Hanya Owner yang dapat mengatur akses.');
 if(!confirm('Cabut akses '+email+' dari PAOYIN? Pengguna tidak dapat login lagi setelah akses dicabut.'))return;
 const {error}=await cloud.from('paoyin_members').delete().eq('email',email);
 if(error)return alert('Gagal mencabut akses: '+error.message);loadPaoyinMembers();
}
async function callApi(action,payload){if(!db.settings.apiUrl)throw Error('URL Apps Script belum diisi');const r=await fetch(db.settings.apiUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({key:db.settings.apiKey,action,payload})});const j=await r.json();if(!j.ok)throw Error(j.error||'Gagal');return j}
function setProfileAvatar(user){
 const el=document.getElementById('profile-avatar');if(!el)return;
 const meta=user?.user_metadata||{};
 const photo=meta.avatar_url||meta.picture||meta.photo_url||'';
 if(photo){
  el.textContent='';
  el.style.backgroundImage='url("'+String(photo).replace(/["\\]/g,'')+'")';
  el.classList.add('has-photo');
  el.setAttribute('aria-label','Buka menu akun '+(user.email||'PAOYIN'));
 }else{
  el.style.backgroundImage='';
  el.classList.remove('has-photo');
  el.textContent=(meta.full_name||meta.name||user?.email||'P').trim().charAt(0).toUpperCase()||'P';
  el.setAttribute('aria-label','Buka menu akun '+(user.email||'PAOYIN'));
 }
 el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('aria-haspopup','true');el.setAttribute('aria-expanded','false');
 let menu=document.getElementById('paoyin-profile-popover');
 if(!menu){menu=document.createElement('div');menu.id='paoyin-profile-popover';menu.className='profile-popover';menu.hidden=true;document.body.appendChild(menu)}
 const role=({owner:'Owner',manager:'Manager',operational:'Operasional (Kasir + Barista)',viewer:'Viewer'}[cloudMember?.role]||cloudMember?.role||'Akun PAOYIN');
 menu.innerHTML='<div class="profile-popover-head"><b>'+esc(meta.full_name||meta.name||'Akun PAOYIN')+'</b><span>'+esc(user?.email||'')+'</span><small>'+esc(role)+'</small></div><button type="button" class="profile-logout" onclick="logoutPaoyin()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-7h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7"/></svg>Keluar dari Management</button>';
 const toggle=()=>{const open=menu.hidden;menu.hidden=!open;el.setAttribute('aria-expanded',String(open))};
 if(!el.dataset.profileMenuBound){
  el.addEventListener('click',toggle);
  el.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle()}});
  document.addEventListener('click',event=>{if(!menu.contains(event.target)&&!el.contains(event.target)){menu.hidden=true;el.setAttribute('aria-expanded','false')}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){menu.hidden=true;el.setAttribute('aria-expanded','false')}});
  el.dataset.profileMenuBound='1';
 }
}
function setSyncStatus(message){syncStatus=message;const el=$('#sync-status'),pill=$('#sync-status-pill');if(el)el.textContent=message;if(pill)pill.textContent=message}
function cloudPayload(){const p=JSON.parse(JSON.stringify(db));delete p.settings;delete p.monthlyReports;(p.products||[]).forEach(x=>delete x.hpp);(p.sales||[]).forEach(s=>{delete s.cogs;(s.items||[]).forEach(i=>delete i.hppEach)});return p}
function applyCloudPayload(payload){
 if(!payload||typeof payload!=='object')throw Error('Data cloud tidak valid.');
 const fresh=empty();
 for(const k of Object.keys(fresh)){if(k==='settings')continue;if(payload[k]!==undefined)fresh[k]=payload[k];if(Array.isArray(empty()[k])&&!Array.isArray(fresh[k]))throw Error('Format data '+k+' tidak valid.')}
 (fresh.products||[]).forEach(x=>delete x.hpp);(fresh.sales||[]).forEach(s=>{delete s.cogs;(s.items||[]).forEach(i=>delete i.hppEach)});
 fresh.settings=db.settings;db=fresh;localStorage.setItem(KEY,JSON.stringify(db));
}
async function fetchCloudRow(){
 const {data,error}=await cloud.from('paoyin_state').select('payload,version,updated_at,owner_id').eq('id','paoyin_main').maybeSingle();
 if(error)throw error;return data;
}
async function bootstrapCloudState(sessionUser){
 cloudUser=sessionUser;if(!cloudUser)throw Error('Sesi login tidak ditemukan.');setProfileAvatar(cloudUser);
 const user=cloudUser;
 const email=(user.email||'').toLowerCase();
 const {data:member,error:memberError}=await cloud.from('paoyin_members').select('email,role,active').eq('email',email).maybeSingle();
 if(memberError)throw memberError;
 if(!member||!member.active){
  await cloud.auth.signOut();cloudUser=null;
  throw Error('Email '+(user.email||'ini')+' belum diizinkan pemilik PAOYIN. Minta pemilik menambahkan email ini di menu Pengaturan.');
 }
 cloudMember=member;applyRoleNavigation();
 const local=cloudPayload();
 let row=await fetchCloudRow();
 if(!row){
  const {data,error}=await cloud.from('paoyin_state').insert({id:'paoyin_main',owner_id:user.id,payload:local,version:1}).select('payload,version,updated_at,owner_id').single();
  if(error){row=await fetchCloudRow();if(!row)throw error}else row=data;
 }
 if(!row.owner_id)throw Error('Data utama PAOYIN belum memiliki pemilik yang valid.');
 const localHasData=Object.keys(local).some(k=>Array.isArray(local[k])&&local[k].length>(k==='people'?1:k==='accounts'?2:0));
 if(localHasData&&JSON.stringify(local)!==JSON.stringify(row.payload))localStorage.setItem(KEY+'_before_cloud_restore',JSON.stringify({savedAt:new Date().toISOString(),data:local}));
 applyCloudPayload(row.payload);await loadHppData();cloudVersion=Number(row.version)||1;cloudDirty=false;cloudReady=true;
 page(canOpenPage(current)?current:(rolePages()[0]||'dashboard'));setSyncStatus('Tersinkron · '+new Date(row.updated_at).toLocaleTimeString('id-ID'));
 subscribeCloud();startCloudPolling();
  await setupPaoyinPushNotifications();
  if(new URL(location.href).searchParams.get('open')==='orders')page('pesanan');
}
function subscribeCloud(){
 if(cloudChannel)cloud.removeChannel(cloudChannel);
 cloudChannel=cloud.channel('paoyin-state-live').on('postgres_changes',{event:'UPDATE',schema:'public',table:'paoyin_state',filter:'id=eq.paoyin_main'},payload=>{
  const row=payload.new;if(!row||Number(row.version)<=cloudVersion)return;
  if(cloudDirty){setSyncStatus('Ada perubahan dari perangkat lain. Sinkronisasi ditahan agar data lokal tidak tertimpa. Pilih Ambil data terbaru setelah mencadangkan perubahan.');return}
  applyCloudPayload(row.payload);cloudVersion=Number(row.version);page(current);setSyncStatus('Data diperbarui dari perangkat lain · '+new Date(row.updated_at).toLocaleTimeString('id-ID'));
 }).subscribe();
}
function startCloudPolling(){
 clearInterval(cloudPoll);cloudPoll=setInterval(refreshCloudIfChanged,15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(cloudDirty)scheduleAutoSync();else refreshCloudIfChanged()}});
 window.addEventListener('online',()=>{if(cloudReady){if(cloudDirty)scheduleAutoSync();else refreshCloudIfChanged()}});
}
async function refreshCloudIfChanged(){
 if(!cloudReady||!cloudUser||document.hidden||cloudBusy)return;
 try{const row=await fetchCloudRow();if(!row||Number(row.version)<=cloudVersion)return;
  if(cloudDirty){setSyncStatus('Ada perubahan dari perangkat lain. Simpan cadangan lalu pilih Ambil data terbaru.');return}
  applyCloudPayload(row.payload);cloudVersion=Number(row.version);page(current);setSyncStatus('Tersinkron dari perangkat lain · '+new Date(row.updated_at).toLocaleTimeString('id-ID'));
 }catch(e){setSyncStatus('Gagal memeriksa sinkronisasi: '+e.message)}
}
function scheduleAutoSync(){
 if(!cloudReady||!cloudUser){setSyncStatus('Menunggu koneksi akun PAOYIN');return}
 setSyncStatus('Perubahan tersimpan di perangkat · mengirim ke cloud…');clearTimeout(syncTimer);
 syncTimer=setTimeout(syncCloudNow,900);
}
async function syncCloudNow(){
 clearTimeout(syncTimer);syncTimer=null;
 if(!cloudReady||!cloudUser)return;
 if(cloudBusy){syncAgain=true;return}
 cloudBusy=true;syncAgain=false;
 const savedSeq=cloudChangeSeq;
 try{
  const latest=await fetchCloudRow();if(!latest)throw Error('Data cloud utama tidak ditemukan.');
  const payload=cloudPayload();
  const deleted=new Set([...(latest.payload?.baristaManualDeletedIds||[]),...(payload.baristaManualDeletedIds||[])]);
  const manualMap=new Map();
  [...(latest.payload?.baristaManualEntries||[]),...(payload.baristaManualEntries||[])].forEach(entry=>{if(entry?.id&&!deleted.has(entry.id))manualMap.set(entry.id,entry)});
  payload.baristaManualDeletedIds=[...deleted];payload.baristaManualEntries=[...manualMap.values()];
  const nextVersion=(Number(latest.version)||cloudVersion)+1;
  const {data,error}=await cloud.from('paoyin_state').update({payload,version:nextVersion,updated_at:new Date().toISOString()}).eq('id','paoyin_main').eq('version',Number(latest.version)||cloudVersion).select('version,updated_at').maybeSingle();
  if(error)throw error;
  if(!data){setSyncStatus('Konflik perubahan: ada perangkat lain yang lebih dulu menyimpan. Cadangkan data lokal lalu ambil data terbaru.');return}
  db.baristaManualEntries=payload.baristaManualEntries;db.baristaManualDeletedIds=payload.baristaManualDeletedIds;try{localStorage.setItem(KEY,JSON.stringify(db))}catch{}
  cloudVersion=Number(data.version);if(cloudChangeSeq===savedSeq){cloudDirty=false;setSyncStatus('Tersinkron otomatis · '+new Date(data.updated_at).toLocaleTimeString('id-ID'))}else{cloudDirty=true;setSyncStatus('Ada perubahan baru · melanjutkan sinkronisasi…');syncAgain=true}
 }catch(e){setSyncStatus('Gagal sinkron: '+e.message+' · data lokal tetap tersimpan')}
 finally{cloudBusy=false;if(syncAgain){syncAgain=false;scheduleAutoSync()}}
}
async function pullFromCloud(){
 if(!cloudReady)return;
 if(cloudDirty&&!confirm('Ada perubahan lokal yang belum tersinkron. Unduh cadangan lokal sebelum menggantinya?'))return;
 if(cloudDirty)backup();
 try{const row=await fetchCloudRow();if(!row)throw Error('Data cloud belum tersedia.');applyCloudPayload(row.payload);cloudVersion=Number(row.version);cloudDirty=false;page(current);setSyncStatus('Data terbaru berhasil dimuat dari cloud.')}catch(e){alert('Gagal mengambil data: '+e.message)}
}
async function logoutPaoyin(){
 if(cloudDirty&&!confirm('Ada perubahan lokal yang belum tersinkron. Keluar tetap dilakukan?'))return;
 await cloud.auth.signOut();location.reload();
}
function showAuthGate(message=''){
 document.body.classList.add('auth-locked');
 let gate=document.querySelector('#auth-gate');
 if(!gate){
  document.body.insertAdjacentHTML('beforeend','<div id="auth-gate"><section class="auth-card"><div class="auth-brand">PAOYIN <small>MANAGEMENT</small></div><h1>Masuk ke PAOYIN</h1><p>Gunakan Gmail Google yang sudah didaftarkan oleh pemilik PAOYIN. Setiap perangkat dapat memakai akun masing-masing.</p><button class="btn dark" id="google-login" type="button">Masuk dengan Google</button><button class="btn" id="retry-cloud" type="button" style="margin-top:8px">Coba lagi</button><p id="auth-message" class="muted"></p></section></div>');
  gate=document.querySelector('#auth-gate');
 }
 if(message)gate.querySelector('#auth-message').textContent=message;
 gate.querySelector('#retry-cloud').onclick=()=>location.reload();
 gate.querySelector('#google-login').onclick=async()=>{
  const button=gate.querySelector('#google-login');
  button.disabled=true;button.textContent='Menghubungkan ke Google…';
  gate.querySelector('#auth-message').textContent='';
  try{
   const {error}=await cloud.auth.signInWithOAuth({
    provider:'google',
    options:{redirectTo:'https://kedaipaoyin-rgb.github.io/paoyin-management/',queryParams:{access_type:'offline',prompt:'select_account'}}
   });
   if(error)throw error;
  }catch(err){
   gate.querySelector('#auth-message').textContent='Login Google belum aktif: '+err.message+'. Admin perlu mengaktifkan provider Google di Supabase.';
   button.disabled=false;button.textContent='Masuk dengan Google';
  }
 };
}
let supabaseSdkPromise=null;
function loadSupabaseSdk(){
 if(window.supabase?.createClient)return Promise.resolve(window.supabase);
 if(supabaseSdkPromise)return supabaseSdkPromise;
 supabaseSdkPromise=(async()=>{
  const sources=[
   'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
   'https://unpkg.com/@supabase/supabase-js@2'
  ];
  const failures=[];
  for(const src of sources){
   try{
    await new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     let settled=false;
     const finish=(error)=>{
      if(settled)return;settled=true;clearTimeout(timer);
      if(error){script.remove();reject(error)}else if(window.supabase?.createClient)resolve();else{script.remove();reject(Error('Library termuat tetapi createClient tidak tersedia.'))}
     };
     const timer=setTimeout(()=>finish(Error('Waktu tunggu CDN habis.')),10000);
     script.src=src;script.async=true;
     script.onload=()=>finish();
     script.onerror=()=>finish(Error('CDN tidak dapat diakses.'));
     document.head.appendChild(script);
    });
    if(window.supabase?.createClient)return window.supabase;
   }catch(error){failures.push(src.includes('jsdelivr')?'jsDelivr: '+error.message:'unpkg: '+error.message)}
  }
  throw Error('Library Supabase gagal dimuat dari kedua CDN. '+failures.join(' | ')+'. Periksa koneksi internet atau pemblokir konten, lalu tekan Coba lagi.');
 })();
 return supabaseSdkPromise;
}
function cloudStepWithTimeout(task,label,ms=18000){
 let timer;
 return Promise.race([task,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' terlalu lama merespons. Periksa koneksi internet lalu tekan Coba lagi.')),ms)})]).finally(()=>clearTimeout(timer));
}
async function initPaoyinCloud(){
 try{
  setSyncStatus('Menyiapkan koneksi akun…');
  await cloudStepWithTimeout(loadSupabaseSdk(),'Pemuatan library koneksi',23000);
  cloud=window.supabase.createClient(CLOUD_URL,CLOUD_KEY,{auth:{storageKey:'paoyin-management-auth-v1'}});
  setSyncStatus('Memeriksa sesi login…');
  const {data:{session},error}=await cloudStepWithTimeout(cloud.auth.getSession(),'Pemeriksaan sesi login',12000);if(error)throw error;
  if(!session){setSyncStatus('Belum masuk');showAuthGate();return}
  setSyncStatus('Memuat data PAOYIN…');
  await cloudStepWithTimeout(bootstrapCloudState(session.user),'Pemuatan data PAOYIN',20000);
 }catch(e){setSyncStatus('Koneksi gagal: '+e.message);showAuthGate('Koneksi cloud belum siap: '+e.message)}
}
function readSheetSettings(){const f=$('#entry');if(f){db.settings.apiUrl=(f.elements.apiUrl?.value||'').trim();db.settings.apiKey=(f.elements.apiKey?.value||'').trim();save()}}
async function testConnection(){try{readSheetSettings();await callApi('ping',{});alert('Koneksi berhasil')}catch(e){alert(e.message)}}
async function syncNow(){
 try{
  readSheetSettings();
  clearTimeout(syncTimer);syncTimer=null;
  if(!db.settings.apiKey)throw Error('Kunci akses Google Sheets belum diisi.');
  if(!confirm('Kirim seluruh data dari browser ini ke Google Sheets? Data yang tersimpan di Sheets akan DIGANTI dengan snapshot browser ini. Unduh backup terlebih dahulu jika ragu.'))return;
  setSyncStatus('Sedang mengirim data ke Google Sheets…');
  const result=await callApi('saveAll',db);
  setSyncStatus('Tersinkron ke Google Sheets · '+new Date().toLocaleTimeString('id-ID'));
  alert('Data berhasil dikirim ke Google Sheets ('+result.saved+' baris).');
 }catch(e){setSyncStatus('Gagal sinkron: '+e.message+' · data tetap aman di browser');alert(e.message)}
}
async function pullFromSheets(){
 try{
  readSheetSettings();
  if(!confirm('Ambil data dari Google Sheets? Seluruh data lokal di browser ini akan diganti. Sistem akan menyimpan cadangan lokal otomatis sebelum penggantian.'))return;
  const result=await callApi('loadAll',{});
  const payload=result.payload;
  const required=['products','ingredients','recipes','ledger','accounts','sales'];
  if(!payload||typeof payload!=='object'||required.some(k=>!Array.isArray(payload[k])))throw Error('Data Google Sheets belum lengkap atau formatnya tidak valid. Data lokal tidak diubah.');
  const fresh=empty();
  for(const k of Object.keys(fresh)){
   if(k==='settings')continue;
   if(payload[k]!==undefined)fresh[k]=payload[k];
  }
  for(const k of Object.keys(fresh)){
   if(k==='settings')continue;
   if(fresh[k]===undefined)fresh[k]=empty()[k];
   if(Array.isArray(empty()[k])&&!Array.isArray(fresh[k]))throw Error('Format koleksi '+k+' tidak valid. Data lokal tidak diubah.');
  }
  localStorage.setItem(KEY+'_before_sheet_restore',JSON.stringify({savedAt:new Date().toISOString(),data:db}));
  fresh.settings=db.settings;
  fresh.audit=fresh.audit||[];
  fresh.audit.push({time:new Date().toLocaleString('id-ID'),page:'pengaturan',action:'Memulihkan data dari Google Sheets'});
  db=fresh;save();
  alert('Data dari Google Sheets berhasil dimuat. Cadangan data browser sebelumnya tersimpan otomatis.');
  page('dashboard');
 }catch(e){alert(e.message)}
}
try{save()}catch(e){console.error('Penyimpanan awal gagal:',e)}appReady=true;try{page('home')}catch(renderError){console.error('Dashboard PAOYIN gagal dirender:',renderError);if(app)app.innerHTML='<section class="panel"><h2>Dashboard belum dapat dimuat</h2><p>Terjadi kesalahan saat membaca tampilan dashboard: '+esc(renderError?.message||renderError)+'. Data lokal tidak dihapus. Silakan muat ulang setelah koneksi diperiksa.</p></section>';setSyncStatus('Dashboard gagal dimuat: '+(renderError?.message||renderError))}initPaoyinCloud().finally(()=>{const splash=document.querySelector('#paoyin-management-loading');const elapsed=Date.now()-(window.__paoyinLoadingStarted||Date.now());const remaining=Math.max(0,3000-elapsed);setTimeout(()=>{if(splash)splash.classList.add('is-hidden');clearTimeout(window.__paoyinLoadingFallback)},remaining)});
if(!window.__paoyinMonthlyArchiveTimer){window.__paoyinMonthlyArchiveTimer=setInterval(()=>{if(cloudReady)ensureMonthlyReports()},60000)}
// Pastikan semua handler hapus tersedia untuk tombol aksi pada tabel.
Object.assign(window,{setDashboardOperationalStatus,loadDashboardOperationalSettings,deleteMaster,deletePurchase,deleteStockOut,deleteSale,deleteExpenseById,deleteExpense,deleteFunding,deleteLedgerEntry,deleteSettlement,deleteStockCount,deleteRefund,deleteCashClosing,deleteShift,deleteCancelledOnlineOrder,saveLoyaltyProgram,loyalitas,loadPaoyinMembers,submitPaoyinMember,savePaoyinMember,togglePaoyinMember,removePaoyinMember});

// Penanganan klik hapus terpusat agar tombol tabel tidak bergantung pada inline onclick.
app.addEventListener('click',function(e){
 const button=e.target.closest('button[onclick]');
 if(!button)return;
 const expression=(button.getAttribute('onclick')||'').trim();
 const match=expression.match(/^(delete[A-Za-z0-9_]*)\((.*)\);?$/);
 if(!match)return;
 const handler=window[match[1]];
 if(typeof handler!=='function'){e.preventDefault();e.stopImmediatePropagation();alert('Fungsi hapus belum termuat: '+match[1]);return;}
 const raw=match[2].trim();
 const args=raw?raw.match(/'[^']*'|"[^"]*"|\d+(?:\.\d+)?/g):[];
 if(raw&&(!args||args.join(',')!==raw.replace(/\\s/g,'').replace(/,/g,',').match(/'[^']*'|"[^"]*"|\d+(?:\.\d+)?/g)?.join(','))){
  e.preventDefault();e.stopImmediatePropagation();alert('Parameter tombol hapus tidak valid.');return;
 }
 const values=(args||[]).map(v=>v[0]==="'"||v[0]==='"'?v.slice(1,-1):Number(v));
 e.preventDefault();e.stopImmediatePropagation();
 try{handler(...values)}catch(err){alert('Gagal menghapus data: '+(err?.message||err))}
},true);


// Pastikan seluruh aksi kasir tersedia untuk atribut onclick pada semua browser.
Object.assign(window,{addCart,checkout,saveUnpaidPosOrder,changePosQty,setPosQty,removePosCartItem,closePosOptions,savePosOptions,printPosOrder,editUnpaidPosOrder,editPaidPosOrder,confirmPosOrderPayment,cancelPosOrder});
Object.assign(window,{editOnlinePaidOrder});



// Antrean barista terpadu: gabungkan pesanan website dan seluruh penjualan kasir.
const __paoyinOriginalCheckout=checkout;
checkout=async function(){
 const before=new Set((db.sales||[]).map(s=>s.id));
 await __paoyinOriginalCheckout();
 const sale=(db.sales||[]).find(s=>!before.has(s.id));
 if(!sale)return;
 db.orders=db.orders||[];
 if(!db.orders.some(o=>o.saleId===sale.id)){
  db.orders.push({id:id(),saleId:sale.id,date:sale.date||today(),timestamp:sale.timestamp||new Date().toISOString(),items:(sale.items||[]).map(i=>({...i})),total:sale.total,source:sale.source||'Kasir',status:'Dibayar',paymentStatus:'Lunas',method:sale.method,baristaStatus:'Menunggu dibuat',baristaCreatedAt:new Date().toISOString()});
  save();
 }
};
const __paoyinOriginalConfirmPosOrderPayment=confirmPosOrderPayment;
confirmPosOrderPayment=async function(orderId){
 await __paoyinOriginalConfirmPosOrderPayment(orderId);
 const order=(db.orders||[]).find(o=>o.id===orderId);
 if(order&&order.paymentStatus==='Lunas'&&!order.baristaStatus){
  order.baristaStatus='Menunggu dibuat';
  order.baristaCreatedAt=new Date().toISOString();
  save();
 }
};
function updateCashierBaristaStatus(orderId,next){
 const order=(db.orders||[]).find(o=>o.id===orderId);
 if(!order)return alert('Pesanan kasir tidak ditemukan.');
 const allowed=['Menunggu dibuat','Sedang dibuat','Siap diserahkan','Sudah diserahkan'];
 if(!allowed.includes(next))return;
 const current=order.baristaStatus||'Menunggu dibuat';
 const progression=allowed.indexOf(next),currentIndex=allowed.indexOf(current);
 if(progression<currentIndex)return alert('Status antrean tidak dapat dimundurkan.');
 order.baristaStatus=next;
 order.baristaUpdatedAt=new Date().toISOString();
 save();
 barista();
}

async function upahbarista(){
 app.innerHTML='<div class="panel"><h2>Rekap Upah Barista</h2><p class="muted">Memuat pesanan selesai…</p></div>';
 if(!cloudReady||!cloud){app.innerHTML=note('Koneksi data belum siap. Coba muat ulang halaman ini.');return}
 const {data:online,error}=await cloud.from('paoyin_online_orders').select('id,order_code,customer_name,items,created_at,updated_at,status,payment_status').eq('status','Selesai').order('updated_at',{ascending:true}).limit(1000);
 if(error){app.innerHTML=note('Pesanan selesai dari website gagal dimuat: '+esc(error.message));return}
 const cashier=(db.sales||[]).filter(s=>!s.onlineOrderId).map(s=>{
  const linked=(db.orders||[]).find(o=>o.saleId===s.id);
  if(!linked||linked.baristaStatus!=='Sudah diserahkan'||s.cancelled)return null;
  const items=Array.isArray(s.items)?s.items:[];
  return {key:'kasir:'+linked.id,code:linked.saleId||s.id,source:s.source||'Kasir',items,cups:baristaCupCount(items),completedAt:linked.baristaUpdatedAt||s.timestamp||s.date,customer:linked.customerName||s.customerName||'Pesanan kasir'};
 }).filter(Boolean);
 const web=(online||[]).map(o=>{
  const items=(o.items||[]).map(i=>({...i,qty:Number(i.quantity??i.qty)||0}));
  return {key:'online:'+o.id,code:o.order_code||o.id,source:'Online',items,cups:baristaCupCount(items),completedAt:o.updated_at||o.created_at,customer:o.customer_name||'Nama tidak tersedia'};
 });
 const manual=(db.baristaManualEntries||[]).map(e=>({key:'manual:'+e.id,code:'',source:'Input Manual',items:[{name:e.menu,qty:Number(e.cups)||0,price:0}],cups:Number(e.cups)||0,completedAt:e.completedAt,customer:e.customer||'Tidak disebutkan',manualId:e.id,notes:e.notes||''}));
 const adjustments=db.baristaWageAdjustments||{};
 const orders=[...cashier,...web,...manual].sort((a,b)=>new Date(a.completedAt||0)-new Date(b.completedAt||0)).map(order=>{
  const adjustment=adjustments[order.key];
  return adjustment?{...order,cups:Number.isInteger(Number(adjustment.cups))?Number(adjustment.cups):order.cups,wageExcluded:!!adjustment.excluded}:order;
 });
 window.__paoyinBaristaPayOrders=orders;
 baristaAutoCloseDue(orders.filter(o=>!o.wageExcluded));
 app.innerHTML=renderBaristaPaySummary(orders);
}

async function persistBaristaManualEntry(entryId,actionLabel){
 if(!save()){alert('Data gagal disimpan di perangkat. Entri belum dianggap tersimpan.');return false}
 if(!cloudReady||!cloudUser){alert('Akun cloud belum siap. Entri masih tersimpan di perangkat, tetapi belum aman untuk ditinggalkan.');return false}
 await syncCloudNow();
 if(cloudDirty){alert('Entri '+actionLabel+' belum berhasil dikirim ke cloud. Data lokal tetap dipertahankan. Periksa status sinkronisasi sebelum meninggalkan halaman.');return false}
 try{
  const row=await fetchCloudRow();
  const found=(row?.payload?.baristaManualEntries||[]).some(x=>x.id===entryId);
  if(!found)throw Error('Entri belum ditemukan pada data cloud setelah penyimpanan.');
  cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;
  setSyncStatus('Tersimpan dan terverifikasi di cloud · '+new Date(row.updated_at).toLocaleTimeString('id-ID'));
  alert('Berhasil disimpan. Data sudah terverifikasi tersimpan di cloud.');
  upahbarista();return true;
 }catch(e){
  cloudDirty=true;setSyncStatus('Verifikasi cloud gagal: '+e.message);
  alert('Data masih ada di perangkat, tetapi belum dapat diverifikasi di cloud. Jangan tutup halaman atau logout dulu. '+e.message);return false;
 }
}
async function addBaristaManualEntry(){
 const prior=document.getElementById('barista-manual-entry-dialog');if(prior)prior.remove();
 const todayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date());
 const dialog=document.createElement('dialog');dialog.id='barista-manual-entry-dialog';
 dialog.style.cssText='border:0;border-radius:16px;padding:0;width:min(92vw,480px);box-shadow:0 12px 50px #0004';
 dialog.innerHTML='<form id="barista-manual-entry-form" style="padding:20px;display:grid;gap:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2 style="margin:0">Tambah Cup Manual</h2><button type="button" class="btn" id="barista-manual-cancel">Tutup</button></div><label>Atas nama<input name="customer" class="field" required maxlength="100" placeholder="Nama pelanggan / keterangan"></label><label>Menu yang dibuat<input name="menu" class="field" required maxlength="120" value="Es Kopi Susu"></label><label>Jumlah cup<input name="cups" class="field" type="number" min="1" step="1" value="1" required></label><label>Tanggal dibuat<input name="date" class="field" type="date" value="'+todayKey+'" required></label><label>Keterangan (opsional)<input name="notes" class="field" maxlength="250" placeholder="Contoh: kopi khusus, tidak ada pembayaran"></label><p class="muted" style="margin:0;font-size:12px">Data baru dianggap aman setelah muncul konfirmasi berhasil disimpan dan terverifikasi di cloud.</p><button class="btn dark" id="barista-manual-save" type="submit">Simpan</button></form>';
 document.body.appendChild(dialog);
 const close=()=>{dialog.close();dialog.remove()};
 dialog.querySelector('#barista-manual-cancel').addEventListener('click',close);
 dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
 dialog.querySelector('form').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.currentTarget,button=dialog.querySelector('#barista-manual-save');
  const data=new FormData(form),customer=String(data.get('customer')||'').trim(),menu=String(data.get('menu')||'').trim(),cups=Number(data.get('cups')),dateRaw=String(data.get('date')||''),notes=String(data.get('notes')||'').trim();
  if(!customer||!menu||!Number.isInteger(cups)||cups<1||!/^\\d{4}-\\d{2}-\\d{2}$/.test(dateRaw)){alert('Periksa kembali nama, menu, jumlah cup, dan tanggal.');return}
  const entry={id:id(),customer,menu,cups,completedAt:new Date(dateRaw+'T12:00:00+07:00').toISOString(),notes,createdAt:new Date().toISOString()};
  db.baristaManualEntries=db.baristaManualEntries||[];db.baristaManualEntries.push(entry);db.baristaManualDeletedIds=(db.baristaManualDeletedIds||[]).filter(x=>x!==entry.id);
  button.disabled=true;button.textContent='Menyimpan dan memverifikasi…';
  const ok=await persistBaristaManualEntry(entry.id,'ditambahkan');
  if(ok)close();else{button.disabled=false;button.textContent='Coba simpan lagi'}
 });
 dialog.showModal();
}
async function editBaristaManualEntry(entryId){
 const e=(db.baristaManualEntries||[]).find(x=>x.id===entryId);if(!e)return;
 const customer=prompt('Atas nama',e.customer||'');if(customer===null)return;
 const menu=prompt('Menu kopi',e.menu||'');if(menu===null)return;
 const cupsRaw=prompt('Jumlah cup',String(e.cups||1));if(cupsRaw===null)return;
 const cups=Number(String(cupsRaw).replace(/[^0-9]/g,''));if(!Number.isInteger(cups)||cups<1)return alert('Jumlah cup harus bilangan bulat minimal 1.');
 const dateRaw=prompt('Tanggal dibuat (YYYY-MM-DD)',new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date(e.completedAt)));if(dateRaw===null)return;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(dateRaw))return alert('Format tanggal harus YYYY-MM-DD.');
 db.baristaManualDeletedIds=(db.baristaManualDeletedIds||[]).filter(x=>x!==entryId);e.customer=customer.trim()||'Tidak disebutkan';e.menu=menu.trim()||'Menu tidak disebutkan';e.cups=cups;e.completedAt=new Date(dateRaw+'T12:00:00+07:00').toISOString();e.notes=prompt('Keterangan (opsional)',e.notes||'')||'';
 await persistBaristaManualEntry(entryId,'diperbarui');
}
async function deleteBaristaManualEntry(entryId){
 const e=(db.baristaManualEntries||[]).find(x=>x.id===entryId);if(!e)return;
 if(!confirm('Hapus input manual '+(e.menu||'')+' atas nama '+(e.customer||'')+'?'))return;
 db.baristaManualEntries=db.baristaManualEntries.filter(x=>x.id!==entryId);db.baristaManualDeletedIds=db.baristaManualDeletedIds||[];if(!db.baristaManualDeletedIds.includes(entryId))db.baristaManualDeletedIds.push(entryId);
 if(!save())return alert('Gagal menyimpan penghapusan di perangkat.');
 await syncCloudNow();
 if(cloudDirty)return alert('Penghapusan belum tersinkron ke cloud. Data lokal tetap dipertahankan; periksa status sinkronisasi.');
 const row=await fetchCloudRow();
 if((row?.payload?.baristaManualEntries||[]).some(x=>x.id===entryId))return alert('Cloud masih memiliki entri ini. Penghapusan belum terverifikasi.');
 cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;setSyncStatus('Penghapusan terverifikasi di cloud.');upahbarista();
}

function cashierVoucherLabel(order){
 const items=Array.isArray(order?.items)?order.items:[];
 const hasVoucher=!!(order?.use_voucher||order?.useVoucher||order?.promo_key||order?.promoKey||order?.point_voucher_code||order?.pointVoucherCode||order?.member_voucher_code||order?.memberVoucherCode||order?.birthday_voucher_code||order?.birthdayVoucherCode||order?.voucher_code||order?.voucherCode||items.some(i=>i?.isVoucherReward||i?.is_voucher_reward||i?.isBirthdayReward||i?.is_birthday_reward||i?.voucherReward||i?.voucher_reward));
 const freeItems=items.filter(i=>i?.isVoucherReward||i?.is_voucher_reward||i?.isBirthdayReward||i?.is_birthday_reward||i?.voucherReward||i?.voucher_reward||(hasVoucher&&Number.isFinite(Number(i?.unitPrice??i?.unit_price??i?.price))&&Number(i?.unitPrice??i?.unit_price??i?.price)===0));
 const discountLine=items.some(i=>/diskon voucher|promo beli/i.test(String(i?.name||'')));
 if(!hasVoucher&&!freeItems.length&&!discountLine)return '';
 const names=freeItems.map(i=>String(i.name||'Menu gratis')).join(', ');
 return '<div class="barista-voucher-flag" style="margin:9px 0;padding:9px 11px;border:1px solid #e5c400;background:#fff9cf;border-radius:10px;color:#5b4b00;font-size:12px;font-weight:800">🎟️ VOUCHER DIGUNAKAN'+(names?'<div style="margin-top:4px;font-weight:600">🎁 Menu gratis: '+esc(names)+'</div>':'')+(discountLine?'<div style="margin-top:4px;font-weight:600">Diskon bundling diterapkan</div>':'')+'</div>';
}

function baristaCupCount(items){
 return (Array.isArray(items)?items:[]).reduce((sum,item)=>sum+Math.max(0,Number(item?.quantity??item?.qty??item?.count??1)||0),0);
}
function baristaClosureKeys(){
 return new Set((db.baristaClosings||[]).flatMap(record=>record.orderKeys||[]));
}
function baristaFormatDate(value){
 if(!value)return '-';
 return new Date(value).toLocaleDateString('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'short',year:'numeric'});
}
function ensureBaristaClosureFinance(record){
 if(!record||record.financeExpenseId)return;
 db.expenses=db.expenses||[];db.expenseDues=db.expenseDues||[];
 const start=record.startAt?new Date(record.startAt):new Date((record.autoWeekKey||today())+'T00:00:00+07:00');
 const end=record.endAt?new Date(record.endAt):new Date(start.getTime()+5*86400000);
 const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(end);
 const amount=Number(record.cupCount||0)*1500;
 const expenseId=id(),dueId=id(),accountId=db.accounts.find(a=>a.id==='cash')?.id||db.accounts[0]?.id||'';
 const period=baristaFormatDate(start)+' – '+baristaFormatDate(end);
 db.expenses.push({id:expenseId,date,category:'Gaji',memo:'Upah Barista · '+period+' · '+Number(record.cupCount||0)+' cup',amount,payerName:'Barista PAOYIN',fundType:'business',accountId,method:'Tunai',baristaClosureId:record.id});
 db.expenseDues.push({id:dueId,expenseId,date,category:'Gaji',personName:'Barista PAOYIN',memo:'Upah Barista · '+period+' · '+Number(record.cupCount||0)+' cup',amount,paidAmount:0,status:'Belum dibayar',baristaClosureId:record.id});
 record.financeExpenseId=expenseId;record.financeDueId=dueId;record.totalAmount=amount;record.paymentStatus='Belum dibayar';
}
function refreshBaristaClosurePaymentState(record){
 const due=(db.expenseDues||[]).find(x=>x.id===record?.financeDueId||x.baristaClosureId===record?.id);
 if(!due)return;
 const paid=Number(due.paidAmount||0),total=Number(due.amount||record.totalAmount||0);
 record.paymentStatus=paid>=total?'Sudah dibayar':paid>0?'Dibayar sebagian':'Belum dibayar';
 if(paid>0){
  const last=(db.settlements||[]).filter(x=>x.kind==='expense'&&x.obligationId===due.id).sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];
  record.paidAt=last?.date||record.paidAt||'';
 }
}
function baristaAutoCloseDue(orders){
 const now=new Date(),parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const todayKey=p.year+'-'+p.month+'-'+p.day,todayDate=new Date(todayKey+'T00:00:00+07:00');
 const weekday=new Date(todayKey+'T00:00:00Z').getUTCDay();
 if(weekday===6)return;
 const saturdayEnd=new Date(todayDate.getTime()-weekday*86400000-1);
 const saturdayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(saturdayEnd);
 if((db.baristaClosings||[]).some(x=>x.autoWeekKey===saturdayKey))return;
 const keys=baristaClosureKeys(),eligible=orders.filter(o=>!keys.has(o.key)&&new Date(o.completedAt||0)<=saturdayEnd);
 if(!eligible.length)return;
 const cups=eligible.reduce((n,o)=>n+o.cups,0);
 db.baristaClosings=db.baristaClosings||[];
 const saturdayStart=new Date(saturdayEnd.getTime()-5*86400000+1);
 const record={id:id(),autoWeekKey:saturdayKey,kind:'Otomatis mingguan',startAt:saturdayStart.toISOString(),endAt:saturdayEnd.toISOString(),closedAt:new Date().toISOString(),orderKeys:eligible.map(o=>o.key),ordersSnapshot:eligible.map(o=>({key:o.key,code:o.code,customer:o.customer,source:o.source,items:o.items,cups:o.cups,completedAt:o.completedAt})),cupCount:cups,totalAmount:cups*1500,paymentStatus:'Belum dibayar'};
 db.baristaClosings.push(record);ensureBaristaClosureFinance(record);save();
}

function closeBaristaPeriod(){
 alert('Rekap upah ditutup otomatis setiap Minggu untuk periode Senin–Sabtu. Dengan begitu, satu minggu tidak terpecah menjadi beberapa penutupan.');
}

function setBaristaClosureAmount(closureId){
 const record=(db.baristaClosings||[]).find(x=>x.id===closureId);if(!record)return;
 const value=prompt('Masukkan nominal upah untuk '+Number(record.cupCount||0)+' cup (Rp). Isi 0 jika belum ditentukan:',record.totalAmount??'');
 if(value===null)return;
 const amount=Number(String(value).replace(/[^0-9]/g,''));
 if(!Number.isFinite(amount)||amount<0)return alert('Nominal tidak valid.');
 record.totalAmount=amount;save();upahbarista();
}
function markBaristaClosurePaid(closureId){
 const record=(db.baristaClosings||[]).find(x=>x.id===closureId);if(!record)return;
 ensureBaristaClosureFinance(record);save();
 alert('Upah Barista sudah tercatat di Keuangan sebagai tanggungan Gaji. Untuk membayar dan mengurangi saldo kas/rekening, buka menu Keuangan → Utang & Sumber Dana → Bayar tanggungan pengeluaran / gaji.');
 page('dana');
}
function baristaClosurePeriodLabel(record){
 if(record?.endAt){
  const end=new Date(record.endAt);
  const start=record.startAt?new Date(record.startAt):new Date(end.getTime()-7*86400000+1);
  return 'Periode kerja '+baristaFormatDate(start)+' – '+baristaFormatDate(end)+' · Ditutup '+baristaFormatDate(record.closedAt);
 }
 if(record?.autoWeekKey)return 'Periode kerja sampai '+baristaFormatDate(record.autoWeekKey+'T23:59:59+07:00')+' · Ditutup '+baristaFormatDate(record.closedAt);
 return 'Ditutup '+baristaFormatDate(record.closedAt);
}

async function persistBaristaClosureEdit(closureId){
 if(!save()){alert('Perubahan gagal disimpan di perangkat.');return false}
 if(!cloudReady||!cloudUser){alert('Akun cloud belum siap. Perubahan lokal dipertahankan, tetapi belum aman ditinggalkan.');return false}
 await syncCloudNow();
 if(cloudDirty){alert('Perubahan belum tersinkron ke cloud. Periksa status sinkronisasi.');return false}
 try{
  const row=await fetchCloudRow(),records=row?.payload?.baristaClosings||[];
  if(!records.some(r=>r.id===closureId))throw Error('Rekap belum ditemukan di cloud.');
  cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;
  setSyncStatus('Perubahan rekap tersimpan dan terverifikasi di cloud.');
  upahbarista();return true;
 }catch(err){cloudDirty=true;setSyncStatus('Verifikasi perubahan rekap gagal: '+err.message);alert('Perubahan masih tersimpan di perangkat, tetapi belum terverifikasi di cloud. '+err.message);return false}
}
function recalculateBaristaClosure(record){
 const snapshots=Array.isArray(record.ordersSnapshot)?record.ordersSnapshot:[];
 record.cupCount=snapshots.reduce((n,o)=>n+Math.max(0,Number(o.cups)||0),0);
 record.totalAmount=record.cupCount*1500;
 const expense=(db.expenses||[]).find(x=>x.id===record.financeExpenseId||x.baristaClosureId===record.id);
 const due=(db.expenseDues||[]).find(x=>x.id===record.financeDueId||x.baristaClosureId===record.id);
 if(expense){expense.amount=record.totalAmount;expense.memo='Upah Barista · '+baristaClosurePeriodLabel(record)+' · '+record.cupCount+' cup'}
 if(due){due.amount=record.totalAmount;due.memo='Upah Barista · '+baristaClosurePeriodLabel(record)+' · '+record.cupCount+' cup';due.status=Number(due.paidAmount||0)>=record.totalAmount?'Lunas':Number(due.paidAmount||0)>0?'Dibayar sebagian':'Belum dibayar'}
 refreshBaristaClosurePaymentState(record);
}
async function editBaristaClosedOrder(closureId,orderKey){
 const record=(db.baristaClosings||[]).find(r=>r.id===closureId),order=record?.ordersSnapshot?.find(o=>o.key===orderKey);if(!order)return;
 const customer=prompt('Atas nama',order.customer||'');if(customer===null)return;
 const cupsRaw=prompt('Jumlah cup untuk upah',String(order.cups||0));if(cupsRaw===null)return;
 const cups=Number(cupsRaw);if(!Number.isInteger(cups)||cups<0)return alert('Jumlah cup harus bilangan bulat minimal 0.');
 const dateRaw=prompt('Tanggal selesai (YYYY-MM-DD)',new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date(order.completedAt||Date.now())));if(dateRaw===null)return;
 if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(dateRaw))return alert('Format tanggal harus YYYY-MM-DD.');
 order.customer=customer.trim()||'Nama tidak disebutkan';order.cups=cups;order.completedAt=new Date(dateRaw+'T12:00:00+07:00').toISOString();
 if(Array.isArray(order.items)&&order.items.length===1){order.items[0].qty=cups;order.items[0].quantity=cups}
 recalculateBaristaClosure(record);await persistBaristaClosureEdit(closureId);
}
async function deleteBaristaClosedOrder(closureId,orderKey){
 const record=(db.baristaClosings||[]).find(r=>r.id===closureId);if(!record)return;
 const order=(record.ordersSnapshot||[]).find(o=>o.key===orderKey);if(!order)return;
 if(!confirm('Hapus rincian '+(order.code||order.customer||'pesanan ini')+' dari perhitungan upah? Pesanan asli di kasir/website tidak akan dihapus.'))return;
 record.ordersSnapshot=(record.ordersSnapshot||[]).filter(o=>o.key!==orderKey);
 record.orderKeys=Array.from(new Set([...(record.orderKeys||[]),orderKey]));
 recalculateBaristaClosure(record);await persistBaristaClosureEdit(closureId);
}
function baristaOrderDetailHtml(order,closureId){
 const items=(order.items||[]).map(i=>{
  const qty=Number(i.qty??i.quantity??i.count??1)||0;
  const variant=i.variantLabel||Object.entries(i.options||{}).map(([k,v])=>k+': '+v).join(', ');
  const free=Number(i.price??i.unitPrice??i.unit_price??0)===0||/gratis/i.test(String(i.name||''))||!!i.promo;
  return '<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0"><span>'+esc(i.name||'Menu')+(variant?' <small class="muted">('+esc(variant)+')</small>':'')+(free?' <small style="color:#8a6b00;font-weight:700">GRATIS/VOUCHER</small>':'')+'</span><b>× '+qty+'</b></div>';
 }).join('');
 const voucher=(order.items||[]).some(i=>Number(i.price??i.unitPrice??i.unit_price??0)===0||/gratis/i.test(String(i.name||''))||!!i.promo);
 return '<div style="margin-top:7px;padding:9px 11px;background:#fafafa;border:1px solid #eee;border-radius:10px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>Atas nama: '+esc(order.customer||'Nama tidak tersedia')+'</b><div class="muted" style="font-size:11px">'+esc(order.source||'')+' · '+baristaFormatDate(order.completedAt)+(order.code?' · Kode: '+esc(order.code):'')+'</div></div></div>'+(items||'<span class="muted">Rincian menu tidak tersedia</span>')+'<div style="display:flex;justify-content:space-between;border-top:1px solid #e5e5e5;margin-top:5px;padding-top:6px"><b>Total cup</b><b>'+Number(order.cups||0)+' cup · '+money(Number(order.cups||0)*1500)+'</b></div>'+(order.manualId?'<div style="font-size:11px;color:#555;margin-top:5px">Input manual · '+esc(order.notes||'Tidak masuk pembayaran')+'</div><div class="actions" style="margin-top:7px"><button class="btn" type="button" onclick="editBaristaManualEntry(\''+order.manualId+'\')">Edit</button><button class="btn danger" type="button" onclick="deleteBaristaManualEntry(\''+order.manualId+'\')">Hapus</button></div>':'')+(closureId?'<div class="actions" style="margin-top:8px"><button class="btn" type="button" onclick="editBaristaClosedOrder(\''+closureId+'\',\''+esc(order.key)+'\')">Edit rincian</button><button class="btn danger" type="button" onclick="deleteBaristaClosedOrder(\''+closureId+'\',\''+esc(order.key)+'\')">Hapus dari upah</button></div>':'')+(voucher?'<div style="font-size:11px;color:#8a6b00;font-weight:700;margin-top:4px">Pesanan menggunakan menu promo/voucher; cup tetap dihitung untuk upah.</div>':'')+'</div>';
}
function baristaWeekStartKey(value){
 const date=new Date(value);
 if(!Number.isFinite(date.getTime()))return '';
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const key=p.year+'-'+p.month+'-'+p.day;
 const weekday=new Date(key+'T00:00:00Z').getUTCDay();
 const mondayOffset=(weekday+6)%7;
 return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date(new Date(key+'T00:00:00+07:00').getTime()-mondayOffset*86400000));
}
function openBaristaWeekDetail(periodKey){
 const group=(window.__paoyinBaristaWeekGroups||[]).find(x=>x.periodKey===periodKey);
 const dialog=document.getElementById('barista-week-detail-dialog');
 if(!group||!dialog)return;
 const totalCups=group.records.reduce((n,r)=>n+Number(r.cupCount||0),0);
 const totalAmount=totalCups*1500;
 group.records.forEach(refreshBaristaClosurePaymentState);
  const allPaid=group.records.every(r=>r.paymentStatus==='Sudah dibayar');
 const start=group.periodKey;
 const end=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date(new Date(start+'T00:00:00+07:00').getTime()+5*86400000));
 const unique=new Map();
 group.snapshots.forEach(order=>{if(order?.key)unique.set(order.key,order)});
 const payments=group.records.map(record=>record.paymentStatus==='Sudah dibayar'
  ?'<div class="muted" style="font-size:12px;margin:6px 0">Catatan pembayaran '+money(Number(record.cupCount||0)*1500)+' · Lunas '+baristaFormatDate(record.paidAt)+'</div>'
  :'<div style="margin:8px 0"><button class="btn dark" type="button" onclick="markBaristaClosurePaid(\''+record.id+'\');openBaristaWeekDetail(\''+periodKey+'\')">Atur pembayaran di Keuangan · '+money(Number(record.cupCount||0)*1500)+'</button></div>'
 ).join('');
 dialog.innerHTML='<div style="padding:18px;max-width:760px;width:min(92vw,760px);max-height:80vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h2 style="margin:0">Detail Rekap Barista</h2><div class="muted">'+baristaFormatDate(start+'T00:00:00+07:00')+' – '+baristaFormatDate(end+'T23:59:59+07:00')+'</div></div><button class="btn" type="button" onclick="document.getElementById(\'barista-week-detail-dialog\').close()">Tutup</button></div><div style="margin:14px 0;padding:12px;background:#fff9cf;border-radius:12px"><b>'+totalCups+' cup · '+money(totalAmount)+'</b><div class="muted">'+(allPaid?'Sudah dibayar':'Pembayaran belum lengkap')+'</div></div><h3>Status pembayaran</h3>'+payments+'<h3>Daftar pesanan</h3>'+(Array.from(unique.values()).map(order=>baristaOrderDetailHtml(order,group.records.find(r=>(r.ordersSnapshot||[]).some(x=>x.key===order.key))?.id)).join('')||'<p class="muted">Rincian historis pesanan lama belum tersimpan.</p>')+'</div>';
 dialog.showModal();
}
async function persistBaristaWageAdjustment(orderKey){
 if(!save()){alert('Perubahan upah gagal disimpan di perangkat.');return false}
 if(!cloudReady||!cloudUser){alert('Akun cloud belum siap. Perubahan hanya tersimpan di perangkat untuk sementara.');return false}
 await syncCloudNow();
 if(cloudDirty){alert('Perubahan belum berhasil disinkronkan ke cloud. Periksa status sinkronisasi.');return false}
 try{
  const row=await fetchCloudRow(),saved=row?.payload?.baristaWageAdjustments?.[orderKey],local=db.baristaWageAdjustments?.[orderKey];
  if(!saved||JSON.stringify(saved)!==JSON.stringify(local))throw Error('Perubahan belum terverifikasi pada data cloud.');
  cloudVersion=Number(row.version)||cloudVersion;cloudDirty=false;
  setSyncStatus('Penyesuaian upah tersimpan dan terverifikasi di cloud.');
  upahbarista();return true;
 }catch(e){cloudDirty=true;setSyncStatus('Verifikasi penyesuaian upah gagal: '+e.message);alert('Perubahan masih ada di perangkat, tetapi belum terverifikasi di cloud. '+e.message);return false}
}
async function editBaristaPendingOrder(orderKey){
 const order=(window.__paoyinBaristaPayOrders||[]).find(o=>o.key===orderKey);if(!order)return;
 const prior=db.baristaWageAdjustments?.[orderKey],current=Number(prior?.cups??order.cups??0);
 const raw=prompt('Jumlah cup yang benar-benar dibuat Barista untuk upah',String(current));if(raw===null)return;
 const cups=Number(raw);if(!Number.isInteger(cups)||cups<0)return alert('Jumlah cup harus bilangan bulat minimal 0.');
 db.baristaWageAdjustments=db.baristaWageAdjustments||{};
 db.baristaWageAdjustments[orderKey]={...(prior||{}),cups,excluded:false};
 await persistBaristaWageAdjustment(orderKey);
}
async function setBaristaPendingOrderExcluded(orderKey,excluded){
 const order=(window.__paoyinBaristaPayOrders||[]).find(o=>o.key===orderKey);if(!order)return;
 if(excluded&&!confirm('Keluarkan pesanan '+(order.code||order.customer||'ini')+' dari perhitungan upah Barista? Transaksi penjualan asli tetap tersimpan.'))return;
 db.baristaWageAdjustments=db.baristaWageAdjustments||{};
 const prior=db.baristaWageAdjustments[orderKey]||{};
 db.baristaWageAdjustments[orderKey]={...prior,excluded:!!excluded};
 await persistBaristaWageAdjustment(orderKey);
}
function renderBaristaPaySummary(orders){
 db.baristaClosings=db.baristaClosings||[];
 const closedKeys=baristaClosureKeys(),currentOrders=orders.filter(o=>!closedKeys.has(o.key)),pending=currentOrders.filter(o=>!o.wageExcluded);
 const cups=pending.reduce((n,o)=>n+Number(o.cups||0),0),wage=cups*1500;
 const currentDetails=currentOrders.map(order=>{
  const items=(order.items||[]).map(i=>'<div style="display:flex;justify-content:space-between;gap:8px;padding:2px 0"><span>'+esc(i.name||'Menu')+'</span><b>× '+Number(i.qty??i.quantity??i.count??0)+'</b></div>').join('');
  const icon=(path)=>'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  return '<details style="border-top:1px solid #eee;padding:7px 2px"><summary style="display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer;list-style:inside"><span style="min-width:0;flex:1"><b>Atas nama: '+esc(order.customer||'Nama tidak tersedia')+'</b><small class="muted" style="display:block">'+esc(order.source||'')+' · '+baristaFormatDate(order.completedAt)+(order.code?' · Kode: '+esc(order.code):'')+(order.wageExcluded?' · Dikecualikan':'')+'</small></span><b style="white-space:nowrap">'+Number(order.cups||0)+' cup · '+money(Number(order.cups||0)*1500)+'</b></summary><div style="padding:7px 4px 2px 20px">'+items+'<div class="actions" style="display:flex;gap:6px;margin-top:7px"><button class="btn" style="padding:5px 8px;min-width:34px" type="button" title="Edit jumlah upah" aria-label="Edit jumlah upah" onclick="editBaristaPendingOrder(\''+esc(order.key)+'\')">'+icon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>')+'</button><button class="btn'+(order.wageExcluded?'':' danger')+'" style="padding:5px 8px;min-width:34px" type="button" title="'+(order.wageExcluded?'Kembalikan ke upah':'Hapus dari upah')+'" aria-label="'+(order.wageExcluded?'Kembalikan ke upah':'Hapus dari upah')+'" onclick="setBaristaPendingOrderExcluded(\''+esc(order.key)+'\','+(order.wageExcluded?'false':'true')+')">'+(order.wageExcluded?icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'):icon('<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>'))+'</button></div></div></details>';
 }).join('');
 const byKey=new Map(orders.map(o=>[o.key,o]));
 const groups=new Map();
 db.baristaClosings.forEach(record=>{
  const snapshots=Array.isArray(record.ordersSnapshot)?record.ordersSnapshot:(record.orderKeys||[]).map(k=>byKey.get(k)).filter(Boolean);
  const dates=snapshots.map(o=>o.completedAt).filter(Boolean);
  const periodKey=dates.map(baristaWeekStartKey).filter(Boolean).sort()[0]||(record.startAt?baristaWeekStartKey(record.startAt):record.autoWeekKey||'legacy:'+record.id);
  if(!groups.has(periodKey))groups.set(periodKey,{periodKey,records:[],snapshots:[]});
  const group=groups.get(periodKey);
  group.records.push(record);group.snapshots.push(...snapshots);
 });
 const groupedHistory=[...groups.values()].sort((a,b)=>String(b.periodKey).localeCompare(String(a.periodKey)));
 window.__paoyinBaristaWeekGroups=groupedHistory;
 const historyHtml=groupedHistory.map(group=>{
  const totalCups=group.records.reduce((n,r)=>n+Number(r.cupCount||0),0);
  const allPaid=group.records.every(r=>r.paymentStatus==='Sudah dibayar');
  const start=group.periodKey;
  const end=/^\d{4}-\d{2}-\d{2}$/.test(start)?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date(new Date(start+'T00:00:00+07:00').getTime()+5*86400000)):'';
  const label=/^\d{4}-\d{2}-\d{2}$/.test(start)?baristaFormatDate(start+'T00:00:00+07:00')+' – '+baristaFormatDate(end+'T23:59:59+07:00'):'Periode lama';
  return '<button type="button" class="barista-week-row" onclick="openBaristaWeekDetail(\''+esc(start)+'\')" style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:12px;text-align:left;border:0;border-top:1px solid #eee;background:transparent;padding:14px 4px;cursor:pointer"><span><b>'+esc(label)+'</b><span class="muted" style="display:block;font-size:12px">'+(allPaid?'Sudah dibayar':'Belum lunas')+'</span></span><span style="text-align:right;white-space:nowrap"><b>'+totalCups+' cup</b><span class="muted" style="display:block;font-size:12px">'+money(totalCups*1500)+' · Detail ›</span></span></button>';
 }).join('');
 return '<section class="panel" style="margin-top:14px"><div class="section-head"><div><h2>Rekap Upah Barista</h2><p class="muted">Senin–Sabtu · Tutup otomatis Minggu · Rp1.500/cup</p></div></div><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:8px 0 12px"><div><strong style="font-size:22px">'+cups+' cup</strong><span class="muted" style="margin-left:8px">· '+money(wage)+'</span></div><button class="btn" style="padding:6px 10px;min-width:36px" type="button" title="Tambah cup manual" aria-label="Tambah cup manual" onclick="addBaristaManualEntry()">＋</button></div><details style="border-top:1px solid #eee;border-bottom:1px solid #eee;padding:9px 2px"><summary style="cursor:pointer;font-weight:700">Rincian pesanan berjalan · '+currentOrders.length+'</summary><div style="padding-top:6px">'+(currentDetails||'<p class="muted">Belum ada pesanan.</p>')+'</div></details><details style="padding:9px 2px"><summary style="cursor:pointer;font-weight:700">Riwayat rekap mingguan · '+groupedHistory.length+'</summary><div style="padding-top:6px">'+(historyHtml||'<p class="muted">Belum ada penutupan upah.</p>')+'</div></details></section><dialog id="barista-week-detail-dialog" style="padding:0;border:0;border-radius:16px;max-width:96vw;box-shadow:0 12px 50px #0004"></dialog>';
}

async function barista(){
 app.innerHTML='<div class="barista-page">'+
  '<div class="barista-intro"><div><span class="barista-eyebrow">PAOYIN · AREA PRODUKSI</span><h2>Antrean Barista</h2><p>Pesanan lunas dari website dan kasir terkumpul di sini.</p></div><button class="btn barista-refresh" type="button" onclick="barista()">↻ Muat ulang</button></div>'+
  '<div id="barista-queue"><div class="barista-loading">Memuat antrean…</div></div></div>';
 const target=$('#barista-queue');if(!target)return;
 const render=online=>{
  const ordersBefore=(db.orders||[]).length;
  (db.sales||[]).filter(s=>!s.onlineOrderId).forEach(s=>{if(!(db.orders||[]).some(o=>o.saleId===s.id)){db.orders=db.orders||[];db.orders.push({id:id(),saleId:s.id,date:s.date||today(),timestamp:s.timestamp||new Date().toISOString(),items:(s.items||[]).map(i=>({...i})),total:s.total,source:s.source||'Kasir',status:'Dibayar',paymentStatus:'Lunas',method:s.method,baristaStatus:'Menunggu dibuat',baristaCreatedAt:new Date().toISOString()});}});
  if((db.orders||[]).length>ordersBefore)save();
  const cashier=(db.sales||[]).filter(s=>!s.onlineOrderId).map(s=>{
   const linked=(db.orders||[]).find(o=>o.saleId===s.id);
   return {kind:'kasir',id:linked?.id||s.id,saleId:s.id,code:linked?.saleId||s.id,source:s.source||'Kasir',created:s.timestamp||s.date,customer:linked?.customerName||'Pesanan kasir',items:s.items||[],fulfillment:linked?.fulfillment||'pickup',note:linked?.customerNotes||linked?.customer_notes||linked?.note||linked?.notes||s.customerNotes||s.note||s.notes||'',status:linked?.baristaStatus||'Menunggu dibuat',total:s.total,method:s.method,linked};
  });
  const web=(online||[]).filter(o=>o.payment_status==='Lunas'&&o.status!=='Dibatalkan').map(o=>({kind:'online',id:o.id,code:o.order_code,source:'Online',created:o.created_at,customer:o.customer_name||'Paople',items:(o.items||[]).map(i=>({...i,qty:Number(i.quantity)||0,category:i.category||db.products.find(p=>p.id===(i.product_id||i.id))?.category||db.products.find(p=>p.id===(i.product_id||i.id))?.kategori||'Lainnya'})),fulfillment:o.fulfillment==='delivery'?'delivery':o.fulfillment==='dine_in'?'dine_in':'pickup',delivery_address:o.delivery_address||'',note:o.customer_notes||'',status:o.status||'Baru',total:o.total}));
  const pendingPayment=(online||[]).filter(o=>o.payment_status!=='Lunas'&&o.payment_status!=='Dikembalikan'&&o.status!=='Dibatalkan').map(o=>({kind:'online',id:o.id,code:o.order_code,source:'Online',created:o.created_at,customer:o.customer_name||'Paople',items:(o.items||[]).map(i=>({...i,qty:Number(i.quantity)||0,category:i.category||db.products.find(p=>p.id===(i.product_id||i.id))?.category||db.products.find(p=>p.id===(i.product_id||i.id))?.kategori||'Lainnya'})),fulfillment:o.fulfillment==='delivery'?'delivery':o.fulfillment==='dine_in'?'dine_in':'pickup',delivery_address:o.delivery_address||'',status:o.payment_status==='Menunggu verifikasi'?'Menunggu verifikasi QRIS':'Menunggu pembayaran',paymentStatus:o.payment_status||'Belum dibayar',pendingPayment:true,total:o.total}));
  const all=[...web,...cashier].sort((a,b)=>new Date(a.created||0)-new Date(b.created||0));
  window.__paoyinBaristaOrders={};all.forEach(o=>{window.__paoyinBaristaOrders[o.kind+':'+o.id]=o;});
  const active=all.filter(o=>o.kind==='online'?!['Selesai','Dibatalkan'].includes(o.status):o.status!=='Sudah diserahkan');
  const done=all.filter(o=>o.kind==='online'?o.status==='Selesai':o.status==='Sudah diserahkan');
  const payOrders=[
   ...done.filter(o=>o.kind==='kasir').map(o=>({key:'kasir:'+o.id,cups:baristaCupCount(o.items),completedAt:o.linked?.baristaUpdatedAt||o.created})),
   ...(window.__paoyinCompletedOnlineOrders||[]).map(o=>({key:'online:'+o.id,cups:baristaCupCount(o.items),completedAt:o.updated_at||o.created_at}))
  ];

  const card=o=>{
   const items=(o.items||[]).map(i=>'<div class="barista-item"><div class="barista-item-name">'+esc(i.name)+'</div><strong>× '+Number(i.qty??i.quantity??0)+'</strong>'+(i.category?'<small class="barista-item-category" style="display:block;font-weight:600;color:#6b6500">Kategori: '+esc(i.category)+'</small>':'')+(i.variantLabel||Object.keys(i.options||{}).length?'<small>'+esc(i.variantLabel||Object.entries(i.options||{}).map(([k,v])=>k+': '+v).join(', '))+'</small>':'')+'</div>').join('');
   const when=o.created?new Date(o.created).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}):'-';
   const status=o.status||'Menunggu dibuat';
   const statusClass=/Menunggu|Baru|Dikonfirmasi/.test(status)?'waiting':/Sedang dibuat|Disiapkan/.test(status)?'working':/Siap/.test(status)?'ready':'done';
   const fulfillment=o.fulfillment==='delivery'?'Pesan antar':o.fulfillment==='dine_in'?'Makan di tempat':'Ambil di kedai';
   const actions=o.pendingPayment?'<small class="muted">Belum masuk produksi. Periksa bukti QRIS di WhatsApp, lalu ubah pembayaran menjadi Lunas di Pesanan Online.</small>':o.kind==='online'
    ? (status==='Baru'||status==='Dikonfirmasi'?'<button class="btn barista-action-primary" type="button" onclick="updateOnlineOrderStatus(\''+o.id+'\',\'Disiapkan\')">Mulai dibuat</button>':'')+
      (status==='Disiapkan'?'<button class="btn dark barista-action-primary" type="button" onclick="updateOnlineOrderStatus(\''+o.id+'\',\''+(o.fulfillment==='delivery'?'Dalam perjalanan':'Siap diambil')+'\')">'+(o.fulfillment==='delivery'?'Siap diantar':'Siap diambil')+'</button>':(status==='Siap diambil'||status==='Dalam perjalanan'?'<button class="btn barista-action-primary" type="button" onclick="updateOnlineOrderStatus(\''+o.id+'\',\'Selesai\')">Tandai selesai</button>':'' ))
    : (status==='Menunggu dibuat'?'<button class="btn dark barista-action-primary" type="button" onclick="updateCashierBaristaStatus(\''+o.id+'\',\'Sedang dibuat\')">Mulai dibuat</button>':status==='Sedang dibuat'?'<button class="btn dark barista-action-primary" type="button" onclick="updateCashierBaristaStatus(\''+o.id+'\',\'Siap diserahkan\')">Selesai dibuat</button>':status==='Siap diserahkan'?'<button class="btn barista-action-primary" type="button" onclick="updateCashierBaristaStatus(\''+o.id+'\',\'Sudah diserahkan\')">Sudah diserahkan</button>':'');
   const waKey=o.kind+':'+o.id,waOpened=db.settings?.baristaWhatsappLog?.[waKey];
   const waButton=o.pendingPayment?'':'<button class="btn barista-action-primary" type="button" data-kind="'+o.kind+'" data-order-id="'+esc(o.id)+'" onclick="sendBaristaWhatsApp(this)">'+(waOpened?'Bagikan ulang ke WhatsApp':'Bagikan ke WhatsApp')+'</button>'+(waOpened?'<small class="muted">WA dibuka '+new Date(waOpened).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+'</small>':'');
   return '<article class="barista-order-card '+(statusClass==='done'?'is-done':'')+'"><div class="barista-order-top"><div class="barista-order-ident"><span class="barista-order-number">'+esc(o.code)+'</span><span class="barista-source '+(o.kind==='online'?'is-online':'is-cashier')+'">'+(o.kind==='online'?'ONLINE':'KASIR')+'</span></div><span class="barista-status is-'+statusClass+'">'+esc(status)+'</span></div><div class="barista-customer">'+esc(o.customer||'Pesanan kasir')+'</div><div class="barista-order-meta"><span>◷ '+esc(when)+' WIB</span><span>'+esc(fulfillment)+'</span></div>'+cashierVoucherLabel(o)+(o.fulfillment==='delivery'?'<div class="barista-delivery-address"><b>Alamat pengantaran:</b> '+esc(o.delivery_address||'Alamat belum tercatat')+'</div>':'')+'<div class="barista-items">'+(items||'<div class="barista-item">Rincian minuman tidak tersedia</div>')+'</div>'+(o.kind==='online'&&orderWasPlacedAfterHours(o.created)?'<div class="barista-after-hours">Antrean di luar jam operasional · mulai diproses pukul 09.00 WIB</div>':'')+'<div class="barista-order-actions">'+waButton+actions+'</div></article>';
  };
  target.innerHTML=(pendingPayment.length?'<section class="barista-section"><div class="barista-section-heading"><div><h3>Menunggu pembayaran</h3><p>Pesanan sudah tercatat. Periksa bukti QRIS sebelum diteruskan ke produksi.</p></div><span class="barista-count">'+pendingPayment.length+'</span></div>'+(pendingPayment.map(card).join('')||'<div class="barista-empty">Tidak ada pesanan menunggu pembayaran.</div>')+'</section>':'')+'<section class="barista-section"><div class="barista-section-heading"><div><h3>Perlu dikerjakan</h3><p>Pesanan lunas yang siap diproses</p></div><span class="barista-count">'+active.length+'</span></div>'+(active.map(card).join('')||'<div class="barista-empty">Tidak ada antrean aktif.</div>')+'</section>'+
   '<details class="barista-history"><summary><span>Riwayat pesanan selesai</span><span class="barista-count">'+done.length+'</span></summary><div class="barista-history-list">'+(done.slice().reverse().map(card).join('')||'<div class="barista-empty">Belum ada pesanan selesai.</div>')+'</div></details>';
 };
 if(!cloudReady||!cloud){render([]);target.insertAdjacentHTML('afterbegin',note('Koneksi online belum siap. Penjualan kasir tetap ditampilkan; muat ulang untuk mengambil pesanan website.'));return}
 const [{data,error},{data:completedOnline,error:completedError}]=await Promise.all([
  cloud.from('paoyin_online_orders').select('*').not('status','in','(Selesai,Dibatalkan)').order('created_at',{ascending:true}).limit(100),
  cloud.from('paoyin_online_orders').select('*').eq('status','Selesai').eq('payment_status','Lunas').order('updated_at',{ascending:true}).limit(1000)
 ]);
 if(error){render([]);target.insertAdjacentHTML('afterbegin',note('Pesanan kasir ditampilkan. Gagal memuat antrean website: '+esc(error.message)));return}
 if(completedError)console.warn('Rekap cup pesanan online selesai belum lengkap:',completedError);
 window.__paoyinCompletedOnlineOrders=completedOnline||[];
 await markPaoyinOrdersRead((data||[]).map(o=>o.id));
 render([...(data||[]),...(completedOnline||[])]);
}
Object.assign(window,{barista,updateCashierBaristaStatus,sendBaristaWhatsApp,checkout,confirmPosOrderPayment,printOnlinePaidOrderReceipt,closeBaristaPeriod,setBaristaClosureAmount,markBaristaClosurePaid,upahbarista,addBaristaManualEntry,editBaristaManualEntry,deleteBaristaManualEntry,editBaristaPendingOrder,setBaristaPendingOrderExcluded});

// Segarkan antrean otomatis agar perubahan dari perangkat lain terlihat.
if(!window.__paoyinBaristaAutoRefresh){
 window.__paoyinBaristaAutoRefresh=setInterval(()=>{
  if(current==='barista'&&!document.hidden&&cloudReady&&!cloudBusy)barista();
 },15000);
}


// Liquid Magnetic untuk kartu beranda: deformasi sudut elastis + pantulan cahaya yang mengikuti sentuhan.
(()=>{
 if(window.__paoyinLiquidTilesReady)return;
 window.__paoyinLiquidTilesReady=true;
 let activeTile=null,pointerId=null;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const reset=()=>{
  if(!activeTile)return;
  activeTile.classList.remove('is-liquid-active');
  ['--liquid-radius','--liquid-xp','--liquid-yp'].forEach(v=>activeTile.style.removeProperty(v));
  activeTile=null;pointerId=null;
 };
 const update=(tile,x,y)=>{
  const r=tile.getBoundingClientRect();
  const px=clamp((x-r.left)/r.width,0,1),py=clamp((y-r.top)/r.height,0,1);
  const corners=[[0,0],[1,0],[1,1],[0,1]];
  const radii=corners.map(([cx,cy])=>{
   const d=Math.hypot((px-cx)*.85,(py-cy)*.85);
   const influence=Math.exp(-d*3.2);
   return Math.round(clamp(21-12*influence+5*(1-influence),9,27));
  });
  tile.style.setProperty('--liquid-radius',radii.map(v=>v+'px').join(' '));
  tile.style.setProperty('--liquid-xp',(px*100)+'%');
  tile.style.setProperty('--liquid-yp',(py*100)+'%');
 };
 document.addEventListener('pointerdown',e=>{
  const tile=e.target.closest('.home-feature-tile');
  if(!tile||!document.querySelector('#app')?.contains(tile)||e.button>0)return;
  reset();activeTile=tile;pointerId=e.pointerId;
  tile.classList.add('is-liquid-active');
  update(tile,e.clientX,e.clientY);
 });
 document.addEventListener('pointermove',e=>{
  if(!activeTile||e.pointerId!==pointerId)return;
  update(activeTile,e.clientX,e.clientY);
 });
 document.addEventListener('pointerup',e=>{if(e.pointerId===pointerId)reset()});
 document.addEventListener('pointercancel',e=>{if(e.pointerId===pointerId)reset()});
 window.addEventListener('blur',reset);
})();;
