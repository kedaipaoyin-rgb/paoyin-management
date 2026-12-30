const SUPABASE_URL="https://kamosaplgisyujtjqmgy.supabase.co";
const SUPABASE_KEY="sb_publishable_F-mXIQ8emuKBL_-1zl7QtA__l7kh5yv";
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{storageKey:'paoyin-customer-auth-v1'}});
const $=s=>document.querySelector(s);
let customerOrderCache=new Map();
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
const operatingTimeFormatter=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Jakarta",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
let paoyinOperationalSettings={mode:"auto",status:"closed",reason:"",nextOpen:"",closureStart:"",closureEnd:"",closureReason:"",sundayClosed:true};
function getNextPaoyinOpening(date,minutes){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date),v=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const [year,month,day]=[Number(v.year),Number(v.month),Number(v.day)];
 for(let offset=0;offset<=370;offset++){
  const candidate=new Date(Date.UTC(year,month-1,day+offset,12));
  const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(candidate),d=Object.fromEntries(p.map(x=>[x.type,x.value])),key=d.year+"-"+d.month+"-"+d.day;
  const weekday=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Jakarta",weekday:"short"}).format(candidate);
  const closedByDate=!!(paoyinOperationalSettings.closureStart&&paoyinOperationalSettings.closureEnd&&key>=paoyinOperationalSettings.closureStart&&key<=paoyinOperationalSettings.closureEnd);
  if(paoyinOperationalSettings.sundayClosed&&weekday==="Sun"||closedByDate)continue;
  const closeTime=weekday==="Sat"?"13:00":(paoyinOperationalSettings.closeTime||"16:00"),closeMinutes=Number(closeTime.slice(0,2))*60+Number(closeTime.slice(3,5));
  if(offset===0&&minutes>=closeMinutes)continue;
  const dayLabel=new Intl.DateTimeFormat("id-ID",{timeZone:"Asia/Jakarta",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(candidate);
  return dayLabel+" pukul "+(paoyinOperationalSettings.openTime||"09:00")+" WIB";
 }
 return "setelah jadwal libur selesai";
}
function getPaoyinOperatingStatus(date=new Date()){
 const parts=operatingTimeFormatter.formatToParts(date),values=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const minutes=Number(values.hour)*60+Number(values.minute),dateParts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date),dateValues=Object.fromEntries(dateParts.map(x=>[x.type,x.value])),localDate=dateValues.year+"-"+dateValues.month+"-"+dateValues.day,weekday=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Jakarta",weekday:"short"}).format(date),inDateClosure=!!(paoyinOperationalSettings.closureStart&&paoyinOperationalSettings.closureEnd&&localDate>=paoyinOperationalSettings.closureStart&&localDate<=paoyinOperationalSettings.closureEnd),isSundayClosed=paoyinOperationalSettings.sundayClosed&&weekday==="Sun";
 if(paoyinOperationalSettings.mode==="manual"){
  const isOpen=paoyinOperationalSettings.status==="open";
  const reason=paoyinOperationalSettings.reason?paoyinOperationalSettings.reason+". ":"";
  return {isOpen,nextLabel:paoyinOperationalSettings.nextOpen||"saat kedai buka kembali",message:isOpen?"Kedai sedang buka. Kami siap melayani pesananmu!":"Kedai sedang tutup. "+reason+"Pesanan tetap diterima dan akan diproses setelah kedai buka kembali"+(paoyinOperationalSettings.nextOpen?" ("+paoyinOperationalSettings.nextOpen+")":"")+"."};
 }
 const openTime=paoyinOperationalSettings.openTime||"09:00",closeTime=weekday==="Sat"?"13:00":(paoyinOperationalSettings.closeTime||"16:00"),openMinutes=Number(openTime.slice(0,2))*60+Number(openTime.slice(3,5)),closeMinutes=Number(closeTime.slice(0,2))*60+Number(closeTime.slice(3,5)),scheduledClosed=isSundayClosed||inDateClosure,scheduledOpen=!scheduledClosed&&minutes>=openMinutes&&minutes<closeMinutes;
 const nextLabel=getNextPaoyinOpening(date,minutes);
 const reason=inDateClosure?(paoyinOperationalSettings.closureReason||"Kedai sedang libur khusus"):isSundayClosed?"Kedai tutup rutin setiap hari Minggu":!scheduledOpen?"Di luar jam operasional ("+openTime+"–"+closeTime+" WIB)":"";
 return {isOpen:scheduledOpen,nextLabel,message:scheduledOpen?"Kami siap melayani! Silakan pilih menu favoritmu dan pesan sekarang.":"Kedai sedang tutup. "+(reason?reason+". ":"")+"Pesanan tetap bisa dilakukan dan akan diproses "+nextLabel+"."};
}
function renderOperatingStatus(){
 const status=getPaoyinOperatingStatus();
 const headerStatus=$("#header-store-status");
 if(headerStatus){headerStatus.classList.toggle("is-open",status.isOpen);headerStatus.classList.toggle("is-closed",!status.isOpen);const label=status.isOpen?"Kedai Buka":"Kedai Tutup";headerStatus.setAttribute("aria-label","Lihat status: "+label);headerStatus.title=label;const popTitle=$("#header-store-popover-title"),popMessage=$("#header-store-popover-message"),popDot=$("#header-store-popover .header-store-popover-dot");if(popTitle)popTitle.textContent=label;if(popMessage)popMessage.textContent=status.message;if(popDot){popDot.classList.toggle("is-open",status.isOpen);popDot.classList.toggle("is-closed",!status.isOpen)}}
 const box=$("#operating-status");if(!box)return;
 box.classList.toggle("is-open",status.isOpen);box.classList.toggle("is-closed",!status.isOpen);
 $("#operating-status-title").textContent=status.isOpen?"Kedai BUKA":"Kedai TUTUP";
 $("#operating-status-message").textContent=status.message;
}
renderOperatingStatus();setInterval(renderOperatingStatus,30000);

const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function getOrderItemCategory(item){const id=String(item?.product_id??item?.id??"");const product=products.find(p=>String(p.id)===id);return String(item?.category??item?.category_name??product?.category??"Lainnya").trim()||"Lainnya";}
let products=[],cart=[],category="Semua",preferredFulfillment="pickup",voucherState=null,buy2PromoState=null,selectedVoucherKey=null,pointVoucherList=[],selectedPointVoucherCode="",memberVoucherList=[],selectedMemberVoucherCode="",selectedBirthdayVoucherCode="",birthdayClaim=null,promoPopupDismissed=false;

let paoyinPublicAnnouncements=[];
function announcementAudienceMatches(a){return a.audience==='all'||(a.audience==='member'&&!!currentUser)||(a.audience==='guest'&&!currentUser)}
function ensureAnnouncementHosts(){
 let banner=document.querySelector('#paoyin-announcement-banner');if(!banner){banner=document.createElement('div');banner.id='paoyin-announcement-banner';const header=document.querySelector('.site-header');if(header)header.after(banner);else document.body.prepend(banner)}
 let dialog=document.querySelector('#paoyin-announcement-dialog');if(!dialog){dialog=document.createElement('dialog');dialog.id='paoyin-announcement-dialog';dialog.className='paoyin-announcement-dialog';document.body.append(dialog)}
 return {banner,dialog};
}
function renderPaoyinAnnouncements(){
 const {banner,dialog}=ensureAnnouncementHosts();
 const visible=paoyinPublicAnnouncements.filter(announcementAudienceMatches);
 const bannerItem=visible.find(a=>a.display_type==='banner');
 banner.innerHTML=bannerItem?'<div class="paoyin-announcement-banner-inner"><div><strong>'+escapeHtml(bannerItem.title)+'</strong><p>'+escapeHtml(bannerItem.body)+'</p></div>'+(bannerItem.button_action!=='none'?'<button type="button" data-paoyin-announcement-action="'+escapeHtml(bannerItem.button_action)+'" data-paoyin-announcement-id="'+bannerItem.id+'">'+escapeHtml(bannerItem.button_label)+'</button>':'')+'</div>':'';
 const popup=visible.find(a=>a.display_type==='popup'&&!localStorage.getItem('paoyin_announcement_dismissed_'+a.id));
 if(!popup){if(dialog.open)dialog.close();dialog.innerHTML='';return}
 dialog.innerHTML='<div class="paoyin-announcement-popup"><button type="button" class="paoyin-announcement-close" aria-label="Tutup pengumuman" data-paoyin-announcement-close>×</button><span class="paoyin-announcement-kicker">KABAR DARI PAOYIN</span><h2>'+escapeHtml(popup.title)+'</h2><p>'+escapeHtml(popup.body)+'</p>'+(popup.button_action!=='none'?'<button type="button" class="paoyin-announcement-cta" data-paoyin-announcement-action="'+escapeHtml(popup.button_action)+'" data-paoyin-announcement-id="'+popup.id+'">'+escapeHtml(popup.button_label)+'</button>':'')+'</div>';
 dialog.dataset.announcementId=popup.id;if(!dialog.open)dialog.showModal();
}
async function loadPublicAnnouncements(){
 try{const {data,error}=await client.from('paoyin_announcements').select('id,title,body,button_label,button_action,display_type,audience,starts_at,ends_at,active').eq('active',true).order('created_at',{ascending:false});
  if(error)throw error;const now=Date.now();
  paoyinPublicAnnouncements=(data||[]).filter(a=>(!a.starts_at||new Date(a.starts_at).getTime()<=now)&&(!a.ends_at||new Date(a.ends_at).getTime()>now));
  renderPaoyinAnnouncements();
 }catch(error){console.warn('Pengumuman PAOYIN belum dapat dimuat',error)}
}
document.addEventListener('click',event=>{
 const close=event.target.closest('[data-paoyin-announcement-close]');if(close){const dialog=document.querySelector('#paoyin-announcement-dialog'),id=dialog?.dataset.announcementId;if(id)localStorage.setItem('paoyin_announcement_dismissed_'+id,'1');dialog?.close();return}
 const action=event.target.closest('[data-paoyin-announcement-action]');if(!action)return;
 const announcement=paoyinPublicAnnouncements.find(a=>a.id===action.dataset.paoyinAnnouncementId);
 if(announcement?.display_type==='popup'){localStorage.setItem('paoyin_announcement_dismissed_'+announcement.id,'1');document.querySelector('#paoyin-announcement-dialog')?.close()}
 if(action.dataset.paoyinAnnouncementAction==='menu'){document.querySelector('#menu')?.scrollIntoView({behavior:'smooth'});return}
 if(action.dataset.paoyinAnnouncementAction==='referral'){
  const account=document.querySelector('#account-dialog');if(account&&!account.open)account.showModal();
  if(currentUser)setTimeout(()=>document.querySelector('#customer-own-referral-code')?.scrollIntoView({behavior:'smooth',block:'center'}),180);
 }
});

const CART_STORAGE_KEY="paoyin_order_cart_v1";
function selectedUnitPrice(product,selected){
 let price=Number(product.price)||0;
 (product.variations||[]).forEach(group=>{const choice=(group.options||[]).find(o=>o.name===selected?.[group.name]);if(choice)price+=Number(choice.price)||0});
 return price;
}
function saveCart(){try{localStorage.setItem(CART_STORAGE_KEY,JSON.stringify(cart.filter(x=>!x.isVoucherReward).map(x=>({id:x.id,quantity:x.quantity,options:x.options||{}}))))}catch(e){console.warn("Keranjang belum dapat disimpan",e)}}
function restoreCart(){
 try{const saved=JSON.parse(localStorage.getItem(CART_STORAGE_KEY)||"[]");if(!Array.isArray(saved))return;
 cart=saved.map(item=>{const p=products.find(x=>x.id===item.id);if(!p)return null;const options=item.options||{};return {...p,options,unitPrice:selectedUnitPrice(p,options),lineKey:p.id+JSON.stringify(options),quantity:Math.max(1,Math.min(20,Number(item.quantity)||1))}}).filter(Boolean);renderCart();
 }catch(e){cart=[];console.warn("Keranjang tersimpan tidak dapat dibaca",e)}
}
function renderCategories(){
 const cats=["Semua",...new Set(products.map(p=>p.category||"Lainnya"))];
 $("#categories").innerHTML=cats.map(c=>'<button class="category '+(c===category?"active":"")+'" data-category="'+escapeHtml(c)+'">'+(c==="Semua"?"Semua menu":escapeHtml(c))+"</button>").join("");
}
function productCard(p,i,badgeText=""){return '<article class="menu-card"><div class="menu-art" style="background:'+(i%3===0?"#e9e5d9":i%3===1?"#e8e1d2":"#e5e8df")+(p.image_url?';background-image:url('+escapeHtml(p.image_url)+');background-size:cover;background-position:center':'')+'"><div class="mini-cup" '+(p.image_url?'hidden':'')+'>P.</div></div>'+(badgeText?'<span class="favorite-menu-badge">'+escapeHtml(badgeText)+'</span>':'')+'<div class="menu-info"><small>'+escapeHtml(p.category||"MENU PAOYIN").toUpperCase()+'</small><h3>'+escapeHtml(p.name)+'</h3>'+(p.description?'<p class="menu-description">'+escapeHtml(p.description)+'</p>':'')+'<div class="menu-buy"><b>'+money(p.price)+'</b><button class="add-button" data-add="'+escapeHtml(p.id)+'" aria-label="Tambah '+escapeHtml(p.name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div></article>'}
async function renderFeatured(){const host=$("#featured-grid");if(!host)return;host.innerHTML='<div class="loading">Memilih menu favorit Paople…</div>';try{const {data,error}=await client.rpc("paoyin_public_favorite_menu");if(error)throw error;const rank=new Map((Array.isArray(data)?data:[]).map(row=>[String(row.product_id),Number(row.sold_count)||0]));const featured=products.filter(p=>rank.has(String(p.id))&&rank.get(String(p.id))>0).sort((a,b)=>(rank.get(String(b.id))||0)-(rank.get(String(a.id))||0)).slice(0,4);host.innerHTML=featured.length?featured.map((p,i)=>productCard(p,i,"Favorit Paople")).join(""):'<div class="empty-menu">Menu favorit Paople akan tampil di sini setelah ada transaksi yang tercatat.</div>'}catch(err){host.innerHTML='<div class="empty-menu">Menu favorit belum dapat dimuat saat ini.</div>';console.warn("Menu favorit gagal dimuat",err)}}
function renderProducts(){
 const visible=category==="Semua"?products:products.filter(p=>(p.category||"Lainnya")===category);
  $("#menu-grid").innerHTML=visible.length?visible.map((p,i)=>productCard(p,i)).join(""):'<div class="empty-menu">Belum ada menu pada kategori ini.</div>';
}
function buy2PromoActive(){
 if(!buy2PromoState?.launched_at||buy2PromoState?.stopped_at)return false;
 const today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"});
 return !!buy2PromoState.start_date&&!!buy2PromoState.end_date&&today>=buy2PromoState.start_date&&today<=buy2PromoState.end_date;
}
function getBuy2Deal(){
 const ids=buy2PromoState?.eligible_product_ids||[],eligible=cart.filter(x=>ids.includes(String(x.id)));
 const count=eligible.reduce((n,x)=>n+x.quantity,0),total=eligible.reduce((n,x)=>n+(x.unitPrice??x.price)*x.quantity,0);
 const minUnit=eligible.length?Math.min(...eligible.map(x=>Number(x.unitPrice??x.price)||0)):0;
 const bundle=Number(buy2PromoState?.bundle_price)||19000;
 const target=Math.min(total,Math.floor(count/2)*bundle+(count%2?minUnit:0));
 return {count,total,discount:Math.max(0,total-target),eligible};
}
function pointRewardConditionStatus(reward){
 const condition=reward?.purchase_conditions||{type:"none"};
 const paidCart=cart.filter(item=>!item.isVoucherReward);
 if(condition.type==="minimum_items"){
  const required=Math.max(1,Number(condition.min_items)||1),count=paidCart.reduce((sum,item)=>sum+Number(item.quantity||0),0);
  return {ready:count>=required,message:count>=required?"Syarat jumlah item terpenuhi.":"Butuh minimal "+required+" item (saat ini "+count+")."};
 }
 if(condition.type==="minimum_spend"){
  const required=Math.max(1,Number(condition.min_spend)||1),total=paidCart.reduce((sum,item)=>sum+(Number(item.unitPrice??item.price)||0)*Number(item.quantity||0),0);
  return {ready:total>=required,message:total>=required?"Syarat minimal belanja terpenuhi.":"Butuh belanja minimal "+money(required)+" (saat ini "+money(total)+")."};
 }
 if(condition.type==="specific_menu"){
  const missing=(condition.menu_items||[]).filter(required=>{
   const count=paidCart.filter(item=>(item.id||item.product_id)===required.id).reduce((sum,item)=>sum+Number(item.quantity||0),0);
   return count<Math.max(1,Number(required.quantity)||1);
  });
  return {ready:missing.length===0,message:missing.length===0?"Syarat menu terpenuhi.":"Wajib membeli "+missing.map(item=>item.name+" ×"+Number(item.quantity||1)).join(", ")+"."};
 }
 return {ready:true,message:"Tidak ada syarat pembelian khusus."};
}
function pointRewardConditionSummary(reward){
 const c=reward?.purchase_conditions||{type:"none"};
 if(c.type==="minimum_items")return "Syarat: minimal "+Number(c.min_items||1)+" item.";
 if(c.type==="minimum_spend")return "Syarat: minimal belanja "+money(c.min_spend)+".";
 if(c.type==="specific_menu")return "Syarat: beli "+(c.menu_items||[]).map(x=>x.name+" ×"+Number(x.quantity||1)).join(" + ")+".";
 return "Tanpa syarat pembelian khusus.";
}
function pointRewardSummary(reward){
 const type=reward?.reward_type||"bundle",items=reward?.menu_items||[];
 const benefit=type==="fixed_discount"?"Potongan langsung "+money(Number(reward.discount_amount)||0)+" dari total pesanan.":type==="percent_discount"?"Potongan "+Number(reward.discount_percent||0)+"% dari total menu.":type==="free_menu"?"Gratis 1 menu: "+(items.map(x=>x.name).join(", ")||"menu pilihan")+". Menu otomatis ditambahkan.":"Gratis bundling: "+(items.map(x=>x.name+" ×"+Number(x.quantity||1)).join(" + ")||"menu pilihan")+". Menu otomatis ditambahkan.";
 return pointRewardConditionSummary(reward)+" "+benefit;
}
function openVoucherPicker(){
 const host=$("#voucher-picker-options");if(!host)return;
 const count=cart.reduce((n,x)=>n+x.quantity,0),minimum=Math.max(1,Number(voucherState?.min_items)||3),buy2=getBuy2Deal();
 const choices=[];
 memberVoucherList.filter(v=>v.status==="available"&&new Date(v.expires_at).getTime()>=Date.now()).forEach(v=>choices.push('<button type="button" class="checkout-button member-voucher-choice" data-choose-member-voucher="'+escapeHtml(v.voucher_code)+'"><b>🏅 Voucher Member '+escapeHtml(v.tier_name)+'</b><small>Potongan langsung '+money(v.discount_amount)+'. Berlaku sampai '+new Date(v.expires_at).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})+'. Kode: '+escapeHtml(v.voucher_code)+'</small></button>'));
 pointVoucherList.filter(v=>v.status==="available"&&new Date(v.expires_at).getTime()>=Date.now()).forEach(v=>{const status=pointRewardConditionStatus(v.reward_snapshot);choices.push('<button type="button" class="checkout-button" data-choose-point-voucher="'+escapeHtml(v.voucher_code)+'" '+(status.ready?'':'disabled')+'><b>🎁 '+escapeHtml(v.reward_snapshot?.name||"Hadiah PAOYIN Poin")+'</b><small>'+escapeHtml(pointRewardSummary(v.reward_snapshot))+' '+(status.ready?'Syarat terpenuhi.':status.message)+' Kode: '+escapeHtml(v.voucher_code)+'</small></button>')});
 if(voucherState?.status==="available"&&voucherState?.promo_name?.trim()){
  const ready=count>=minimum;
  choices.push('<button type="button" class="checkout-button" data-choose-voucher="buy3" '+(ready?'':'disabled')+'><b>🎁 '+escapeHtml(voucherState.promo_name)+'</b><small>'+(ready?('Menu '+escapeHtml(voucherState.reward_product_name||'pilihan')+' gratis akan otomatis masuk keranjang.'):'Tambah '+(minimum-count)+' item berbayar lagi.')+'</small></button>');
 }
 if(buy2PromoActive()&&buy2PromoState?.promo_name?.trim()){
  const ready=buy2.count>=2&&buy2.discount>0;
  choices.push('<button type="button" class="checkout-button" data-choose-voucher="buy2_fixed" '+(ready?'':'disabled')+'><b>🎟️ '+escapeHtml(buy2PromoState.promo_name)+'</b><small>'+(ready?'Diskon '+money(buy2.discount)+' untuk menu pilihan promo.':'Tambahkan minimal 2 item dari menu promo.')+'</small></button>');
 }
 choices.push('<button type="button" class="account-signout" data-choose-voucher="none">Tidak memakai voucher</button>');
 host.innerHTML=choices.length?choices.join(""):'<p class="account-muted">Belum ada voucher yang tersedia saat ini.</p>';
 const dialog=$("#voucher-picker-dialog");if(dialog&&!dialog.open)dialog.showModal();
}
let renderedCartTotal=0;
function renderCart(){
 const paidCart=cart.filter(x=>!x.isVoucherReward),itemCount=paidCart.reduce((n,x)=>n+x.quantity,0),normalTotal=paidCart.reduce((n,x)=>n+(x.unitPrice??x.price)*x.quantity,0);
 if(selectedVoucherKey!=="buy3"&&!selectedPointVoucherCode&&cart.some(x=>x.isVoucherReward))cart=cart.filter(x=>!x.isVoucherReward);
 const buy2=getBuy2Deal(),buy3Ready=voucherState?.status==="available"&&itemCount>=Math.max(1,Number(voucherState?.min_items)||3);
 if(selectedVoucherKey==="buy3"&&!buy3Ready)selectedVoucherKey=null;
 if(selectedVoucherKey==="buy2_fixed"&&(!buy2PromoActive()||buy2.count<2||buy2.discount<=0))selectedVoucherKey=null;
 if(selectedVoucherKey!=="buy3"&&!selectedPointVoucherCode&&cart.some(x=>x.isVoucherReward))cart=cart.filter(x=>!x.isVoucherReward);
 const activePointVoucher=pointVoucherList.find(v=>v.voucher_code===selectedPointVoucherCode),pointReward=activePointVoucher?.reward_snapshot||null,pointCondition=selectedPointVoucherCode?pointRewardConditionStatus(pointReward):{ready:true,message:""},pointDiscount=pointCondition.ready?(pointReward?.reward_type==="fixed_discount"?Math.min(normalTotal,Math.max(0,Number(pointReward.discount_amount)||0)):pointReward?.reward_type==="percent_discount"?Math.min(normalTotal,normalTotal*Math.min(100,Math.max(0,Number(pointReward.discount_percent)||0))/100):0):0;const activeMemberVoucher=memberVoucherList.find(v=>v.voucher_code===selectedMemberVoucherCode),memberDiscount=activeMemberVoucher?Math.min(normalTotal,Math.max(0,Number(activeMemberVoucher.discount_amount)||0)):0;const discount=selectedMemberVoucherCode?memberDiscount:selectedVoucherKey==="buy2_fixed"?buy2.discount:pointDiscount,total=Math.max(0,normalTotal-discount);
 renderedCartTotal=total;
 const dock=$("#cart-dock");if(dock){dock.hidden=itemCount===0&&!selectedBirthdayVoucherCode;$("#cart-dock-count").textContent=(itemCount+(selectedBirthdayVoucherCode?1:0))+" item"+(itemCount+(selectedBirthdayVoucherCode?1:0)===1?"":"");$("#cart-dock-total").textContent=money(total);}
 const menuCartCount=$("#menu-cart-count");if(menuCartCount)menuCartCount.textContent=String(itemCount);
 $("#cart-total").textContent=money(total);$("#checkout-total").textContent=money(total);$("#checkout-open").disabled=(!cart.length&&!selectedBirthdayVoucherCode)||(!!selectedPointVoucherCode&&!pointCondition.ready);
 const voucherLabel=selectedMemberVoucherCode?"Voucher Member "+(activeMemberVoucher?.tier_name||"PAOYIN")+" dipakai — hemat "+money(discount):selectedVoucherKey==="buy3"?(voucherState?.promo_name||"Voucher dipakai")+" dipakai":selectedVoucherKey==="buy2_fixed"?(buy2PromoState?.promo_name||"Voucher dipakai")+" dipakai — hemat "+money(discount):"";
 const promoNote=selectedBirthdayVoucherCode?'<div class="cart-promo-note"><b>✓ Hadiah ulang tahun Haujek dipilih</b><span>1 menu pilihanmu gratis · tanpa batas harga</span><small>'+escapeHtml(selectedBirthdayVoucherCode)+'</small><button type="button" class="account-signout" id="clear-birthday-voucher">Batalkan hadiah</button></div>':selectedMemberVoucherCode?'<div class="cart-promo-note"><b>✓ Voucher Member diterapkan</b><span>'+escapeHtml(activeMemberVoucher?.tier_name||"Member PAOYIN")+' · Potongan '+money(memberDiscount)+'</span><small>'+escapeHtml(selectedMemberVoucherCode)+'</small><button type="button" class="account-signout" id="clear-member-voucher">Hapus voucher</button></div>':selectedPointVoucherCode?'<div class="cart-promo-note"><b>'+(pointCondition.ready?'✓ Voucher PAOYIN Poin diterapkan':'⚠ Syarat voucher belum terpenuhi')+'</b><span>'+escapeHtml(activePointVoucher?pointRewardSummary(activePointVoucher.reward_snapshot):selectedPointVoucherCode)+'</span>'+(pointDiscount?'<small>Potongan otomatis: '+money(pointDiscount)+'</small>':'')+(!pointCondition.ready?'<small>'+escapeHtml(pointCondition.message)+'</small>':'')+'<small>'+escapeHtml(selectedPointVoucherCode)+'</small><button type="button" class="account-signout" id="clear-point-voucher">Hapus voucher</button></div>':selectedVoucherKey?'<div class="cart-promo-note"><b>✓ '+escapeHtml(voucherLabel)+'</b><span>Hanya satu voucher dapat dipakai dalam satu pesanan.</span><button type="button" class="account-signout" id="clear-cart-voucher">Hapus voucher</button></div>':'';
 const voucherButton=cart.length&&!selectedBirthdayVoucherCode?'<button type="button" class="checkout-button" id="open-cart-vouchers">🎟️ '+(selectedVoucherKey||selectedPointVoucherCode||selectedMemberVoucherCode?'Ganti Voucher':'Pakai Voucher')+'</button>':'';
 $("#cart-items").innerHTML=((cart.length||selectedBirthdayVoucherCode)?cart.map(x=>x.isVoucherReward?'<div class="cart-row cart-voucher-reward"><div><b>'+escapeHtml(x.name)+' <small>🎁 GRATIS</small></b><small>Hadiah dari voucher PAOYIN</small></div><strong>Rp0</strong></div>':'<div class="cart-row"><div><b>'+escapeHtml(x.name)+'</b><small>'+money(x.unitPrice??x.price)+' / item'+(Object.keys(x.options||{}).length?' · '+escapeHtml(Object.entries(x.options).map(([k,v])=>k+': '+v).join(', ')):'')+'</small></div><div class="quantity"><button data-minus="'+escapeHtml(x.lineKey||x.id)+'" aria-label="Kurangi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><span>'+x.quantity+'</span><button data-plus="'+escapeHtml(x.lineKey||x.id)+'" aria-label="Tambah"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div>').join("")+(selectedBirthdayVoucherCode&&birthdayClaim?'<div class="cart-row cart-voucher-reward"><div><b>'+escapeHtml(birthdayClaim.product_name)+' <small>🎂 HADIAH ULANG TAHUN HAUJEK</small></b><small>Menu pilihanmu gratis tanpa batas harga</small></div><strong>Rp0</strong></div>':""):'<p class="empty-cart">Keranjangmu masih kosong.</p>')+voucherButton+promoNote;
 if(products.length)saveCart();
}
function addConfiguredProduct(product,options={}){
 const unitPrice=selectedUnitPrice(product,options),lineKey=product.id+JSON.stringify(options),existing=cart.find(x=>(x.lineKey||x.id)===lineKey);
 if(existing)existing.quantity=Math.min(20,existing.quantity+1);else cart.push({...product,options,unitPrice,lineKey,quantity:1});
 renderCart();
}
function openProductOptions(product){
 const groups=product.variations||[];if(!groups.length){addConfiguredProduct(product,{});return}
 $("#product-options-title").textContent=product.name;$("#product-options-base").textContent="Harga dasar "+money(product.price);
 $("#product-options-fields").innerHTML=groups.map((g,i)=>'<label class="variation-field">'+escapeHtml(g.name)+'<select name="variation_'+i+'" required>'+(g.options||[]).map((o,j)=>'<option value="'+escapeHtml(o.name)+'" '+(j===0?'selected':'')+'>'+escapeHtml(o.name)+(Number(o.price)>0?' (+'+money(o.price)+')':'')+'</option>').join("")+'</select></label>').join("");
 const dialog=$("#product-options-dialog"),form=$("#product-options-form");form.dataset.productId=product.id;
 const update=()=>{const values=new FormData(form),selected={};groups.forEach((g,i)=>selected[g.name]=values.get("variation_"+i));$("#product-options-total").textContent=money(selectedUnitPrice(product,selected))};
 form.onchange=update;update();dialog.showModal();
}
function openCart(){const entryDialog=$("#online-entry-dialog");if(entryDialog?.open)entryDialog.close();const panel=$("#cart-panel");if(!panel.open)panel.showModal();requestAnimationFrame(()=>panel.classList.add("open"));}
function closeCart(){const panel=$("#cart-panel");panel.classList.remove("open");if(panel.open)panel.close();$("#scrim").classList.remove("open");}
async function loadMenu(){
 try{
  const {data,error}=await client.rpc("paoyin_public_menu");
  if(error)throw error;
  products=Array.isArray(data)?data:[];
  restoreCart();
  if(!products.length){$("#menu-grid").innerHTML='<div class="empty-menu">Menu PAOYIN belum tersedia. Silakan kembali lagi nanti.</div>';renderFeatured();return}
  renderCategories();renderProducts();renderFeatured();
 }catch(e){$("#menu-grid").innerHTML='<div class="empty-menu">Menu belum dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.</div>';console.error(e)}
}
document.addEventListener("click",async e=>{
 const birthdayClaimButton=e.target.closest("#birthday-claim-reward");
 if(birthdayClaimButton){
  const productId=$("#birthday-reward-product")?.value,error=$("#birthday-reward-error");
  if(!productId){if(error)error.textContent="Pilih menu terlebih dahulu.";return}
  birthdayClaimButton.disabled=true;birthdayClaimButton.textContent="Menyimpan pilihan…";
  try{const {data,error:claimError}=await client.rpc("paoyin_claim_haujek_birthday_menu",{p_product_id:productId});if(claimError)throw claimError;await loadBirthdayReward();if(error)error.textContent="";alert("Menu hadiah berhasil dipilih. Kamu bisa menggunakannya saat checkout bulan ulang tahunmu.")}
  catch(err){if(error)error.textContent=err.message||"Hadiah belum dapat diklaim.";birthdayClaimButton.disabled=false;birthdayClaimButton.textContent="Pilih menu hadiah"}
  return;
 }
 const birthdayUse=e.target.closest("#birthday-use-reward");
 if(birthdayUse){selectedBirthdayVoucherCode=birthdayClaim?.voucher_code||"";if(!selectedBirthdayVoucherCode)return;selectedMemberVoucherCode="";selectedPointVoucherCode="";selectedVoucherKey=null;cart=cart.filter(x=>!x.isVoucherReward);$("#account-dialog")?.close();renderCart();return;}

 const voucherOpen=e.target.closest("#open-cart-vouchers");if(voucherOpen){openVoucherPicker();return}
 const birthdayClear=e.target.closest("#clear-birthday-voucher");if(birthdayClear){selectedBirthdayVoucherCode="";renderCart();return}
 const memberClear=e.target.closest("#clear-member-voucher");if(memberClear){selectedMemberVoucherCode="";renderCart();return}
 const memberChoice=e.target.closest("[data-choose-member-voucher]");if(memberChoice){selectedMemberVoucherCode=memberChoice.dataset.chooseMemberVoucher;selectedPointVoucherCode="";selectedVoucherKey=null;cart=cart.filter(x=>!x.isVoucherReward);const f=document.getElementById("checkout-form").elements.namedItem("point_voucher_code");if(f)f.value="";$("#voucher-picker-dialog")?.close();renderCart();return}
 const pointClear=e.target.closest("#clear-point-voucher");if(pointClear){selectedPointVoucherCode="";cart=cart.filter(x=>!x.isVoucherReward);const f=$('#checkout-form [name="point_voucher_code"]');if(f)f.value="";renderCart();return}
 const voucherClear=e.target.closest("#clear-cart-voucher");if(voucherClear){selectedVoucherKey=null;renderCart();return}
 const pointChoice=e.target.closest("[data-choose-point-voucher]");if(pointChoice){selectedPointVoucherCode=pointChoice.dataset.choosePointVoucher;selectedMemberVoucherCode="";selectedVoucherKey=null;cart=cart.filter(x=>!x.isVoucherReward);const selected=pointVoucherList.find(v=>v.voucher_code===selectedPointVoucherCode);const reward=selected?.reward_snapshot||{};if(["free_menu","bundle"].includes(reward.reward_type)){(reward.menu_items||[]).forEach((item,index)=>{const product=products.find(p=>String(p.id)===String(item.id));cart.push({...product,id:item.id||product?.id,name:item.name||product?.name||"Menu hadiah",price:0,unitPrice:0,quantity:Math.max(1,Number(item.quantity)||1),options:{},lineKey:"point-voucher-"+selectedPointVoucherCode+"-"+index,isVoucherReward:true})})}const f=$('#checkout-form [name="point_voucher_code"]');if(f)f.value=selectedPointVoucherCode;$("#voucher-picker-dialog")?.close();renderCart();return}
 const voucherChoice=e.target.closest("[data-choose-voucher]");if(voucherChoice){const key=voucherChoice.dataset.chooseVoucher;selectedPointVoucherCode="";selectedMemberVoucherCode="";const pf=$('#checkout-form [name="point_voucher_code"]');if(pf)pf.value="";selectedVoucherKey=key==="none"?null:key;cart=cart.filter(x=>!x.isVoucherReward);if(selectedVoucherKey==="buy3"){const reward=products.find(p=>p.id===voucherState?.reward_product_id);if(reward){const options={};(reward.variations||[]).forEach(g=>{if(g.options?.length)options[g.name]=g.options[0].name});cart.push({...reward,options,unitPrice:0,price:0,quantity:1,lineKey:"voucher-reward-"+reward.id,isVoucherReward:true})}}$("#voucher-picker-dialog")?.close();renderCart();return}

 const storeToggle=e.target.closest("#header-store-status");
 const storeWrap=e.target.closest(".header-store-wrap");
 const storePopover=$("#header-store-popover");
 if(storeToggle&&storePopover){const opening=storePopover.hidden;storePopover.hidden=!opening;storeToggle.setAttribute("aria-expanded",String(opening));return}
 if(!storeWrap&&storePopover&&!storePopover.hidden){storePopover.hidden=true;$("#header-store-status")?.setAttribute("aria-expanded","false")}
 const copy=e.target.closest("[data-copy-account]");
 if(copy){const value=copy.dataset.copyAccount;try{await navigator.clipboard.writeText(value);const prior=copy.textContent;copy.textContent="Tersalin ✓";setTimeout(()=>copy.textContent=prior,1600)}catch(err){const field=document.createElement("textarea");field.value=value;document.body.appendChild(field);field.select();try{document.execCommand("copy");copy.textContent="Tersalin ✓";setTimeout(()=>copy.textContent="Salin nomor rekening",1600)}finally{field.remove()}}return}
 const downloadReceipt=e.target.closest("[data-download-receipt]");if(downloadReceipt){downloadCustomerReceipt(downloadReceipt.dataset.downloadReceipt);return}
 const shareReceipt=e.target.closest("[data-share-receipt]");if(shareReceipt){shareCustomerReceipt(shareReceipt.dataset.shareReceipt);return}
 const cancel=e.target.closest("[data-cancel-order]");
 if(cancel){cancelCustomerOrder(cancel.dataset.cancelOrder,cancel.dataset.cancelStatus);return}
 const removeOrder=e.target.closest("[data-delete-order]");
 if(removeOrder){deleteCancelledCustomerOrder(removeOrder.dataset.deleteOrder);return}
 const hideCompleted=e.target.closest("[data-hide-completed-order]");
 if(hideCompleted){setCompletedOrderHidden(hideCompleted.dataset.hideCompletedOrder,true);loadCustomerOrders();return}
 const restoreCompleted=e.target.closest("[data-restore-completed-order]");
 if(restoreCompleted){setCompletedOrderHidden(restoreCompleted.dataset.restoreCompletedOrder,false);loadCustomerOrders();return}
 const receivedButton=e.target.closest("[data-confirm-received]");if(receivedButton){confirmCustomerOrderReceived(receivedButton.dataset.confirmReceived);return}
 const reviewButton=e.target.closest("[data-review-order]");if(reviewButton){openReviewDialog(reviewButton.dataset.reviewOrder);return}
 const cat=e.target.closest("[data-category]");
 if(cat){category=cat.dataset.category;renderCategories();renderProducts();return}
 const add=e.target.closest("[data-add]");
 if(add){const p=products.find(x=>x.id===add.dataset.add);if(!p)return;openProductOptions(p);return}
 const plus=e.target.closest("[data-plus]");if(plus){const x=cart.find(z=>(z.lineKey||z.id)===plus.dataset.plus);if(x)x.quantity=Math.min(20,x.quantity+1);renderCart();return}
 const minus=e.target.closest("[data-minus]");if(minus){const x=cart.find(z=>(z.lineKey||z.id)===minus.dataset.minus);if(x)x.quantity--;cart=cart.filter(z=>z.quantity>0);renderCart();return}
});
$("#product-options-close").addEventListener("click",()=>$("#product-options-dialog").close());
$("#product-options-form").addEventListener("submit",e=>{e.preventDefault();const product=products.find(x=>x.id===e.currentTarget.dataset.productId);if(!product)return;const data=new FormData(e.currentTarget),options={};(product.variations||[]).forEach((g,i)=>options[g.name]=data.get("variation_"+i));$("#product-options-dialog").close();addConfiguredProduct(product,options)});
$("#cart-dock")?.addEventListener("click",openCart);
$("#close-cart").addEventListener("click",closeCart);
$("#scrim").addEventListener("click",closeCart);
$("#checkout-open").addEventListener("click",()=>{closeCart();const choice=document.querySelector('input[name="fulfillment"][value="'+preferredFulfillment+'"]');if(choice){choice.checked=true;choice.dispatchEvent(new Event("change",{bubbles:true}))}$("#checkout-dialog").showModal()});
$("#checkout-close").addEventListener("click",()=>$("#checkout-dialog").close());
$("#success-close").addEventListener("click",()=>$("#success-dialog").close());
document.querySelectorAll('input[name="fulfillment"]').forEach(el=>el.addEventListener("change",()=>{
 const delivery=document.querySelector('input[name="fulfillment"]:checked').value==="delivery";
 $("#address-label").hidden=!delivery;
 $("#address-label textarea").required=delivery;
}));
let publicPaymentInfo={};
async function loadPublicPaymentInfo(){try{const {data,error}=await client.rpc("paoyin_public_payment_info");if(!error&&data)publicPaymentInfo=data}catch(e){console.warn("Info pembayaran belum tersedia",e)}}
let pendingCheckout=null;
let deliveryMap=null,deliveryMarker=null,deliveryMapReady=false;
const deliveryMapEl=$("#delivery-location-map");
function writeDeliveryPoint(lat,lon,addressText=""){
 const field=$('#checkout-form [name="delivery_address"]');
 const mapUrl="https://www.google.com/maps?q="+lat.toFixed(6)+","+lon.toFixed(6);
 const current=field.value.split("\n").filter(line=>!/^Pin lokasi:|^Lokasi pengantaran:|^Alamat peta:/i.test(line)).join("\n").trim();
 const address=addressText||current||("Lokasi pengantaran: "+lat.toFixed(6)+", "+lon.toFixed(6));
 field.value=address+"\nLokasi pengantaran: "+lat.toFixed(6)+", "+lon.toFixed(6)+"\nPin lokasi: "+mapUrl;
}
async function reverseDeliveryPoint(lat,lon){
 const status=$("#address-map-hint");
 status.hidden=false;status.textContent="Mencari alamat dari titik yang dipilih…";
 try{
  const url="https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat="+encodeURIComponent(lat)+"&lon="+encodeURIComponent(lon)+"&zoom=18&addressdetails=1";
  const response=await fetch(url,{headers:{"Accept":"application/json","Accept-Language":"id"}});
  if(!response.ok)throw new Error("Reverse geocoding failed");
  const result=await response.json();
  writeDeliveryPoint(lat,lon,result.display_name||"");
  status.textContent="Titik terpilih. Geser pin jika perlu, lalu lengkapi nomor rumah atau patokan alamat.";
 }catch(error){
  writeDeliveryPoint(lat,lon);
  status.textContent="Titik koordinat tersimpan. Lengkapi alamat dan patokan agar kurir mudah menemukan lokasi.";
 }
}
function ensureDeliveryMap(lat,lon,zoom=17){
 if(!window.L||!deliveryMapEl)return false;
 deliveryMapEl.hidden=false;
 if(!deliveryMapReady){
  deliveryMap=L.map(deliveryMapEl,{scrollWheelZoom:false}).setView([lat,lon],zoom);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(deliveryMap);
  deliveryMarker=L.marker([lat,lon],{draggable:true}).addTo(deliveryMap);
  deliveryMarker.on("dragend",()=>{const p=deliveryMarker.getLatLng();reverseDeliveryPoint(p.lat,p.lng)});
  deliveryMap.on("click",event=>{deliveryMarker.setLatLng(event.latlng);reverseDeliveryPoint(event.latlng.lat,event.latlng.lng)});
  deliveryMapReady=true;
 }else{
  deliveryMap.setView([lat,lon],zoom);
  deliveryMarker.setLatLng([lat,lon]);
 }
 $("#address-map-hint").hidden=false;
 setTimeout(()=>deliveryMap.invalidateSize(),120);
 return true;
}
function setDeliveryMapVisible(show){
 if(show){
  deliveryMapEl.hidden=false;
  $("#address-map-hint").hidden=false;
  $("#address-open-map").textContent="Sembunyikan peta";
  $("#address-open-map").setAttribute("aria-expanded","true");
  if(deliveryMap)setTimeout(()=>deliveryMap.invalidateSize(),120);
 }else{
  deliveryMapEl.hidden=true;
  $("#address-map-hint").hidden=true;
  $("#address-open-map").textContent="⌖ Pilih titik di peta";
  $("#address-open-map").setAttribute("aria-expanded","false");
 }
}
async function searchDeliveryLocation(){
 const input=$("#address-location-search"),button=$("#address-search-button"),results=$("#address-search-results");
 const query=input.value.trim();
 if(query.length<2){results.hidden=false;results.textContent="Ketik minimal 2 karakter untuk mencari lokasi.";return}
 button.disabled=true;button.textContent="Mencari…";results.hidden=false;results.textContent="Mencari lokasi…";
 try{
  let places=[];
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
  try{
   const url="https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=id&limit=6&q="+encodeURIComponent(query);
   const response=await fetch(url,{headers:{"Accept":"application/json","Accept-Language":"id"},signal:controller.signal});
   if(response.ok)places=await response.json();
  }catch(error){console.warn("Pencarian Nominatim gagal, beralih ke Photon.",error)}
  finally{clearTimeout(timeout)}
  if(!Array.isArray(places)||!places.length){
   const fallbackController=new AbortController(),fallbackTimeout=setTimeout(()=>fallbackController.abort(),12000);
   try{
    const fallbackUrl="https://photon.komoot.io/api/?q="+encodeURIComponent(query)+"&limit=10&lat=-7.15&lon=112.65&lang=id";
    const fallbackResponse=await fetch(fallbackUrl,{headers:{"Accept":"application/json"},signal:fallbackController.signal});
    if(!fallbackResponse.ok)throw new Error("Photon HTTP "+fallbackResponse.status);
    const fallbackData=await fallbackResponse.json();
    places=(fallbackData.features||[]).map(feature=>{
     const p=feature.properties||{},coords=feature.geometry?.coordinates||[],lat=Number(coords[1]),lon=Number(coords[0]);
     const inIndonesia=lat>=-11.5&&lat<=6.5&&lon>=95&&lon<=141;
     if(!inIndonesia)return null;
     const label=[p.name,p.street,p.district,p.city,p.county,p.state,p.country].filter((v,i,a)=>v&&a.indexOf(v)===i).join(", ");
     return {lat,lon,display_name:label||query,type:p.type==="city"||p.city?"city":p.type};
    }).filter(place=>place&&Number.isFinite(place.lat)&&Number.isFinite(place.lon));
   }finally{clearTimeout(fallbackTimeout)}
  }
  results.replaceChildren();
  if(!places.length){results.textContent="Lokasi tidak ditemukan. Coba nama kecamatan, jalan, atau tempat yang lebih spesifik.";return}
  places.forEach(place=>{
   const item=document.createElement("button");
   item.type="button";item.className="address-search-result";item.textContent=place.display_name||"Lokasi ditemukan";
   item.addEventListener("click",()=>{
    const lat=Number(place.lat),lon=Number(place.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)){results.textContent="Titik lokasi tidak valid. Coba hasil pencarian lain.";return}
    if(!ensureDeliveryMap(lat,lon,Number(place.type==="city"?12:16)))return;
    writeDeliveryPoint(lat,lon,place.display_name||query);
    $("#address-map-hint").textContent="Lokasi ditemukan. Geser pin untuk mengepaskan titik pengantaran.";
    results.hidden=true;setDeliveryMapVisible(true);
    deliveryMap.setView([lat,lon],place.type==="city"?13:17);
    deliveryMapEl.scrollIntoView({behavior:"smooth",block:"center"});
   });
   results.appendChild(item);
  });
 }catch(error){
  console.error("Pencarian alamat gagal:",error);
  results.textContent=error.name==="AbortError"?"Pencarian terlalu lama. Coba lagi sebentar.":"Pencarian lokasi sedang bermasalah. Coba nama jalan atau kecamatan yang lebih spesifik.";
 }finally{button.disabled=false;button.textContent="Cari"}
}
$("#address-search-button")?.addEventListener("click",searchDeliveryLocation);
$("#address-location-search")?.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();searchDeliveryLocation()}});
$("#address-open-map")?.addEventListener("click",()=>{
 const showing=!deliveryMapEl.hidden;
 if(showing){setDeliveryMapVisible(false);return}
 const field=$('#checkout-form [name="delivery_address"]');
 const match=field.value.match(/Lokasi pengantaran:\s*(-?[0-9.]+),\s*(-?[0-9.]+)/);
 const lat=match?Number(match[1]):-2.5,lon=match?Number(match[2]):118;
 if(ensureDeliveryMap(lat,lon,match?17:5)){
  setDeliveryMapVisible(true);
  deliveryMapEl.scrollIntoView({behavior:"smooth",block:"center"});
  $("#address-map-hint").textContent=match?"Geser pin atau ketuk peta untuk mengepaskan titik lokasi.":"Peta dibuka. Cari lokasi atau perbesar ke area tujuan, lalu ketuk untuk memasang pin.";
 }
});
$("#address-use-location")?.addEventListener("click",()=>{
 const button=$("#address-use-location"),status=$("#address-location-status");
 if(!navigator.geolocation){status.textContent="Perangkat ini tidak mendukung deteksi lokasi. Cari lokasi atau pilih titik pada peta.";return}
 button.disabled=true;button.textContent="Mencari lokasi…";status.textContent="Izinkan akses lokasi pada browser jika diminta.";
 navigator.geolocation.getCurrentPosition(async position=>{
  const lat=position.coords.latitude,lon=position.coords.longitude;
  if(ensureDeliveryMap(lat,lon,18)){
   setDeliveryMapVisible(true);deliveryMapEl.scrollIntoView({behavior:"smooth",block:"center"});
   await reverseDeliveryPoint(lat,lon);
   status.textContent="Lokasi GPS ditemukan. Geser pin atau ketuk peta untuk mengepaskan titiknya.";
  }else status.textContent="Peta belum dapat dimuat. Coba muat ulang halaman.";
  button.disabled=false;button.textContent="⌖ Gunakan Lokasi Saya";
 },error=>{
  const messages={1:"Izin lokasi ditolak. Aktifkan izin lokasi pada browser atau cari lokasi di peta.",2:"Lokasi belum dapat ditemukan. Coba lagi di tempat terbuka.",3:"Deteksi lokasi terlalu lama. Silakan coba lagi."};
  status.textContent=messages[error.code]||"Lokasi belum dapat diakses.";
  button.disabled=false;button.textContent="⌖ Gunakan Lokasi Saya";
 },{enableHighAccuracy:true,timeout:20000,maximumAge:0});
});
$("#checkout-form").addEventListener("submit",e=>{
 e.preventDefault();
 const form=e.currentTarget,error=$("#form-error");
 error.textContent="";
 if(!cart.length&&!selectedBirthdayVoucherCode){error.textContent="Keranjang masih kosong.";return}
 const data=new FormData(form),fulfillment=data.get("fulfillment");
 if(fulfillment==="delivery"&&!String(data.get("delivery_address")||"").trim()){error.textContent="Alamat pengantaran wajib diisi.";return}
  const waRaw=String(publicPaymentInfo.whatsapp||"").replace(/\D/g,"");
 const wa=waRaw.startsWith("0")?"62"+waRaw.slice(1):waRaw;
 if(!wa){error.textContent="Nomor WhatsApp PAOYIN belum tersedia.";return}
 const itemCount=cart.reduce((n,x)=>n+x.quantity,0),promoMinimum=Math.max(1,Number(voucherState?.min_items)||3),useVoucher=!!currentUser&&selectedVoucherKey==="buy3"&&voucherState?.status==="available"&&itemCount>=promoMinimum,promoKey=selectedVoucherKey==="buy2_fixed"?"buy2_fixed":null;
 const pointVoucherCode=String(data.get("point_voucher_code")||"").trim(),memberVoucherCode=currentUser?selectedMemberVoucherCode:"";
 if(!currentUser&&(selectedVoucherKey==="buy3"||selectedPointVoucherCode||selectedMemberVoucherCode||selectedBirthdayVoucherCode)){error.textContent="Login Google diperlukan untuk menggunakan voucher anggota atau hadiah ulang tahun. Hapus voucher tersebut untuk melanjutkan sebagai tamu, atau masuk ke akunmu.";return}
 if(selectedBirthdayVoucherCode&&(pointVoucherCode||memberVoucherCode||useVoucher||promoKey)){error.textContent="Hadiah ulang tahun tidak dapat digabung dengan voucher atau promo lain.";return}
 if(pointVoucherCode&&(useVoucher||promoKey||memberVoucherCode)||memberVoucherCode&&(useVoucher||promoKey||pointVoucherCode)){error.textContent="Satu pesanan hanya bisa memakai satu voucher. Hapus voucher lain di keranjang.";return}
 const cartSnapshot=cart.map(x=>({...x,options:{...(x.options||{})}}));
 if(selectedBirthdayVoucherCode&&birthdayClaim?.status==="available")cartSnapshot.push({id:birthdayClaim.product_id,name:birthdayClaim.product_name+" (HADIAH ULANG TAHUN HAUJEK)",price:0,unitPrice:0,quantity:1,options:{},isBirthdayReward:true});

 if(promoKey){const deal=getBuy2Deal();if(deal.discount>0)cartSnapshot.push({id:"PROMO-BUY2",name:"Diskon Voucher Beli 2",price:-deal.discount,unitPrice:-deal.discount,quantity:1,options:{}})}
 pendingCheckout={birthdayVoucherCode:selectedBirthdayVoucherCode,memberVoucherCode,customer_name:String(data.get("customer_name")||""),customer_phone:String(data.get("customer_phone")||""),fulfillment,delivery_address:String(data.get("delivery_address")||""),customer_notes:String(data.get("customer_notes")||""),items:cart.filter(x=>!x.isVoucherReward).map(x=>({product_id:x.id,quantity:x.quantity,options:x.options||{}})),cartSnapshot,useVoucher,promoKey,pointVoucherCode,memberVoucherCode,total:renderedCartTotal,wa};
 $("#payment-accounts").innerHTML='<div class="qris-payment"><img src="./QRIS%20PAOYIN.png" alt="QRIS resmi PAOYIN KEDAI"><p><b>PAOYIN KEDAI</b><br>Pindai QRIS resmi ini, lalu masukkan nominal sesuai total pesanan.</p></div>';
  $("#payment-instructions").textContent="Pembayaran hanya melalui QRIS. Pindai kode di bawah dan masukkan nominal sesuai total pesanan.";
 const operatingStatus=getPaoyinOperatingStatus();
 $("#payment-hours-note").textContent=operatingStatus.isOpen?"Kedai sedang buka. Pesanan akan diproses sesuai antrean.":operatingStatus.message;
 $("#payment-total").textContent=money(pendingCheckout.total);
 $("#payment-confirm").disabled=false;$("#payment-confirm").textContent="Konfirmasi Pesanan & WhatsApp →";
 $("#checkout-dialog").close();$("#payment-dialog").showModal();
});
$("#payment-close").addEventListener("click",()=>$("#payment-dialog").close());
$("#payment-confirm").addEventListener("click",async()=>{
 const button=$("#payment-confirm");
 if(!pendingCheckout||button.disabled)return;
 const order=pendingCheckout;
 const orderLines=order.cartSnapshot.map(x=>"- ["+getOrderItemCategory(x)+"] "+x.name+" × "+x.quantity+(Object.keys(x.options||{}).length?" ("+Object.entries(x.options).map(([k,v])=>k+": "+v).join(", ")+")":"")).join("\n");
 const estimatedTotal=Number(order.total??0);
 const waMessage=["Halo PAOYIN, saya baru saja mengonfirmasi pesanan melalui website.","Nama: "+order.customer_name,"No. HP: "+order.customer_phone,"Pesanan:\n"+orderLines,"Total: "+money(estimatedTotal),(order.birthdayVoucherCode&&estimatedTotal<=0?"Saya menggunakan hadiah ulang tahun Haujek. Mohon bantu proses pesanan hadiah saya.":"Saya akan mengirim bukti pembayaran QRIS melalui chat ini. Mohon bantu verifikasi pesanan saya."),(!getPaoyinOperatingStatus().isOpen?"Catatan: Kedai sedang tutup. Pesanan akan dilanjutkan "+getPaoyinOperatingStatus().nextLabel+".":"")].join("\n");
 const waUrl="https://wa.me/"+order.wa+"?text="+encodeURIComponent(waMessage);
 // Reserve a tab during the tap gesture, but do not navigate to WhatsApp until the order is saved.
 const waWindow=window.open("about:blank","_blank");
 if(waWindow){waWindow.document.title="Pesanan PAOYIN sedang disimpan…";waWindow.document.body.textContent="Pesananmu sedang disimpan. WhatsApp akan terbuka setelah berhasil."}
 button.disabled=true;button.textContent="Menyimpan pesanan…";
 $("#payment-error").textContent="";
 try{
  const {data:result,error:rpcError}=await client.rpc("paoyin_place_order_with_birthday_reward",{
   p_customer_name:order.customer_name,p_customer_phone:order.customer_phone,
   p_fulfillment:order.fulfillment,p_delivery_address:order.delivery_address,
   p_customer_notes:order.customer_notes,p_items:order.items,p_use_voucher:!!order.useVoucher,p_promo_key:order.promoKey||null,p_point_voucher_code:order.pointVoucherCode||null,p_member_voucher_code:order.memberVoucherCode||null,p_birthday_voucher_code:order.birthdayVoucherCode||null
  });
  if(rpcError)throw rpcError;
  const confirmedWaMessage=["Halo PAOYIN, saya baru saja mengonfirmasi pesanan melalui website.","No. Pesanan: "+result.order_code,"Nama: "+order.customer_name,"No. HP: "+order.customer_phone,"Pesanan:\n"+orderLines,(order.pointVoucherCode?"Voucher hadiah PAOYIN Poin: "+order.pointVoucherCode:""),"Total: "+money(result.total??estimatedTotal),(order.birthdayVoucherCode&&Number(result.total??estimatedTotal)<=0?"Saya menggunakan hadiah ulang tahun Haujek. Mohon bantu proses pesanan hadiah saya.":"Saya akan mengirim bukti pembayaran QRIS melalui chat ini. Mohon bantu verifikasi pesanan saya."),(!getPaoyinOperatingStatus().isOpen?"Catatan: Kedai sedang tutup. Pesanan akan dilanjutkan "+getPaoyinOperatingStatus().nextLabel+".":"")].join("\n");
  const confirmedWaUrl="https://wa.me/"+order.wa+"?text="+encodeURIComponent(confirmedWaMessage);
  if(waWindow){waWindow.location.href=confirmedWaUrl}
  else{$("#success-payment").innerHTML='<a class="checkout-button" href="'+confirmedWaUrl+'" target="_blank" rel="noopener">Buka WhatsApp untuk kirim bukti pembayaran →</a>'}
  if(order.useVoucher){voucherState={...(voucherState||{}),status:"used"};selectedVoucherKey=null;renderCart();renderCustomerVouchers()}else if(order.promoKey){selectedVoucherKey=null;renderCart()}if(order.birthdayVoucherCode){selectedBirthdayVoucherCode="";await loadBirthdayReward()}if(order.memberVoucherCode){memberVoucherList=memberVoucherList.map(v=>v.voucher_code===order.memberVoucherCode?{...v,status:"used"}:v);selectedMemberVoucherCode="";renderCart();renderCustomerVouchers()}
  $("#payment-dialog").close();
  $("#success-code").textContent=result.order_code;$("#success-total").textContent=money(result.total);
  // Keep the original PAOYIN tab on a clear confirmed-order state when the customer returns from WhatsApp.
  document.title="Pesanan tercatat — PAOYIN";
  history.replaceState({paoyinOrderConfirmed:true},"",location.pathname+"#pesanan-tercatat");
  try{await saveCustomerProfile(order)}catch(profileError){console.warn("Pesanan berhasil, tetapi profil customer belum tersimpan",profileError)}
  $("#success-dialog").showModal();
  loadCustomerOrders();
  cart=[];saveCart();renderCart();$("#checkout-form").reset();$("#address-label").hidden=true;$("#address-label textarea").required=false;loadCustomerProfile();
  pendingCheckout=null;
 }catch(err){
  if(waWindow)waWindow.close();
  $("#payment-error").innerHTML=escapeHtml(err.message||"Pesanan belum berhasil disimpan. Silakan coba lagi.");
 }finally{button.disabled=false;button.textContent="Simpan Pesanan & Buka WhatsApp →"}
});
function selectFulfillmentAndOpenMenu(value){preferredFulfillment=value;const choice=document.querySelector('input[name="fulfillment"][value="'+value+'"]');if(choice){choice.checked=true;choice.dispatchEvent(new Event("change",{bubbles:true}))}$("#online-entry-dialog")?.close();openMenuDialog()}
function openMenuDialog(){const d=$("#menu-dialog"),dock=$("#cart-dock");if(d&&dock&&!d.contains(dock))d.appendChild(dock);if(d&&!d.open)d.showModal()}
$("#open-menu")?.addEventListener("click",openMenuDialog);$("#hero-menu-open")?.addEventListener("click",openMenuDialog);$("#featured-open-menu")?.addEventListener("click",openMenuDialog);
$("#menu-dialog-close")?.addEventListener("click",()=>$("#menu-dialog").close());
$("#menu-dialog")?.addEventListener("close",()=>{const dock=$("#cart-dock");if(dock)document.body.appendChild(dock)});$("#menu-cart-open")?.addEventListener("click",openCart);$("#online-entry-close")?.addEventListener("click",()=>$("#online-entry-dialog").close());
document.querySelectorAll("[data-online-fulfillment]").forEach(b=>b.addEventListener("click",()=>selectFulfillmentAndOpenMenu(b.dataset.onlineFulfillment)));
document.querySelectorAll("[data-fulfillment-start]").forEach(b=>b.addEventListener("click",()=>selectFulfillmentAndOpenMenu(b.dataset.fulfillmentStart)));


let currentSession=null,currentUser=null,customerOrdersTimer=null,savedCustomerProfile=null,savedCustomerAddresses=[],editingCustomerAddressId=null;
async function loadCustomerAddresses(){
 if(!currentUser)return;
 const userId=currentUser.id;
 const {data,error}=await client.from("paoyin_customer_addresses").select("id,label,address_text,is_primary,created_at").eq("user_id",userId).order("is_primary",{ascending:false}).order("created_at",{ascending:true});
 if(error)throw error;
 if(!currentUser||currentUser.id!==userId)return;
 savedCustomerAddresses=data||[];
 renderCustomerAddresses();
 const primary=savedCustomerAddresses.find(item=>item.is_primary)||savedCustomerAddresses[0];
 const select=$("#checkout-saved-address");
 if(select){
  select.innerHTML='<option value="">Pilih alamat tersimpan…</option>'+savedCustomerAddresses.map(item=>'<option value="'+escapeHtml(item.id)+'">'+escapeHtml(item.label)+(item.is_primary?' · Alamat utama':'')+'</option>').join("");
  if(primary){select.value=primary.id;const field=$('#checkout-form [name="delivery_address"]');if(field)field.value=primary.address_text}
 }
}
async function loadBirthdayReward(){
 const host=$("#birthday-reward-panel");if(!host||!currentUser)return;
 try{
  await loadCustomerMemberTier();
  if(customerMemberTier?.name!=="Haujek"){host.hidden=true;host.innerHTML="";birthdayClaim=null;selectedBirthdayVoucherCode="";return}
  host.hidden=false;
  const {data,error}=await client.from("paoyin_haujek_birthday_claims").select("voucher_code,product_id,product_name,status,reward_year,created_at,used_at").eq("user_id",currentUser.id).order("reward_year",{ascending:false}).limit(2);
  if(error)throw error;
  birthdayClaim=(data||[]).find(x=>Number(x.reward_year)===new Date().getFullYear())||null;
  if(birthdayClaim?.status==="used"){
   host.innerHTML='<div class="customer-birthday-reward"><b>🎁 Hadiah ulang tahun Haujek</b><p>Hadiah tahun ini sudah digunakan untuk '+escapeHtml(birthdayClaim.product_name)+'.</p><span class="customer-birthday-reward-status">Sudah digunakan</span></div>';selectedBirthdayVoucherCode="";return;
  }
  if(birthdayClaim?.status==="available"){
   host.innerHTML='<div class="customer-birthday-reward"><b>🎁 Hadiah ulang tahun Haujek</b><p>Menu pilihanmu: <strong>'+escapeHtml(birthdayClaim.product_name)+'</strong></p><p>Kode hadiah: <strong>'+escapeHtml(birthdayClaim.voucher_code)+'</strong></p><button type="button" class="checkout-button" id="birthday-use-reward">Gunakan hadiah di pesanan ini</button></div>';
   return;
  }
  if(!products.length)await loadMenu();
  const options=products.map(p=>'<option value="'+escapeHtml(p.id)+'">'+escapeHtml(p.name)+'</option>').join("");
  host.innerHTML='<div class="customer-birthday-reward"><b>🎁 Hadiah ulang tahun Haujek</b><p>Pilih satu menu apa pun dari PAOYIN. Harga menu tidak dibatasi.</p><label for="birthday-reward-product">Menu pilihanmu</label><select id="birthday-reward-product" class="field"><option value="">Pilih menu…</option>'+options+'</select><button type="button" class="checkout-button" id="birthday-claim-reward" '+(options?'':'disabled')+'>Pilih menu hadiah</button><p id="birthday-reward-error" class="account-error" role="alert"></p></div>';
 }catch(error){host.innerHTML='<p class="account-muted">Hadiah ulang tahun belum dapat dimuat: '+escapeHtml(error.message||"Coba lagi nanti.")+'</p>'}
}
async function loadCustomerProfile(){
 if(!currentUser)return;
 const userId=currentUser.id;
 try{
  const {error:createError}=await client.from("paoyin_customer_profiles").upsert({user_id:userId},{onConflict:"user_id",ignoreDuplicates:true});
  if(createError)throw createError;
  const {data,error}=await client.from("paoyin_customer_profiles").select("customer_name,customer_phone,saved_delivery_address,birthday_month,birthday_day,referral_code,referred_by").eq("user_id",userId).maybeSingle();
  if(error)throw error;
  if(!currentUser||currentUser.id!==userId)return;
  savedCustomerProfile=data||null;
  await loadBirthdayReward();
  const birthdayForm=$("#customer-birthday-form");
  if(birthdayForm){const monthField=birthdayForm.elements.namedItem("birthday_month"),dayField=birthdayForm.elements.namedItem("birthday_day"),locked=Boolean(data?.birthday_month&&data?.birthday_day),savedView=$("#customer-birthday-saved"),savedDate=$("#customer-birthday-saved-date"),monthNames=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];monthField.value=data?.birthday_month?String(data.birthday_month):"";dayField.value=data?.birthday_day?String(data.birthday_day):"";birthdayForm.hidden=locked;if(savedView)savedView.hidden=!locked;if(savedDate&&locked)savedDate.textContent=Number(data.birthday_day)+" "+monthNames[Number(data.birthday_month)-1];}
  const ownReferral=$("#customer-own-referral-code");if(ownReferral)ownReferral.value=data?.referral_code||"Kode belum tersedia";
  const referralForm=$("#customer-referral-form");if(referralForm){const input=referralForm.elements.namedItem("referral_code"),button=$("#customer-referral-save");if(data?.referred_by){input.disabled=true;button.disabled=true;input.placeholder="Kode teman sudah digunakan";button.textContent="Kode sudah digunakan"}else{input.disabled=false;button.disabled=false;button.textContent="Gunakan kode teman"}}
  const form=$("#checkout-form");
  if(form){
   const name=form.elements.namedItem("customer_name"),phone=form.elements.namedItem("customer_phone"),address=form.elements.namedItem("delivery_address");
   if(data?.customer_name&&name)name.value=data.customer_name;
   if(data?.customer_phone&&phone)phone.value=data.customer_phone;
   if(data?.saved_delivery_address&&address&&!savedCustomerAddresses.length)address.value=data.saved_delivery_address;
  }
  await loadCustomerAddresses();
 }catch(error){console.warn("Profil atau alamat customer PAOYIN belum dapat dimuat",error)}
}
 document.querySelector("#customer-share-referral-whatsapp")?.addEventListener("click",()=>{
  const code=$("#customer-own-referral-code")?.value||"";
  if(!code||code==="Memuat kode…"||code==="Kode belum tersedia"){alert("Kode referral belum tersedia. Coba buka ulang akunmu.");return}
  const pageUrl="https://tinyurl.com/kedaiPaoyin";
  const message=["Hai! Aku mau ngajak kamu pesan di PAOYIN ☕","Lihat menu dan pesan di sini: "+pageUrl,"Saat sudah masuk ke akun PAOYIN, buka Akun > Masukkan kode teman lalu masukkan kode referral ini: "+code,"Dapatkan poin setelah transaksi pertamamu","Sampai ketemu di PAOYIN!"].join("\n");
  const url="https://wa.me/?text="+encodeURIComponent(message);
  window.open(url,"_blank","noopener,noreferrer");
 });
document.querySelector("#customer-copy-referral-code")?.addEventListener("click",async()=>{
 const code=$("#customer-own-referral-code")?.value||"";
 if(!code||code==="Memuat kode…"||code==="Kode belum tersedia")return;
 try{await navigator.clipboard.writeText(code);alert("Kode referral berhasil disalin: "+code)}catch(error){alert("Kode referral kamu: "+code)}
});
document.querySelector("#customer-referral-form")?.addEventListener("submit",async event=>{
 event.preventDefault();if(!currentUser)return;
 const form=event.currentTarget,button=$("#customer-referral-save"),data=new FormData(form),code=String(data.get("referral_code")||"").trim().toUpperCase();
 if(!code)return;
 button.disabled=true;button.textContent="Memeriksa…";$("#customer-referral-error").textContent="";
 try{
  const {error}=await client.rpc("paoyin_apply_referral_code",{p_code:code});
  if(error)throw error;
  form.reset();await loadCustomerProfile();
  alert("Kode referral berhasil digunakan. Bonus untuk kamu dan temanmu masuk setelah transaksi pertamamu selesai dan lunas.");
 }catch(error){$("#customer-referral-error").textContent=error.message||"Kode referral belum berhasil digunakan."}
 finally{button.disabled=false;button.textContent="Gunakan kode teman"}
});
document.querySelector("#customer-birthday-form")?.addEventListener("submit",async event=>{
 event.preventDefault();
 if(!currentUser)return;
 if(savedCustomerProfile?.birthday_day&&savedCustomerProfile?.birthday_month){$("#customer-birthday-error").textContent="Tanggal ulang tahun sudah tersimpan dan tidak bisa diubah sendiri.";return}
 const form=event.currentTarget,button=$("#customer-birthday-save"),data=new FormData(form);
 const birthday_month=Number(data.get("birthday_month")),birthday_day=Number(data.get("birthday_day"));
 const date=new Date(2000,birthday_month-1,birthday_day);
 if(!birthday_month||!birthday_day||date.getMonth()!==birthday_month-1||date.getDate()!==birthday_day){$("#customer-birthday-error").textContent="Tanggal ulang tahun tidak valid.";return}
 button.disabled=true;button.textContent="Menyimpan…";$("#customer-birthday-error").textContent="";
 try{
  const {error}=await client.from("paoyin_customer_profiles").upsert({user_id:currentUser.id,birthday_month,birthday_day,updated_at:new Date().toISOString()},{onConflict:"user_id"});
  if(error)throw error;
  savedCustomerProfile={...(savedCustomerProfile||{}),user_id:currentUser.id,birthday_month,birthday_day};
  form.hidden=true;$("#customer-birthday-saved").hidden=false;$("#customer-birthday-saved-date").textContent=birthday_day+" "+["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"][birthday_month-1];
  alert("Tanggal ulang tahun berhasil disimpan dan dikunci. Jika ada kesalahan, hubungi Admin PAOYIN.");
 }catch(error){$("#customer-birthday-error").textContent=error.message||"Tanggal ulang tahun belum berhasil disimpan."}
 finally{button.disabled=false;button.textContent="Simpan tanggal ulang tahun"}
});
function renderCustomerAddresses(){
 const host=$("#customer-address-list");if(!host)return;
 if(!savedCustomerAddresses.length){host.innerHTML='<p class="account-muted">Belum ada alamat tersimpan. Tambahkan alamat rumah, kantor, atau alamat lainnya.</p>';return}
 host.innerHTML=savedCustomerAddresses.map(item=>'<article class="saved-address-card"><div class="saved-address-head"><b>'+escapeHtml(item.label)+'</b>'+(item.is_primary?'<span>ALAMAT UTAMA</span>':'')+'</div><p>'+escapeHtml(item.address_text).replace(/\n/g,"<br>")+'</p><div class="saved-address-actions">'+(!item.is_primary?'<button type="button" data-address-primary="'+escapeHtml(item.id)+'">Jadikan utama</button>':'')+'<button type="button" data-address-edit="'+escapeHtml(item.id)+'">Edit</button><button type="button" data-address-delete="'+escapeHtml(item.id)+'" aria-label="Hapus alamat">Hapus</button></div></article>').join("");
}
function openCustomerAddressForm(item=null){
 const form=$("#customer-address-form");if(!form)return;
 editingCustomerAddressId=item?.id||null;form.hidden=false;
 form.elements.namedItem("label").value=item?.label||"Rumah";
 form.elements.namedItem("address_text").value=item?.address_text||"";
 $("#customer-address-form-title").textContent=item?"Edit alamat":"Tambah alamat";
 $("#customer-address-form-save").textContent=item?"Simpan perubahan":"Simpan alamat";
 $("#customer-address-form-error").textContent="";
 form.scrollIntoView({behavior:"smooth",block:"nearest"});
}
async function saveCustomerAddressForm(event){
 event.preventDefault();if(!currentUser)return;
 const form=event.currentTarget,button=$("#customer-address-form-save"),data=new FormData(form);
 const label=String(data.get("label")||"").trim()||"Alamat",address_text=String(data.get("address_text")||"").trim();
 if(address_text.length<5){$("#customer-address-form-error").textContent="Masukkan alamat yang lebih lengkap.";return}
 button.disabled=true;button.textContent="Menyimpan…";$("#customer-address-form-error").textContent="";
 try{
  if(editingCustomerAddressId){
   const {error}=await client.from("paoyin_customer_addresses").update({label,address_text,updated_at:new Date().toISOString()}).eq("id",editingCustomerAddressId).eq("user_id",currentUser.id);
   if(error)throw error;
  }else{
   const hasPrimary=savedCustomerAddresses.some(item=>item.is_primary);
   const {error}=await client.from("paoyin_customer_addresses").insert({user_id:currentUser.id,label,address_text,is_primary:!hasPrimary});
   if(error)throw error;
  }
  form.hidden=true;form.reset();editingCustomerAddressId=null;
  await loadCustomerAddresses();
  const primary=savedCustomerAddresses.find(item=>item.is_primary);
  if(primary)await client.from("paoyin_customer_profiles").upsert({user_id:currentUser.id,saved_delivery_address:primary.address_text,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 }catch(error){$("#customer-address-form-error").textContent=error.message||"Alamat belum berhasil disimpan."}
 finally{button.disabled=false;button.textContent=editingCustomerAddressId?"Simpan perubahan":"Simpan alamat"}
}
async function setCustomerAddressPrimary(id){
 if(!currentUser)return;
 try{
  const {error:clearError}=await client.from("paoyin_customer_addresses").update({is_primary:false,updated_at:new Date().toISOString()}).eq("user_id",currentUser.id).eq("is_primary",true);
  if(clearError)throw clearError;
  const {error}=await client.from("paoyin_customer_addresses").update({is_primary:true,updated_at:new Date().toISOString()}).eq("id",id).eq("user_id",currentUser.id);
  if(error)throw error;
  await loadCustomerAddresses();
  const primary=savedCustomerAddresses.find(item=>item.is_primary);
  if(primary)await client.from("paoyin_customer_profiles").upsert({user_id:currentUser.id,saved_delivery_address:primary.address_text,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 }catch(error){alert(error.message||"Alamat utama belum berhasil diubah.");await loadCustomerAddresses()}
}
async function deleteCustomerAddress(id){
 if(!currentUser||!window.confirm("Hapus alamat ini dari akunmu?"))return;
 const wasPrimary=savedCustomerAddresses.some(item=>item.id===id&&item.is_primary);
 const {error}=await client.from("paoyin_customer_addresses").delete().eq("id",id).eq("user_id",currentUser.id);
 if(error){alert(error.message||"Alamat belum berhasil dihapus.");return}
 await loadCustomerAddresses();
 if(wasPrimary&&savedCustomerAddresses.length)await setCustomerAddressPrimary(savedCustomerAddresses[0].id);
}
async function saveCustomerProfile(order){
 if(!currentUser)return;
 const nextAddress=order.fulfillment==="delivery"&&order.delivery_address.trim()?order.delivery_address.trim():(savedCustomerProfile?.saved_delivery_address||null);
 const profile={user_id:currentUser.id,customer_name:order.customer_name,customer_phone:order.customer_phone,saved_delivery_address:nextAddress,updated_at:new Date().toISOString()};
 const {error}=await client.from("paoyin_customer_profiles").upsert(profile,{onConflict:"user_id"});
 if(error)throw error;
 savedCustomerProfile=profile;
 if(order.fulfillment==="delivery"&&nextAddress){
  const existing=savedCustomerAddresses.find(item=>item.address_text.trim()===nextAddress);
  if(!existing){
   const hasPrimary=savedCustomerAddresses.some(item=>item.is_primary);
   const {error:addressError}=await client.from("paoyin_customer_addresses").insert({user_id:currentUser.id,label:"Alamat",address_text:nextAddress,is_primary:!hasPrimary});
   if(addressError)console.warn("Alamat belum otomatis tersimpan",addressError);
  }
  await loadCustomerAddresses();
  const primary=savedCustomerAddresses.find(item=>item.is_primary);
  if(primary){
   const {error:syncError}=await client.from("paoyin_customer_profiles").upsert({user_id:currentUser.id,customer_name:order.customer_name,customer_phone:order.customer_phone,saved_delivery_address:primary.address_text,updated_at:new Date().toISOString()},{onConflict:"user_id"});
   if(!syncError)savedCustomerProfile={...profile,saved_delivery_address:primary.address_text};
  }
 }
}
function renderAccount(){
 const button=$("#account-open");
 const avatar=$("#account-avatar"),fallback=$("#account-avatar-fallback"),label=$("#account-button-label");
 const meta=currentUser?.user_metadata||{};
 const avatarUrl=meta.avatar_url||meta.picture||"";
 if(avatar&&fallback){
  const validAvatar=!!currentUser&&/^https:\/\//i.test(avatarUrl);
  avatar.hidden=!validAvatar;fallback.hidden=validAvatar;
  if(validAvatar){if(avatar.src!==avatarUrl)avatar.src=avatarUrl;avatar.onerror=()=>{avatar.hidden=true;fallback.hidden=false}}
  else avatar.removeAttribute("src");
 }
 if(label)label.textContent=currentUser?"Alamatku":"Masuk";
 if(button)button.setAttribute("aria-label",currentUser?"Buka Akun PAOYIN":"Masuk dengan Google");
 const ordersLogin=$("#orders-google-login"),ordersNote=$("#orders-account-note");
 if(ordersLogin)ordersLogin.hidden=true;
 if(ordersNote){ordersNote.hidden=!!currentUser;ordersNote.textContent="Masuk melalui Alamatku di header untuk melihat riwayat dan status pesananmu.";}
 renderCustomerVouchers();
 loadCustomerMemberTier();
 $("#account-email").textContent=currentUser?(currentUser.email||"Akun Google tersambung"):"Masuk dengan Google untuk menyimpan dan melihat pesananmu.";
 $("#google-login").hidden=!!currentUser;
 $("#account-signed-in").hidden=!currentUser;
 const voucherLogin=$("#customer-vouchers-login");if(voucherLogin)voucherLogin.hidden=!!currentUser;
 $("#account-error").textContent="";
 if(currentUser){
  const meta=currentUser.user_metadata||{};
  const name=meta.full_name||meta.name||meta.display_name||"";
  const input=$('#checkout-form [name="customer_name"]');
  if(input&&!input.value&&name)input.value=name;
 }
}
function hiddenCompletedOrdersKey(){return "paoyin_hidden_completed_orders_"+(currentUser?.id||"");}
function getHiddenCompletedOrderIds(){try{const value=JSON.parse(localStorage.getItem(hiddenCompletedOrdersKey())||"[]");return new Set(Array.isArray(value)?value:[])}catch(e){return new Set()}}
function setCompletedOrderHidden(orderId,hidden){const ids=getHiddenCompletedOrderIds();if(hidden)ids.add(orderId);else ids.delete(orderId);try{localStorage.setItem(hiddenCompletedOrdersKey(),JSON.stringify([...ids]))}catch(e){console.warn("Preferensi tampilan pesanan belum dapat disimpan",e)}}
function receiptText(ctx,text,x,y,maxWidth,lineHeight){
 const words=String(text??"").split(/\s+/);let line="",lines=[];
 for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=word}else line=test}
 if(line)lines.push(line);lines.forEach((part,index)=>ctx.fillText(part,x,y+index*lineHeight));return y+lines.length*lineHeight;
}
async function makeCustomerReceiptFile(order){
 const items=Array.isArray(order.items)?order.items:[],W=1240,H=1748,pad=88,right=W-pad;
 const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext("2d");
 const rounded=(x,y,w,h,r,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()};
 ctx.fillStyle="#F8F6EF";ctx.fillRect(0,0,W,H);ctx.fillStyle="#FCDE0C";ctx.fillRect(0,0,W,22);
 ctx.fillStyle="#191916";ctx.fillRect(0,22,W,294);
 try{
  const logo=new Image();logo.src="assets/brand/LOGO%20KUNING%20PAOYIN.png?v=20261203-10";
  await new Promise((resolve,reject)=>{logo.onload=resolve;logo.onerror=reject});
  const ratio=Math.min(360/logo.width,170/logo.height);ctx.drawImage(logo,(W-logo.width*ratio)/2,48,logo.width*ratio,logo.height*ratio);
 }catch(e){ctx.fillStyle="#FCDE0C";ctx.textAlign="center";ctx.font="bold 78px Arial";ctx.fillText("PAOYIN",W/2,170)}
 ctx.textAlign="center";ctx.fillStyle="#fff";ctx.font="bold 34px Arial";ctx.fillText("PAYMENT RECEIPT",W/2,266);
 ctx.fillStyle="#FCDE0C";ctx.fillRect(W/2-52,288,104,6);
 const orderCode=String(order.order_code||order.id||"-");let y=368;
 rounded(pad,y,W-pad*2,144,18,"#FFFFFF");
 ctx.textAlign="left";ctx.fillStyle="#888477";ctx.font="bold 21px Arial";ctx.fillText("ORDER NUMBER",pad+30,y+42);
 ctx.fillStyle="#191916";ctx.font="bold 38px Arial";ctx.fillText(orderCode,pad+30,y+91);
 rounded(right-190,y+28,154,54,27,"#FFF3A6");
 ctx.textAlign="center";ctx.fillStyle="#191916";ctx.font="bold 22px Arial";ctx.fillText("✓  LUNAS",right-113,y+63);
 y+=182;ctx.textAlign="left";ctx.fillStyle="#8B887F";ctx.font="21px Arial";ctx.fillText("TANGGAL PEMESANAN",pad,y);
 ctx.textAlign="right";ctx.fillStyle="#333";ctx.font="bold 23px Arial";
 ctx.fillText(new Date(order.created_at||Date.now()).toLocaleString("id-ID",{timeZone:"Asia/Jakarta",dateStyle:"medium",timeStyle:"short"}),right,y);
 y+=58;
 if(order.customer_name){ctx.textAlign="left";ctx.fillStyle="#8B887F";ctx.font="21px Arial";ctx.fillText("NAMA CUSTOMER",pad,y);ctx.textAlign="right";ctx.fillStyle="#333";ctx.font="bold 23px Arial";ctx.fillText(String(order.customer_name).slice(0,34),right,y);y+=54}
 ctx.textAlign="left";ctx.fillStyle="#191916";ctx.font="bold 30px Arial";ctx.fillText("RINCIAN PESANAN",pad,y+12);
 ctx.fillStyle="#FCDE0C";ctx.fillRect(pad,y+34,W-pad*2,5);y+=82;
 const listBottom=1240,rowH=Math.max(24,Math.min(86,(listBottom-y)/Math.max(items.length,1)));
 const nameFont=rowH<38?16:items.length>10?21:27,subFont=items.length>10?16:20;
 for(const item of items){
  const qty=Number(item.quantity??item.qty??1),price=Number(item.price??item.unitPrice??0);
  const option=String(item.variantLabel||Object.entries(item.options||{}).map(([k,v])=>k+": "+v).join(" · "));const itemCategory=getOrderItemCategory(item);
  let name=String(item.name||"Menu");ctx.textAlign="left";ctx.fillStyle="#25241F";ctx.font="bold "+nameFont+"px Arial";
  while(ctx.measureText(name).width>right-pad-250&&name.length>7)name=name.slice(0,-2)+"…";
  const baseY=y+Math.min(32,rowH*.48);ctx.fillText(name+"  ×"+qty,pad,baseY);
  ctx.textAlign="right";ctx.font="bold "+nameFont+"px Arial";ctx.fillText(money(price*qty),right,baseY);
  if(rowH>=48){ctx.textAlign="left";ctx.fillStyle="#8B887F";ctx.font=subFont+"px Arial";ctx.fillText(itemCategory.slice(0,42),pad+3,y+Math.min(56,rowH-6))}if(option&&rowH>=76){ctx.textAlign="left";ctx.fillStyle="#888477";ctx.font=subFont+"px Arial";ctx.fillText(option.slice(0,62),pad+3,y+Math.min(78,rowH-7))}
  ctx.fillStyle="#E9E5D9";ctx.fillRect(pad,y+rowH-2,W-pad*2,2);y+=rowH;
 }
 if(!items.length){ctx.textAlign="left";ctx.fillStyle="#777";ctx.font="24px Arial";ctx.fillText("Detail pesanan tidak tersedia",pad,y+30)}
 const totalY=1282;rounded(pad,totalY,W-pad*2,220,20,"#191916");ctx.fillStyle="#FCDE0C";ctx.fillRect(pad,totalY,12,220);
 ctx.textAlign="left";ctx.fillStyle="#D8D5CB";ctx.font="bold 23px Arial";ctx.fillText("TOTAL PEMBAYARAN",pad+38,totalY+66);
 ctx.textAlign="right";ctx.fillStyle="#FCDE0C";ctx.font="bold 58px Arial";ctx.fillText(money(order.total),right-34,totalY+137);
 ctx.textAlign="left";ctx.fillStyle="#fff";ctx.font="22px Arial";ctx.fillText("Metode: "+String(order.payment_method||"Pembayaran terkonfirmasi"),pad+38,totalY+184);
 ctx.textAlign="center";ctx.fillStyle="#77736A";ctx.font="22px Arial";ctx.fillText("Simpan nota ini sebagai bukti pembayaran.",W/2,1590);
 ctx.fillStyle="#191916";ctx.fillRect(0,1640,W,108);ctx.fillStyle="#FCDE0C";ctx.font="bold 30px Arial";ctx.fillText("TERIMA KASIH",W/2,1690);
 ctx.fillStyle="#fff";ctx.font="20px Arial";ctx.fillText("Sudah menjadi bagian dari PAOYIN.",W/2,1722);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error("Gagal membuat gambar nota.")),"image/jpeg",0.96));
 return new File([blob],"Nota-PAOYIN-"+orderCode+".jpg",{type:"image/jpeg"});
}
async function downloadCustomerReceipt(orderId){
 const order=customerOrderCache.get(orderId);if(!order)return alert("Data nota tidak ditemukan. Muat ulang riwayat pesanan.");
 try{const file=await makeCustomerReceiptFile(order),url=URL.createObjectURL(file),link=document.createElement("a");link.href=url;link.download=file.name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}catch(err){alert(err.message||"Nota belum berhasil dibuat.")}
}
async function shareCustomerReceipt(orderId){
 const order=customerOrderCache.get(orderId);if(!order)return alert("Data nota tidak ditemukan. Muat ulang riwayat pesanan.");
 try{const file=await makeCustomerReceiptFile(order);
  if(navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:"Nota PAOYIN "+(order.order_code||""),text:"Terima kasih sudah memesan di PAOYIN!"});return}
  const url=URL.createObjectURL(file),link=document.createElement("a");link.href=url;link.download=file.name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  const waRaw=String(publicPaymentInfo.whatsapp||"").replace(/\D/g,"");const wa=waRaw.startsWith("0")?"62"+waRaw.slice(1):waRaw;window.open("https://wa.me/"+wa+"?text="+encodeURIComponent("Nota pesanan PAOYIN "+(order.order_code||"")+". Silakan lampirkan JPG yang baru diunduh."),"_blank","noopener");
  alert("JPG sudah diunduh. Lampirkan gambar tersebut di WhatsApp.");
 }catch(err){if(err.name!=="AbortError")alert(err.message||"Nota belum berhasil dibagikan.")}
}
function renderOrderTimeline(order){if(order.status==="Dibatalkan")return '<div class="order-timeline-cancelled">Pesanan ini dibatalkan.</div>';const delivery=order.fulfillment==="delivery",deliveryStep=["Mencari driver","Driver ditemukan"].includes(order.status)?"Menyiapkan pengantaran":"Dalam perjalanan",received=!!order.customer_received_at,steps=["Pesanan diterima","Dikonfirmasi","Disiapkan",delivery?deliveryStep:order.fulfillment==="dine_in"?"Siap disajikan":"Siap diambil","Konfirmasi penerimaan","Selesai"];const index=order.status==="Baru"?0:order.status==="Dikonfirmasi"?1:order.status==="Disiapkan"?2:["Siap diambil","Mencari driver","Driver ditemukan","Dalam perjalanan"].includes(order.status)?3:order.status==="Selesai"?(received?5:4):0;return '<ol class="order-timeline" aria-label="Tahapan pesanan">'+steps.map((label,i)=>'<li class="'+(i<index?'is-done':i===index?'is-current':'')+'"><span class="order-timeline-dot">'+(i<index?'✓':String(i+1))+'</span><span class="order-timeline-label">'+label+'</span></li>').join("")+'</ol>'}
async function loadCustomerOrders(){
 const host=$("#customer-orders");if(!host)return;
 if(!currentUser){host.innerHTML='<p class="account-muted">Silakan masuk melalui tombol profil di header (Alamatku) untuk melihat riwayat pesananmu. Tidak perlu login ulang dari halaman Pesanan Saya.</p>';return}
 host.innerHTML='<p class="account-muted">Memuat pesanan…</p>';
 // Kategori produk berasal dari katalog publik. Pastikan katalog selesai dimuat sebelum mencocokkan product_id pada riwayat pesanan.
 if(!products.length)await loadMenu();
 const {data,error}=await client.from("paoyin_online_orders").select("*").eq("customer_user_id",currentUser.id).order("created_at",{ascending:false}).limit(1000);
 if(error){host.innerHTML='<p class="account-error">Pesanan belum dapat dimuat. Coba lagi sebentar.</p>';console.error(error);return}
 customerOrderCache=new Map(data.map(order=>[order.id,order]));
 if(!data?.length){host.innerHTML='<p class="account-muted">Belum ada pesanan. Yuk pilih menu favoritmu!</p>';return}
 const {data:reviews,error:reviewError}=await client.from("paoyin_customer_reviews").select("order_id,status").eq("customer_user_id",currentUser.id).in("order_id",data.map(o=>o.id));
 if(reviewError)console.warn("Status ulasan belum dapat dimuat",reviewError);
 const reviewed=new Map((reviews||[]).map(r=>[r.order_id,r.status]));
 const pendingReviewCount=data.filter(o=>o.status==="Selesai"&&o.payment_status==="Lunas"&&!!o.customer_received_at&&!reviewed.has(o.id)).length;
 const hiddenIds=getHiddenCompletedOrderIds(),hiddenOrders=data.filter(o=>o.status==="Selesai"&&!!o.customer_received_at&&hiddenIds.has(o.id)),visibleOrders=data.filter(o=>!(o.status==="Selesai"&&!!o.customer_received_at&&hiddenIds.has(o.id)));
 const activeOrder=data.find(o=>o.status!=="Dibatalkan"&&!(o.status==="Selesai"&&o.customer_received_at)),summaryOrder=activeOrder;
 const activeSummary=summaryOrder?(()=>{
  const label=activeOrder?"PESANAN AKTIF":"PESANAN TERAKHIR";
  const message=({"Baru":"Pesananmu sudah diterima PAOYIN.","Dikonfirmasi":"Pesananmu sudah dikonfirmasi oleh kedai.","Disiapkan":"Pesananmu sedang disiapkan oleh tim PAOYIN.","Mencari driver":"Pesananmu siap dan PAOYIN sedang mencari pengantar.","Driver ditemukan":"Pengantar sudah ditemukan untuk pesananmu.","Dalam perjalanan":"Pesananmu sedang dalam perjalanan.","Siap diambil":"Pesananmu siap diambil di PAOYIN.","Selesai":"Pesananmu sudah siap. Setelah diterima dan diperiksa, tekan tombol Pesanan Diterima.","Dibatalkan":"Pesanan terakhir ini sudah dibatalkan."}[summaryOrder.status]||"Status pesananmu akan diperbarui oleh PAOYIN.");
  return '<section class="customer-active-order" aria-label="Status pesanan"><div class="customer-active-top"><span>PANTAU PESANAN</span><span class="customer-active-live"><i></i> '+label+'</span></div><div class="customer-active-code">'+escapeHtml(summaryOrder.order_code)+'</div><div class="customer-active-status">'+escapeHtml(summaryOrder.status)+'</div><p>'+escapeHtml(message)+'</p>'+renderOrderTimeline(summaryOrder)+'<small>'+new Date(summaryOrder.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+'</small></section>';
 })():"";
 const renderOrder=(order,isHidden=false)=>{
  const receiptActions=order.payment_status==="Lunas"?'<div class="customer-receipt-actions"><button type="button" data-download-receipt="'+escapeHtml(order.id)+'" aria-label="Unduh nota" title="Unduh nota"><svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v3h14v-3"/></svg></button><button type="button" data-share-receipt="'+escapeHtml(order.id)+'" aria-label="Bagikan lewat WhatsApp" title="Bagikan lewat WhatsApp"><svg class="whatsapp-share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20.1 3.9A11.4 11.4 0 0 0 2.2 17.6L.8 23.2l5.7-1.5A11.4 11.4 0 0 0 20.1 3.9Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.1 7.5c-.3-.7-.7-.7-1-.7h-.8c-.3 0-.8.1-1.1.5-.4.4-1.4 1.4-1.4 3.3s1.4 3.8 1.6 4.1c.2.3 2.7 4.3 6.6 5.8 3.3 1.3 4 .9 4.7.8.7-.1 2.3-.9 2.6-1.8.3-.9.3-1.6.2-1.8-.1-.2-.4-.3-.8-.5l-2.4-1.2c-.3-.1-.6-.2-.8.2-.2.3-.9 1.2-1.1 1.4-.2.2-.4.3-.8.1-.4-.2-1.6-.6-3-1.9-1.1-1-1.9-2.2-2.1-2.6-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.6.1-.2 0-.5 0-.7Z" fill="currentColor" transform="translate(2 0) scale(.82)"/></svg></button></div>':"";
  const canCancel=["Baru","Dikonfirmasi","Disiapkan"].includes(order.status)&&!order.cancel_requested_at;
  const cancellation=order.status==="Dibatalkan"?'<p class="customer-cancel-note">Pesanan ini sudah dibatalkan.</p>':order.cancel_requested_at?'<p class="customer-cancel-note">Permintaan pembatalan sedang ditinjau PAOYIN.</p>':canCancel?'<button class="customer-cancel-button" type="button" data-cancel-order="'+escapeHtml(order.id)+'" data-cancel-status="'+escapeHtml(order.status)+'">Batalkan Pesanan</button>':"";
  const canDelete=order.status==="Dibatalkan"&&["Belum dibayar","Dikembalikan"].includes(order.payment_status);
  const deletion=canDelete?'<button class="customer-delete-button" type="button" data-delete-order="'+escapeHtml(order.id)+'" aria-label="Hapus Pesanan" title="Hapus Pesanan"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button>':"";
  const refund=order.status==="Dibatalkan"&&order.payment_status==="Lunas"?'<p class="customer-cancel-note">Pembayaran sudah diterima. Hubungi PAOYIN untuk pengembalian dana.</p>':"";
  const reviewStatus=reviewed.get(order.id);
  const receiveAction=order.status==="Selesai"&&order.payment_status==="Lunas"&&!order.customer_received_at?'<section class="customer-received-panel"><span class="customer-review-eyebrow">PESANAN SELESAI</span><b>Pesananmu sudah selesai!</b><p>Pastikan menu dan jumlahnya sudah sesuai. Setelah diterima, yuk <strong>beri ulasan untuk PAOYIN</strong> dan dapatkan poin dari pesananmu.</p><button class="customer-received-button" type="button" data-confirm-received="'+escapeHtml(order.id)+'">Konfirmasi Pesanan Diterima</button></section>':"";
  const reviewAction=order.status==="Selesai"&&order.payment_status==="Lunas"&&order.customer_received_at?(reviewStatus?'<p class="customer-review-status">'+(reviewStatus==="approved"?"Terima kasih! Ulasanmu sudah ditampilkan.":"Ulasan sudah dikirim dan menunggu pemeriksaan PAOYIN.")+'</p>':'<button class="customer-review-button" type="button" data-review-order="'+escapeHtml(order.id)+'">Beri Ulasan</button>'):"";
  const visibility=order.status==="Selesai"&&order.customer_received_at?(isHidden?'<button class="customer-hide-order-button" type="button" data-restore-completed-order="'+escapeHtml(order.id)+'">Tampilkan kembali</button>':'<button class="customer-hide-order-button" type="button" data-hide-completed-order="'+escapeHtml(order.id)+'">Sembunyikan</button>'):"";
  const itemList=Array.isArray(order.items)?order.items.map(item=>'<div class="customer-order-item"><div><small class="customer-order-item-category">'+escapeHtml(getOrderItemCategory(item))+'</small><b>'+escapeHtml(item.name||"Menu PAOYIN")+'</b>'+(item.options&&Object.keys(item.options).length?'<small>'+escapeHtml(Object.entries(item.options).map(([key,value])=>key+": "+value).join(" · "))+'</small>':"")+'</div><span>× '+Number(item.quantity||1)+'</span><strong>'+money(item.line_total??(Number(item.price||0)*Number(item.quantity||1)))+'</strong></div>').join(""):'';
  const itemsMarkup=itemList?'<section class="customer-order-items"><b class="customer-order-items-title">Rincian Pesanan</b>'+itemList+'</section>':"";
  return '<details class="customer-order"><summary class="customer-order-summary"><div class="customer-order-summary-main"><b>'+escapeHtml(order.order_code)+'</b><small>'+new Date(order.created_at).toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})+' · '+(order.fulfillment==="delivery"?"Pesan antar":order.fulfillment==="dine_in"?"Nikmati di Tempat":"Ambil di kedai")+'</small></div><div class="customer-order-summary-side"><span>'+escapeHtml(order.status==="Selesai"&&!order.customer_received_at?"Menunggu konfirmasi":order.status)+'</span><strong>'+money(order.total)+'</strong></div><i class="customer-order-chevron" aria-hidden="true"></i></summary><div class="customer-order-details"><p class="customer-order-payment">'+escapeHtml(order.payment_status==="Lunas"?"Pembayaran terverifikasi":order.payment_status==="Menunggu verifikasi"?"Menunggu verifikasi pembayaran":"Menunggu pembayaran")+'</p>'+itemsMarkup+ '<small class="customer-order-full-date">'+new Date(order.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+'</small>'+cancellation+deletion+refund+receiptActions+receiveAction+reviewAction+visibility+(order.fulfillment==="delivery"&&(order.driver_service||order.driver_name||order.delivery_eta||order.delivery_note)?'<div class="customer-order-delivery"><b>Info pengantaran</b><p>'+[order.driver_service,order.driver_name].filter(Boolean).map(escapeHtml).join(" · ")+'</p>'+(order.delivery_eta?'<p>Estimasi tiba: '+escapeHtml(order.delivery_eta)+'</p>':"")+(order.delivery_note?'<p>'+escapeHtml(order.delivery_note)+'</p>':"")+(order.driver_phone?'<a href="tel:'+escapeHtml(order.driver_phone)+'">Hubungi pengantar</a>':"")+'</div>':"")+'</div></details>';
 };
 const history=visibleOrders.length?'<div class="customer-orders-list">'+visibleOrders.map(o=>renderOrder(o,false)).join("")+'</div>':'<p class="account-muted">Tidak ada pesanan yang ditampilkan.</p>';
 const hiddenSection=hiddenOrders.length?'<details class="customer-hidden-orders"><summary>Pesanan selesai disembunyikan ('+hiddenOrders.length+')</summary><div class="customer-hidden-orders-head"><small>Pesanan ini disimpan di sini dan bisa ditampilkan kembali kapan saja. Riwayat transaksi PAOYIN tetap tersimpan.</small></div><div class="customer-orders-list">'+hiddenOrders.map(o=>renderOrder(o,true)).join("")+'</div></details>':"";
 const reviewReminder=pendingReviewCount?'<aside class="customer-review-reminder" role="status"><strong>Masih bisa mengulas pesananmu</strong><p>Ada '+pendingReviewCount+' pesanan selesai yang belum kamu ulas. Buka riwayat pesanan dan tekan “Beri Ulasan” kapan saja. Pesanan yang disembunyikan tetap bisa diulas dari bagian Pesanan selesai disembunyikan.</p></aside>':"";
 host.innerHTML=activeSummary+reviewReminder+history+hiddenSection;
 const autoReviewOrder=data.find(o=>o.status==="Selesai"&&o.payment_status==="Lunas"&&!!o.customer_received_at&&!reviewed.has(o.id)&&!localStorage.getItem("paoyin_review_prompted_"+currentUser.id+"_"+o.id));
 if(autoReviewOrder){localStorage.setItem("paoyin_review_prompted_"+currentUser.id+"_"+autoReviewOrder.id,"1");setTimeout(()=>{const dialog=$("#review-dialog");if(dialog&&!dialog.open)openReviewDialog(autoReviewOrder.id)},350)}
}
async function confirmCustomerOrderReceived(orderId){
 if(!currentUser)return;
 if(!window.confirm("Konfirmasi bahwa pesanan sudah kamu terima dan isinya sesuai?"))return;
 const button=document.querySelector('[data-confirm-received="'+CSS.escape(orderId)+'"]');if(button){button.disabled=true;button.textContent="Menyimpan…"}
 try{const {data,error}=await client.rpc("paoyin_confirm_order_received",{p_order_id:orderId});if(error)throw error;if(data!==true)throw new Error("Pesanan belum dapat dikonfirmasi. Periksa status pesanan lalu muat ulang.");await loadCustomerOrders();}
 catch(error){if(button){button.disabled=false;button.textContent="Pesanan Diterima"}alert("Konfirmasi belum berhasil: "+(error.message||"Silakan coba lagi."))}
}
async function openReviewDialog(orderId){
 if(!currentUser){$("#account-dialog").showModal();return}
 const form=$("#review-form"),select=form.elements.namedItem("order_id"),trigger=$("#reviews-write-button");
 if(trigger){trigger.disabled=true;trigger.textContent="Memuat pesanan…"}
 $("#review-error").textContent="";
 try{
  const {data:orders,error}=await client.from("paoyin_online_orders").select("id,order_code,created_at,status,payment_status,customer_received_at,fulfillment").eq("customer_user_id",currentUser.id).order("created_at",{ascending:false}).limit(1000);
  if(error)throw error;
  const eligible=(orders||[]).filter(o=>o.status==="Selesai"&&o.payment_status==="Lunas"&&!!o.customer_received_at);
  if(!eligible.length){alert("Formulir ulasan tersedia setelah pesanan online selesai, lunas, dan kamu konfirmasi sudah menerimanya.");return}
  const {data:reviews,error:reviewError}=await client.from("paoyin_customer_reviews").select("order_id").eq("customer_user_id",currentUser.id).in("order_id",eligible.map(o=>o.id));
  if(reviewError)throw reviewError;
  const reviewed=new Set((reviews||[]).map(r=>String(r.order_id)));
  const available=eligible.filter(o=>!reviewed.has(String(o.id)));
  if(orderId&&!available.some(o=>String(o.id)===String(orderId))){alert("Pesanan ini sudah pernah diulas atau belum memenuhi syarat ulasan.");return}
  if(!available.length){alert("Semua pesanan online yang memenuhi syarat sudah kamu ulas. Terima kasih, Paople!");return}
  form.reset();
  select.innerHTML='<option value="">Pilih pesanan yang ingin diulas</option>'+available.map(o=>'<option value="'+escapeHtml(o.id)+'">'+escapeHtml(o.order_code||"Pesanan PAOYIN")+' · '+new Date(o.created_at).toLocaleDateString("id-ID",{timeZone:"Asia/Jakarta"})+' · '+(o.fulfillment==="delivery"?"Pesan antar":o.fulfillment==="dine_in"?"Nikmati di Tempat":"Ambil di kedai")+'</option>').join("");
  if(orderId)select.value=String(orderId);
  const meta=currentUser.user_metadata||{};form.elements.namedItem("display_name").value=meta.full_name||meta.name||"";
  $("#review-dialog").showModal();
 }catch(error){alert("Daftar pesanan belum dapat dimuat: "+(error.message||"Coba lagi."))}
 finally{if(trigger){trigger.disabled=false;trigger.innerHTML='Tulis Ulasan <span aria-hidden="true">→</span>'}}
}
$("#reviews-write-button")?.addEventListener("click",()=>openReviewDialog());
$("#review-close")?.addEventListener("click",()=>$("#review-dialog").close());
$("#review-form")?.addEventListener("submit",async e=>{e.preventDefault();if(!currentUser)return;const form=e.currentTarget,button=form.querySelector('[type="submit"]'),data=new FormData(form);button.disabled=true;button.textContent="Mengirim…";$("#review-error").textContent="";const payload={order_id:String(data.get("order_id")),customer_user_id:currentUser.id,rating:Number(data.get("rating")),comment:String(data.get("comment")||"").trim(),display_name:String(data.get("display_name")||"").trim()||"Paople PAOYIN"};try{const {error}=await client.from("paoyin_customer_reviews").insert(payload);if(error)throw error;$("#review-dialog").close();await loadCustomerOrders();await loadCustomerPoints();alert("Terima kasih! Ulasanmu sudah dikirim. Poin sesuai jumlah bintang sudah ditambahkan ke Poin Saya.")}catch(err){$("#review-error").textContent=err.code==="23505"?"Pesanan ini sudah pernah diberi ulasan.":err.message||"Ulasan belum berhasil dikirim."}finally{button.disabled=false;button.textContent="Kirim Ulasan"}});
async function loadPublicReviews(){const host=$("#reviews-grid"),summary=$("#reviews-summary");if(!host)return;try{const {data,error}=await client.from("paoyin_customer_reviews").select("rating,comment,display_name,created_at").eq("status","approved").order("created_at",{ascending:false}).limit(1000);if(error)throw error;const rows=data||[],ratings=rows.map(r=>Number(r.rating)).filter(n=>n>=1&&n<=5),average=ratings.length?ratings.reduce((sum,n)=>sum+n,0)/ratings.length:0;if(summary){summary.innerHTML=ratings.length?'<div class="reviews-score"><strong>'+average.toFixed(1).replace(".",",")+'</strong><div><div class="reviews-score-stars" aria-label="Rata-rata '+average.toFixed(1)+' dari 5">'+("★".repeat(Math.round(average)))+("☆".repeat(5-Math.round(average)))+'</div><small>Rata-rata dari '+ratings.length+' ulasan Paople</small></div></div>':'';summary.hidden=!ratings.length}host.innerHTML=rows.length?rows.slice(0,9).map(r=>'<article class="review-card"><div class="review-stars" aria-label="Rating '+Number(r.rating)+' dari 5">'+("★".repeat(Number(r.rating)))+("☆".repeat(5-Number(r.rating)))+'</div><blockquote>“'+escapeHtml(r.comment)+'”</blockquote><strong>'+escapeHtml(r.display_name||"Paople PAOYIN")+'</strong><small>ULASAN Paople PAOYIN</small></article>').join(""):'<div class="empty-menu">Belum ada ulasan yang ditampilkan. Jadilah salah satu yang pertama berbagi pengalaman!</div>'}catch(err){if(summary)summary.hidden=true;host.innerHTML='<div class="empty-menu">Ulasan belum dapat dimuat saat ini.</div>';console.warn("Ulasan PAOYIN gagal dimuat",err)}}
async function cancelCustomerOrder(orderId,status){
 if(!currentUser)return;
 const reason=window.prompt("Alasan pembatalan (opsional):","");if(reason===null)return;
 if(reason.length>300){alert("Alasan maksimal 300 karakter.");return}
 const direct=status==="Baru";
 const message=direct?"Pesanan berstatus Baru akan langsung dibatalkan. Lanjutkan?":"Permintaan pembatalan akan dikirim ke PAOYIN untuk disetujui. Lanjutkan?";
 if(!window.confirm(message))return;
 const now=new Date().toISOString();
 const patch={cancel_requested_at:now,cancel_reason:reason.trim()||null,updated_at:now};
 if(direct)patch.status="Dibatalkan";
 const {data,error}=await client.from("paoyin_online_orders").update(patch).eq("id",orderId).eq("customer_user_id",currentUser.id).eq("status",status).is("cancel_requested_at",null).select("id").maybeSingle();
 if(error){alert("Pembatalan belum berhasil: "+error.message);return}
 if(!data){alert("Status pesanan sudah berubah. Muat ulang Pesanan Saya.");await loadCustomerOrders();return}
 await loadCustomerOrders();
 if(direct)alert("Pesanan berhasil dibatalkan.");
 else alert("Permintaan pembatalan sudah dikirim ke PAOYIN.");
}
async function deleteCancelledCustomerOrder(orderId){
 if(!currentUser)return;
 if(!window.confirm("Hapus pesanan yang dibatalkan ini secara permanen? Data pesanan tidak bisa dikembalikan."))return;
 const {data,error}=await client.from("paoyin_online_orders").delete().eq("id",orderId).eq("customer_user_id",currentUser.id).eq("status","Dibatalkan").in("payment_status",["Belum dibayar","Dikembalikan"]).is("recorded_sale_id",null).select("id").maybeSingle();
 if(error){alert("Pesanan belum berhasil dihapus: "+error.message);return}
 if(!data){alert("Pesanan tidak bisa dihapus. Pastikan statusnya Dibatalkan dan belum ada pembayaran yang diverifikasi.");await loadCustomerOrders();return}
 await loadCustomerOrders();
}
async function loadBuy2Promo(){
 try{const {data,error}=await client.from("paoyin_buy2_promo").select("*").eq("id",1).maybeSingle();if(error)throw error;buy2PromoState=data||null;renderCart();renderCustomerVouchers()}
 catch(error){console.warn("Voucher Beli 2 belum dapat dimuat",error)}
}
function promoDateIsLive(promo){
 if(!promo?.enabled||!promo?.launched_at||promo?.stopped_at)return false;
 const today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Jakarta"});
 return !!promo.start_date&&!!promo.end_date&&today>=promo.start_date&&today<=promo.end_date;
}
function renderCustomerVouchers(){
 const host=$("#customer-vouchers");if(!host)return;
 if(!currentUser){host.innerHTML='<p class="account-muted">Masuk dengan Google untuk melihat voucher yang tersimpan di akunmu.</p>';return}
 const cards=[];
 if(voucherState?.status){
  const used=voucherState.status==="used";
  const status=used?"Sudah digunakan":voucherState.status==="available"?"Tersedia":"Tidak tersedia";
  cards.push('<article class="customer-voucher-card"><div class="customer-voucher-head"><b>🎁 '+escapeHtml(voucherState.promo_name||"Voucher PAOYIN")+'</b><span class="'+(used?"is-used":"is-available")+'">'+status+'</span></div><p>Beli minimal '+(Number(voucherState.min_items)||3)+' item berbayar, dapatkan 1 '+escapeHtml(voucherState.reward_product_name||"menu pilihan")+' gratis.</p>'+(voucherState.end_date?'<small>Berlaku sampai '+new Date(voucherState.end_date+"T00:00:00+07:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})+'</small>':"")+'</article>');
 }
 if(buy2PromoState&&promoDateIsLive({...buy2PromoState,enabled:!!buy2PromoState.launched_at})){
  cards.push('<article class="customer-voucher-card"><div class="customer-voucher-head"><b>🎟️ '+escapeHtml(buy2PromoState.promo_name||"Promo PAOYIN")+'</b><span class="is-available">Promo aktif</span></div><p>Diskon khusus untuk menu pilihan promo. Pilih voucher ini di keranjang saat memenuhi syarat.</p>'+(buy2PromoState.end_date?'<small>Berlaku sampai '+new Date(buy2PromoState.end_date+"T00:00:00+07:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})+'</small>':"")+'</article>');
 }
 memberVoucherList.forEach(v=>{const expired=v.status==='expired'||new Date(v.expires_at).getTime()<Date.now(),used=v.status==='used',status=used?'Sudah digunakan':expired?'Kedaluwarsa':'Tersedia';cards.push('<article class="customer-voucher-card"><div class="customer-voucher-head"><b>🏅 Voucher Member '+escapeHtml(v.tier_name)+'</b><span class="'+(used||expired?'is-used':'is-available')+'">'+status+'</span></div><p>Potongan langsung '+money(v.discount_amount)+' dari total belanja.</p><p><b>Kode: '+escapeHtml(v.voucher_code)+'</b></p><small>Berlaku sampai '+new Date(v.expires_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'</small></article>')});
  pointVoucherList.forEach(v=>{const expired=v.status==='expired'||new Date(v.expires_at).getTime()<Date.now(),used=v.status==='used',status=used?'Sudah digunakan':expired?'Kedaluwarsa':'Tersedia';cards.push('<article class="customer-voucher-card"><div class="customer-voucher-head"><b>🎁 '+escapeHtml(v.reward_snapshot?.name||'Hadiah PAOYIN Poin')+'</b><span class="'+(used||expired?'is-used':'is-available')+'">'+status+'</span></div><p>'+escapeHtml(pointRewardSummary(v.reward_snapshot))+'</p><p><b>Kode: '+escapeHtml(v.voucher_code)+'</b></p><small>Berlaku sampai '+new Date(v.expires_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'</small></article>')});
 host.innerHTML=cards.length?cards.join(""):'<p class="account-muted">Belum ada voucher untuk akunmu saat ini.</p>';
}

async function loadMemberTierRewards(){
 if(!currentUser)return;
 try{const {error:syncError}=await client.rpc("paoyin_sync_member_tier_rewards");if(syncError)throw syncError;const {data,error}=await client.from("paoyin_member_tier_vouchers").select("voucher_code,tier_name,discount_amount,status,created_at,expires_at,used_at").eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(12);if(error)throw error;memberVoucherList=data||[];if(selectedMemberVoucherCode&&!memberVoucherList.some(v=>v.voucher_code===selectedMemberVoucherCode&&v.status==="available"&&new Date(v.expires_at).getTime()>Date.now()))selectedMemberVoucherCode="";renderCart();renderCustomerVouchers()}catch(error){console.warn("Voucher member belum dapat dimuat",error)}
}
async function loadCustomerPointVouchers(){
 if(!currentUser)return;
 const {data,error}=await client.from('paoyin_point_redemptions').select('voucher_code,reward_snapshot,points_spent,status,created_at,expires_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(20);
 if(error){console.warn('Voucher hasil penukaran poin belum dapat dimuat',error);return}
 pointVoucherList=data||[];renderCustomerVouchers();
 const cards=(data||[]).map(v=>{
  const expired=v.status==='expired'||new Date(v.expires_at).getTime()<Date.now(),used=v.status==='used';
  const status=used?'Sudah digunakan':expired?'Kedaluwarsa':'Tersedia';
  return '<article class="customer-voucher-card"><div class="customer-voucher-head"><b>🎁 '+escapeHtml(v.reward_snapshot?.name||'Hadiah PAOYIN')+'</b><span class="'+(used||expired?'is-used':'is-available')+'">'+status+'</span></div><p>'+((v.reward_snapshot?.menu_items||[]).map(x=>escapeHtml(x.name)).join(' + '))+'</p><p><b>Kode: '+escapeHtml(v.voucher_code)+'</b></p><small>Berlaku sampai '+new Date(v.expires_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})+'</small></article>';
 }).join('');
 // Voucher poin dirender bersama voucher lain oleh renderCustomerVouchers().
}

async function waitForCustomerLoadingScreen(){
 const splash=document.querySelector("#paoyin-customer-loading");
 if(!splash||splash.classList.contains("is-hidden"))return;
 await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{
   if(splash.classList.contains("is-hidden")){observer.disconnect();resolve()}
  });
  observer.observe(splash,{attributes:true,attributeFilter:["class"]});
  setTimeout(()=>{observer.disconnect();resolve()},11000);
 });
}
async function loadWelcomeVoucher(showPopup=true){
 try{
  const {data:promo,error:promoError}=await client.from("paoyin_promo_settings").select("*").eq("id",1).maybeSingle();
  if(promoError)throw promoError;
  if(currentUser){
   const {data,error}=await client.rpc("paoyin_claim_welcome_voucher");
   if(error)throw error;
   voucherState=data||null;
   if(voucherState&&promo) voucherState={...voucherState,promo_name:promo.promo_name||"",reward_product_name:promo.reward_product_name||voucherState.reward_product_name};
  }
  renderCart();renderCustomerVouchers();
  if(showPopup&&!promoPopupDismissed&&promoDateIsLive(promo)&&String(promo.promo_name||"").trim()){
   const dialog=$("#voucher-dialog"),heading=$("#voucher-dialog h2"),detail=$("#voucher-dialog p");
   if(heading)heading.textContent=promo.promo_name;
   if(detail){
    const start=promo.start_date?new Date(promo.start_date+"T00:00:00+07:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"";
    const end=promo.end_date?new Date(promo.end_date+"T00:00:00+07:00").toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}):"";
    detail.textContent=(currentUser?"Voucher promo ini tersimpan di akunmu. ":"Masuk dengan Google agar voucher dapat tersimpan di akunmu. ")+"Belanja minimal "+(promo.min_items||3)+" item berbayar dan dapatkan 1 "+(promo.reward_product_name||"menu pilihan PAOYIN")+" gratis. Berlaku "+start+" sampai "+end+".";
   }
   await waitForCustomerLoadingScreen();
   if(dialog&&!dialog.open)dialog.showModal();
  }
 }catch(error){console.warn("Voucher PAOYIN belum dapat dimuat",error)}
}

let customerPointBalance=0;
let customerMemberTier={name:'Okelah',total:0,next:null,remaining:100,progress:0};
async function loadCustomerMemberTier(){
 const badge=$('#account-member-tier'),profile=$('#account-member-status');
 if(!currentUser){customerMemberTier={name:'Okelah',total:0,next:null,remaining:100,progress:0};if(badge){badge.textContent='Okelah';badge.hidden=true}if(profile)profile.hidden=true;return}
 try{
  const [{data:setting,error:settingError},{data:transactions,error:transactionError}]=await Promise.all([client.from('paoyin_loyalty_programs').select('enabled,rules').eq('program_key','member_tiers').maybeSingle(),client.from('paoyin_point_transactions').select('points_delta,source').eq('user_id',currentUser.id)]);
  if(settingError)throw settingError;if(transactionError)throw transactionError;
  const levels=(setting?.enabled&&Array.isArray(setting.rules?.levels)?setting.rules.levels:[{name:'Okelah',min_points:0},{name:'Ciamik',min_points:100},{name:'Haujek',min_points:300}]).slice().sort((x,y)=>Number(x.min_points)-Number(y.min_points));
  const total=(transactions||[]).reduce((sum,row)=>{const delta=Number(row.points_delta)||0;if(row.source==='member_tier_upgrade')return sum;if(row.source==='refund')return sum+Math.min(0,delta);return sum+Math.max(0,delta)},0);
  let index=0;levels.forEach((level,i)=>{if(total>=Number(level.min_points||0))index=i});
  const current=levels[index]||{name:'Okelah',min_points:0},next=levels[index+1]||null,remaining=next?Math.max(0,Number(next.min_points)-total):0,span=next?Math.max(1,Number(next.min_points)-Number(current.min_points)):1;
  customerMemberTier={name:current.name,total,next:next?.name||null,remaining,progress:next?Math.max(0,Math.min(100,((total-Number(current.min_points))/span)*100)):100,index,level:current,levels};
  if(badge){badge.className='account-member-tier-chip tier-'+(index+1);badge.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8 5 4 4-7 4 7 5-4-2 12H5L3 8Z"/><path d="M6 17h12"/></svg><span>'+escapeHtml(current.name)+'</span>';badge.hidden=false}
  if(profile){profile.hidden=false;profile.className='account-member-status tier-'+(index+1);profile.innerHTML='<div class="account-member-card-top"><span class="account-member-emblem"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 8 5 4 4-7 4 7 5-4-2 12H5L3 8Z"/><path d="M6 17h12"/></svg></span><span class="account-member-tier-label">PAOYIN MEMBER</span><span class="account-member-level">LEVEL '+(index+1)+'</span></div><strong>'+escapeHtml(current.name)+'</strong><p>'+total.toLocaleString('id-ID')+' TOTAL POIN TERKUMPUL</p>'+(next?'<div class="account-member-progress"><span style="width:'+customerMemberTier.progress+'%"></span></div><small><b>'+remaining.toLocaleString('id-ID')+' poin lagi</b> menuju '+escapeHtml(next)+'</small>':'<div class="account-member-max"><b>TINGKAT TERTINGGI</b><span>Kamu sudah menjadi member paling istimewa!</span></div>')}
 }catch(error){console.warn('Status member belum dapat dimuat',error);if(profile)profile.hidden=true}
}
function openCustomerMemberCard(){
 if(!currentUser){$("#account-open")?.click();return}
 const dialog=$("#member-card-dialog"),host=$("#member-card-content");
 if(!dialog||!host)return;
 const tier=customerMemberTier||{},level=tier.level||{},rewards=level.rewards||{},name=savedCustomerProfile?.customer_name||currentUser.user_metadata?.full_name||currentUser.user_metadata?.name||"Member PAOYIN";
 const available=(memberVoucherList||[]).filter(v=>v.status==="available"&&new Date(v.expires_at).getTime()>Date.now());
 const fmt=n=>Number(n||0).toLocaleString("id-ID");
 const rewardItems=[];
 if(rewards.monthly_voucher_enabled&&Number(rewards.monthly_voucher)>0)rewardItems.push('<li><b>Voucher bulanan</b><span>'+money(rewards.monthly_voucher)+'</span></li>');
 if(Number(rewards.upgrade_points)>0)rewardItems.push('<li><b>Bonus naik tingkat</b><span>+'+fmt(rewards.upgrade_points)+' poin</span></li>');
 if(rewards.birthday_free_menu)rewardItems.push('<li><b>Hadiah ulang tahun</b><span>1 menu gratis</span></li>');
 if(rewards.exclusive_promo)rewardItems.push('<li><b>Promo eksklusif</b><span>Khusus member</span></li>');
 const voucherHtml=available.length?available.map(v=>'<article class="member-card-voucher"><div><b>'+escapeHtml(v.tier_name||"Voucher Member")+'</b><small>Kode: '+escapeHtml(v.voucher_code)+'</small></div><strong>'+money(v.discount_amount)+'</strong><small>Berlaku sampai '+new Date(v.expires_at).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"})+'</small></article>').join(""):'<p class="member-card-empty">Belum ada voucher member aktif. Voucher bulanan akan muncul di sini saat tersedia.</p>';
 const next=tier.next?'<div class="member-card-next"><div><span>PROGRESS TINGKAT BERIKUTNYA</span><b>'+fmt(tier.remaining)+' poin lagi menuju '+escapeHtml(tier.next)+'</b></div><div class="member-card-progress"><i style="width:'+Number(tier.progress||0)+'%"></i></div></div>':'<div class="member-card-next"><b>Kamu sudah mencapai tingkat tertinggi!</b></div>';
 host.innerHTML='<section class="member-card-hero tier-'+(Number(tier.index||0)+1)+'"><div class="member-card-kicker"><span>✦ PAOYIN MEMBER</span><span>LEVEL '+(Number(tier.index||0)+1)+'</span></div><small>MEMBER CARD</small><h2>'+escapeHtml(tier.name||"Okelah")+'</h2><p>'+escapeHtml(name)+'</p><div class="member-card-points"><strong>'+fmt(tier.total)+' </strong><span>POIN TERKUMPUL</span></div>'+next+'</section><section class="member-card-section"><h3>Hadiah di tingkat '+escapeHtml(tier.name||"Okelah")+'</h3>'+(rewardItems.length?'<ul class="member-card-rewards">'+rewardItems.join("")+'</ul>':'<p class="member-card-empty">Belum ada hadiah khusus yang diatur untuk tingkat ini.</p>')+'</section><section class="member-card-section"><div class="member-card-section-head"><h3>Voucher Member Saya</h3><span>'+available.length+' aktif</span></div>'+voucherHtml+'</section>';
 dialog.className="member-card-dialog tier-"+(Number(tier.index||0)+1);
 if(!dialog.open)dialog.showModal();
}
async function loadCustomerPoints(){
 const button=$('#header-points-balance');
 if(!currentUser){customerPointBalance=0;if(button)button.textContent='0';return}
 try{
  // Pastikan bonus naik tingkat sudah masuk ke saldo sebelum saldo dan riwayat dibaca.
  const {error: tierSyncError}=await client.rpc('paoyin_sync_member_tier_rewards');
  if(tierSyncError)console.warn('Sinkronisasi bonus tingkat member belum berhasil',tierSyncError);
  const [{data:wallet,error:walletError},{data:rewards,error:rewardError},{data:history,error:historyError},{data:redemptions,error:redemptionError}]=await Promise.all([
   client.from('paoyin_point_wallets').select('balance').eq('user_id',currentUser.id).maybeSingle(),
   client.from('paoyin_point_rewards').select('id,name,description,menu_items,points_cost,validity_days').eq('active',true).order('points_cost'),
   client.from('paoyin_point_transactions').select('points_delta,description,created_at').eq('user_id',currentUser.id).order('created_at',{ascending:false}).limit(20),
   client.from('paoyin_point_redemptions').select('reward_id').eq('user_id',currentUser.id).not('reward_id','is',null)
  ]);
  if(walletError)throw walletError;if(rewardError)throw rewardError;if(historyError)throw historyError;if(redemptionError)throw redemptionError;
  const redeemedRewardIds=new Set((redemptions||[]).map(x=>x.reward_id));
  customerPointBalance=Number(wallet?.balance||0);if(button)button.textContent=String(customerPointBalance);
  $('#point-dialog-balance').textContent=customerPointBalance.toLocaleString('id-ID')+' Poin';
  $('#point-rewards').innerHTML=(rewards||[]).map(r=>{const alreadyRedeemed=redeemedRewardIds.has(r.id);return '<article class="point-reward-card"><b>'+escapeHtml(r.name)+'</b><p>'+escapeHtml(r.description||'')+'</p><div class="point-reward-foot"><strong>'+Number(r.points_cost).toLocaleString('id-ID')+' poin</strong><button type="button" data-point-redeem="'+r.id+'" '+(alreadyRedeemed||customerPointBalance<Number(r.points_cost)?'disabled':'')+'>'+(alreadyRedeemed?'Sudah Ditukar':'Tukar Poin')+'</button></div><small class="account-muted">'+(alreadyRedeemed?'Hadiah ini hanya bisa ditukar satu kali.':'Voucher berlaku '+Number(r.validity_days)+' hari setelah ditukar')+'</small></article>'}).join('')||'<p class="account-muted">Belum ada voucher hadiah yang tersedia. Yuk, kumpulkan poinmu dulu!</p>';
  $('#point-history').innerHTML=(history||[]).map(x=>'<div class="point-history-row"><span>'+escapeHtml(x.description||'Aktivitas poin')+'<small>'+new Date(x.created_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})+'</small></span><b class="'+(x.points_delta>0?'is-plus':'is-minus')+'">'+(x.points_delta>0?'+':'')+Number(x.points_delta)+' poin</b></div>').join('')||'<p class="account-muted">Belum ada riwayat poin.</p>';
 }catch(error){console.warn('PAOYIN Poin belum dapat dimuat',error);$('#point-rewards').innerHTML='<p class="account-error">Poin belum dapat dimuat. Coba lagi nanti.</p>'}
}
async function redeemCustomerPoints(rewardId){
 if(!currentUser)return signInWithGoogle();
 const button=$('[data-point-redeem="'+rewardId+'"]');if(button){button.disabled=true;button.textContent='Memproses…'}
 const {data,error}=await client.rpc('paoyin_redeem_points',{p_reward_id:rewardId});
 if(error){if(button){button.disabled=false;button.textContent='Tukar Poin'}alert(error.message||'Penukaran poin gagal.');return}
 await loadCustomerPoints();await loadCustomerPointVouchers();
 alert('Berhasil ditukar! Kode voucher: '+data.voucher_code+'. Berlaku sampai '+new Date(data.expires_at).toLocaleDateString('id-ID')+'. Simpan kode ini untuk ditunjukkan ke kasir PAOYIN.');
}

async function initCustomerAuth(){
 const {data,error}=await client.auth.getSession();
 if(error)console.warn("Sesi Paople belum dapat dibaca",error);
 currentSession=data?.session||null;currentUser=currentSession?.user||null;
 renderAccount();
 loadPublicAnnouncements();
 if(currentUser){loadCustomerOrders();loadCustomerProfile();loadWelcomeVoucher(true);loadCustomerPoints();loadCustomerPointVouchers();loadMemberTierRewards()}else{loadWelcomeVoucher(true);loadCustomerPoints()}
 client.auth.onAuthStateChange((event,session)=>{
  currentSession=session||null;currentUser=session?.user||null;
  renderAccount();
  loadPublicAnnouncements();
  if(currentUser){loadCustomerOrders();loadCustomerProfile();loadWelcomeVoucher(event==="SIGNED_IN");loadCustomerPoints();loadCustomerPointVouchers();loadMemberTierRewards();if($("#account-dialog")?.open&&event==="SIGNED_IN")$("#account-dialog").close();if(event==="SIGNED_IN")window.setTimeout(scheduleCustomerPushPrompt,700)}else if(event==="SIGNED_OUT"){memberVoucherList=[];selectedMemberVoucherCode="";renderCart();loadCustomerPoints();loadCustomerOrders()}
 });
}
async function signInWithGoogle(){
 $("#google-login").disabled=true;$("#google-login").textContent="Menghubungkan…";
 $("#account-error").textContent="";
 const {error}=await client.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+window.location.pathname}});
 if(error){$("#account-error").textContent="Login Google belum aktif. Silakan coba lagi nanti.";console.error(error);$("#google-login").disabled=false;$("#google-login").textContent="Lanjutkan dengan Google"}
}
$("#google-login")?.addEventListener("click",signInWithGoogle);
$("#member-card-close")?.addEventListener("click",()=>$("#member-card-dialog")?.close());
$("#account-member-status")?.addEventListener("click",openCustomerMemberCard);
$("#account-member-status")?.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openCustomerMemberCard()}});
$("#voucher-close")?.addEventListener("click",()=>$("#voucher-dialog")?.close());
$("#voucher-dialog-close")?.addEventListener("click",()=>$("#voucher-dialog")?.close());
$("#account-open").addEventListener("click",()=>{renderCustomerVouchers();$("#account-dialog").showModal();if(currentUser){loadWelcomeVoucher(false);loadCustomerPointVouchers();loadMemberTierRewards()}});

const headerMenuToggle=$("#header-menu-toggle"),headerMenuPanel=$("#header-menu-panel");
headerMenuToggle?.addEventListener("click",()=>{const opening=headerMenuPanel.hidden;headerMenuPanel.hidden=!opening;headerMenuToggle.setAttribute("aria-expanded",String(opening))});
document.addEventListener("click",e=>{if(headerMenuPanel&&!headerMenuPanel.hidden&&!e.target.closest(".header-menu-wrap")){headerMenuPanel.hidden=true;headerMenuToggle?.setAttribute("aria-expanded","false")}});
function closeHeaderMenu(){if(headerMenuPanel){headerMenuPanel.hidden=true;headerMenuToggle?.setAttribute("aria-expanded","false")}} $("#header-address-open")?.addEventListener("click",()=>{closeHeaderMenu();const dialog=$("#customer-address-dialog");if(dialog&&!dialog.open)dialog.showModal()});
$("#customer-address-close")?.addEventListener("click",()=>$("#customer-address-dialog")?.close()); 

$("#header-voucher-open")?.addEventListener("click",async()=>{if(!currentUser){try{const {data}=await client.auth.getSession();currentSession=data?.session||null;currentUser=currentSession?.user||null;renderAccount()}catch(error){console.warn("Sesi akun belum dapat diperiksa",error)}}closeHeaderMenu();renderCustomerVouchers();$("#customer-vouchers-dialog").showModal();if(currentUser){loadWelcomeVoucher(false);loadCustomerPointVouchers();loadMemberTierRewards()}});

function openPaoyinPointsDialog(){closeHeaderMenu();const dialog=$("#point-dialog");if(dialog&&!dialog.open)dialog.showModal();(async()=>{try{const {data}=await client.auth.getSession();currentSession=data?.session||null;currentUser=currentSession?.user||null;renderAccount();const signedIn=!!currentUser;$("#point-login-hint").hidden=signedIn;if(signedIn){await loadCustomerPoints()}else{$("#point-dialog-balance").textContent="0 Poin";$("#point-rewards").innerHTML='<p class="account-muted">Masuk melalui Alamatku untuk melihat saldo dan menukar poin.</p>';$("#point-history").innerHTML="";}}catch(e){console.warn("Saldo PAOYIN Poin belum dapat dimuat",e);$("#point-rewards").innerHTML='<p class="account-error">Poin belum dapat dimuat. Silakan coba lagi.</p>';}})()}
$("#header-points-open")?.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();openPaoyinPointsDialog()});
$("#point-dialog-close")?.addEventListener("click",()=>$("#point-dialog").close());
$("#point-rewards")?.addEventListener("click",e=>{const b=e.target.closest("[data-point-redeem]");if(b)redeemCustomerPoints(b.dataset.pointRedeem)});

$("#customer-vouchers-close")?.addEventListener("click",()=>$("#customer-vouchers-dialog").close());
$("#customer-vouchers-login")?.addEventListener("click",signInWithGoogle);
$("#account-close").addEventListener("click",()=>$("#account-dialog").close());
async function openCustomerOrders(){try{const {data,error}=await client.auth.getSession();if(error)throw error;currentSession=data?.session||null;currentUser=currentSession?.user||null;renderAccount()}catch(error){console.warn("Sesi akun belum dapat diperiksa",error)}$("#orders-dialog").showModal();loadCustomerOrders();if(customerOrdersTimer)window.clearInterval(customerOrdersTimer);customerOrdersTimer=window.setInterval(()=>{if($("#orders-dialog").open&&currentUser)loadCustomerOrders()},15000)}
$("#header-orders-open")?.addEventListener("click",()=>{closeHeaderMenu();openCustomerOrders()});
$("#orders-close").addEventListener("click",()=>{
 $("#orders-dialog").close();
 if(customerOrdersTimer){window.clearInterval(customerOrdersTimer);customerOrdersTimer=null}
});
$("#orders-google-login")?.addEventListener("click",signInWithGoogle);

$("#customer-vouchers-refresh")?.addEventListener("click",()=>{loadWelcomeVoucher(false);loadMemberTierRewards()});
$("#customer-address-add")?.addEventListener("click",()=>openCustomerAddressForm());
$("#customer-address-form")?.addEventListener("submit",saveCustomerAddressForm);
$("#customer-address-form-cancel")?.addEventListener("click",()=>{const form=$("#customer-address-form");form.hidden=true;form.reset();editingCustomerAddressId=null});
$("#customer-address-list")?.addEventListener("click",event=>{
 const primary=event.target.closest("[data-address-primary]"),edit=event.target.closest("[data-address-edit]"),remove=event.target.closest("[data-address-delete]");
 if(primary)setCustomerAddressPrimary(primary.dataset.addressPrimary);
 if(edit)openCustomerAddressForm(savedCustomerAddresses.find(item=>item.id===edit.dataset.addressEdit));
 if(remove)deleteCustomerAddress(remove.dataset.addressDelete);
});
$("#checkout-saved-address")?.addEventListener("change",event=>{
 const item=savedCustomerAddresses.find(address=>address.id===event.target.value);
 if(item){const field=$('#checkout-form [name="delivery_address"]');if(field)field.value=item.address_text}
});
$("#account-signout").addEventListener("click",async()=>{
 const {error}=await client.auth.signOut();
 if(error)$("#account-error").textContent="Belum berhasil keluar. Coba lagi.";
});

renderCart();loadMenu();loadBuy2Promo();loadPublicReviews();loadPublicPaymentInfo();loadSiteContent();setInterval(loadSiteContent,30000);initCustomerAuth().catch(error=>console.warn('Inisialisasi akun Paople gagal',error)).finally(()=>{const splash=document.querySelector('#paoyin-customer-loading');const elapsed=Date.now()-(window.__paoyinLoadingStarted||Date.now());setTimeout(()=>{if(splash)splash.classList.add('is-hidden');clearTimeout(window.__paoyinLoadingFallback);window.setTimeout(scheduleCustomerPushPrompt,550)},Math.max(0,3000-elapsed))});

const siteContentDefaults={"introEyebrow":"CERITA PAOYIN","introText":"Di PAOYIN, kami percaya setiap jeda kecil bisa membuat hari terasa lebih baik. Kami menyajikan minuman yang menemani kerja, obrolan, dan momen favoritmu.","brandSlogan":"","heroTitleFirst":"Temukan jeda","heroTitleSecond":"favoritmu.","heroDescription":"Teman untuk hari yang sibuk, obrolan yang panjang, dan momen kecil yang berarti.","heroButton":"JELAJAHI MENU","heroFootLeft":"PAOYIN Kedai","heroFootRight":"MADE TO BRIGHTEN YOUR DAY","menuEyebrow":"MADE FRESH FOR YOU","menuTitleFirst":"Menu","menuTitleSecond":"PAOYIN.","menuDescription":"Pilih yang paling kamu suka. Siapkan, lalu nikmati.","orderEyebrow":"YOUR ORDER, YOUR WAY","orderTitleFirst":"Nikmati dengan","orderTitleSecond":"caramu sendiri.","pickupTitle":"Ambil di kedai","pickupDescription":"Pesan lebih dulu, lalu ambil pesananmu di PAOYIN.","pickupButton":"Pilih menu untuk diambil","deliveryTitle":"Pesan antar","deliveryDescription":"Duduk santai, kami siapkan pesanan untuk diantar.","deliveryButton":"Pilih menu untuk diantar","footerCopyright":"© PAOYIN Kedai","footerBackTop":"KEMBALI KE ATAS ↑","sceneWelcome":"Hai! Selamat datang di PAOYIN 👋"};
async function loadSiteContent(){
 try{
  const {data,error}=await client.from("paoyin_site_content").select("content").eq("id","main").maybeSingle();
  if(error)throw error;
  const content={...siteContentDefaults,...(data?.content||{})};
  paoyinOperationalSettings={mode:content.operatingMode==="manual"?"manual":"auto",status:content.operatingStatus==="open"?"open":"closed",reason:String(content.operatingReason||""),nextOpen:String(content.operatingNextOpen||""),closureStart:String(content.operatingClosureStart||""),closureEnd:String(content.operatingClosureEnd||""),closureReason:String(content.operatingClosureReason||""),sundayClosed:content.operatingSundayClosed!==false,openTime:String(content.operatingOpenTime||"09:00"),closeTime:String(content.operatingCloseTime||"16:00")};
  renderOperatingStatus();
  document.querySelectorAll("[data-site-content]").forEach(el=>{
   const key=el.dataset.siteContent;
   if(Object.prototype.hasOwnProperty.call(content,key))el.textContent=String(content[key]??"");
  });
  if(content.sceneWelcome)sceneMessages.welcome=content.sceneWelcome;
 }catch(error){console.warn("Konten website memakai teks bawaan.",error)}
}
const sceneMessages={
 welcome:"Hai! Selamat datang di PAOYIN. Senang kamu mampir! 👋",
 barista:"Halo! Aku barista PAOYIN. Yuk, pilih minuman favoritmu! ☕",
 ojol:"Pesanan siap diantar! Sampai ketemu di depan rumah ya. 🛵",
 menu:"Ini dia menu PAOYIN. Cari minuman favoritmu, yuk!",
 order:"Pesan online sekarang, lalu pilih ambil di kedai atau pesan antar."
};
const scene=document.querySelector(".paoyin-scene");
const speech=document.querySelector("#scene-speech");
function showSceneMessage(type){
 if(!speech)return;
 speech.textContent=sceneMessages[type]||sceneMessages.welcome;
 speech.classList.remove("show");void speech.offsetWidth;speech.classList.add("show");
 window.clearTimeout(speech._hideTimer);
 speech._hideTimer=window.setTimeout(()=>speech.classList.remove("show"),3300);
 if(type==="barista"){
  const layer=document.querySelector(".scene-barista");
  layer?.classList.remove("is-reacting");void layer?.offsetWidth;layer?.classList.add("is-reacting");
 }
 if(type==="ojol"){
  const layer=document.querySelector(".scene-ojol");
  layer?.classList.remove("is-reacting");void layer?.offsetWidth;layer?.classList.add("is-reacting");
 }
}
document.querySelectorAll(".scene-hotspot").forEach(button=>button.addEventListener("click",()=>{
 const type=button.dataset.scene;
 showSceneMessage(type);
 if(window.matchMedia("(max-width:700px)").matches&&scene){
  const names=type==="welcome"?["reveal-welcome"]:type==="menu"?["reveal-menu"]:type==="order"?["reveal-order"]:type==="ojol"?["reveal-ojol"]:[];
  const all=["reveal-welcome","reveal-menu","reveal-order","reveal-ojol"];
  scene.classList.remove(...all);names.forEach(name=>scene.classList.add(name));
  window.clearTimeout(scene._touchRevealTimer);
  scene._touchRevealTimer=window.setTimeout(()=>scene.classList.remove(...all),3000);
 }
 if(type==="welcome")selectFulfillmentAndOpenMenu("dine_in");
 if(type==="menu")openMenuDialog();
 if(type==="order")$("#online-entry-dialog")?.showModal();
 if(type==="ojol")selectFulfillmentAndOpenMenu("delivery");
}));
if(scene){
 let latestPointerX=null, moveFrame=0;
 const updateBarista=()=>{
  moveFrame=0;
  if(latestPointerX===null)return;
  const rect=scene.getBoundingClientRect();
  if(!rect.width)return;
  const ratio=Math.max(0,Math.min(1,(latestPointerX-rect.left)/rect.width));
  // Gambar barista memakai kanvas transparan selebar scene, jadi jangan hitung lebar elemen sebagai batas karakter.
  const shift=(ratio-.5)*rect.width*.30;
  scene.style.setProperty("--pointer-x",shift.toFixed(1)+"px");
 };
 const trackPointer=event=>{
  latestPointerX=event.clientX;
  if(!moveFrame)moveFrame=requestAnimationFrame(updateBarista);
 };
 if(!window.matchMedia("(max-width:700px)").matches){
  scene.addEventListener("pointermove",trackPointer,{passive:true});
  scene.addEventListener("pointerleave",event=>{
   if(event.pointerType==="touch")return;
   latestPointerX=null;
   scene.style.setProperty("--pointer-x","0px");
  });
 }
 const reveal=(selector,classes)=>{
  const zone=scene.querySelector(selector);
  if(!zone)return;
  const revealClasses=["reveal-welcome","reveal-menu","reveal-order","reveal-ojol"];
  const show=event=>{
   classes.forEach(name=>scene.classList.add(name));
   const isTouch=event?.pointerType==="touch"||window.matchMedia("(hover: none)").matches;
   if(isTouch){
    window.clearTimeout(scene._revealTimer);
    scene._revealTimer=window.setTimeout(()=>scene.classList.remove(...revealClasses),3200);
   }
  };
  const hide=event=>{
   if(event&&event.pointerType==="touch"){
    window.clearTimeout(scene._revealTimer);
    scene._revealTimer=window.setTimeout(()=>scene.classList.remove(...revealClasses),3200);
    return;
   }
   classes.forEach(name=>scene.classList.remove(name));
  };
  zone.addEventListener("pointerenter",show);
  zone.addEventListener("pointerleave",hide);
  zone.addEventListener("focus",show);
  zone.addEventListener("blur",hide);
  zone.addEventListener("pointerdown",show,{passive:true});
 };
 if(!window.matchMedia("(max-width:700px)").matches){
  reveal(".hotspot-welcome",["reveal-welcome"]);
  reveal(".hotspot-menu",["reveal-menu"]);
  reveal(".hotspot-order",["reveal-order","reveal-ojol"]);
 }
 const stage=scene.querySelector(".scene-stage");
 const mobileQuery=window.matchMedia("(max-width:700px)");
 let panX=0, dragStartX=0, dragStartPan=0, pointerDown=false, dragging=false, suppressClick=false, suppressTimer=0;
 const sizePanorama=()=>{
  if(!stage)return;
  if(!mobileQuery.matches){
   stage.style.width="100%";
   stage.style.transform="translateX(0)";
   scene.style.touchAction="";
   return;
  }
  const width=scene.clientHeight*(1921/1080);
  stage.style.width=width+"px";
  panX=Math.max(scene.clientWidth-width,Math.min(0,panX));
  stage.style.transform="translateX("+panX+"px)";
  scene.style.touchAction="pan-y";
 };
 const movePanorama=event=>{
  if(!pointerDown||!mobileQuery.matches)return;
  const delta=event.clientX-dragStartX;
  if(!dragging&&Math.abs(delta)>6){
   dragging=true;
   scene.classList.add("is-panning");
  }
  if(!dragging)return;
  const maxPan=Math.min(0,scene.clientWidth-stage.offsetWidth);
  panX=Math.max(maxPan,Math.min(0,dragStartPan+delta));
  stage.style.transform="translateX("+panX+"px)";
  const progress=maxPan===0?0:Math.abs(panX/maxPan);
  // Barista menyusuri area kiri-kanan mengikuti posisi panorama, dengan batas gerak yang jelas.
  const baristaTravel=(progress-.5)*scene.clientWidth*.76;
  scene.style.setProperty("--pointer-x",baristaTravel.toFixed(1)+"px");
  // Properti kedai dan ojol muncul ketika area masing-masing masuk ke bidang pandang.
  scene.classList.toggle("reveal-welcome",progress>=.04&&progress<=.48);
  scene.classList.toggle("reveal-menu",progress>=.28&&progress<=.82);
  scene.classList.toggle("reveal-order",progress>=.58);
  // Ojol menjadi penutup: masuk saat panorama hampir mencapai ujung kanan.
  scene.classList.toggle("reveal-ojol",progress>=.92);
 };
 const stopPan=event=>{
  if(!pointerDown)return;
  pointerDown=false;
  if(dragging){
   suppressClick=true;
   window.clearTimeout(suppressTimer);
   suppressTimer=window.setTimeout(()=>{suppressClick=false},450);
  }
  dragging=false;
  scene.classList.remove("is-panning");

 };
 if(stage){
  sizePanorama();
  scene.addEventListener("pointerdown",event=>{
   if(!mobileQuery.matches||event.button>0)return;
   pointerDown=true;dragging=false;
   dragStartX=event.clientX;dragStartPan=panX;
  });
  window.addEventListener("pointermove",movePanorama,{passive:true});
  window.addEventListener("pointerup",stopPan);
  window.addEventListener("pointercancel",stopPan);
  document.addEventListener("click",event=>{
   if(!suppressClick)return;
   suppressClick=false;
   window.clearTimeout(suppressTimer);
   event.preventDefault();
   event.stopImmediatePropagation();
  },true);
  window.addEventListener("resize",sizePanorama);
  mobileQuery.addEventListener?.("change",()=>{panX=0;sizePanorama()});
 }
}
/* PAOYIN customer web push */
const PAOYIN_CUSTOMER_VAPID_PUBLIC_KEY="BJ0ErZV7n0_tvaDBrBmJ5pk2d6fH0CUUqeDPKykWv27zaCPFv_V1ax__3N_eyiVFzml5tHz1JoeanfWT8C8NW78";
let paoyinCustomerPushRegistration=null;
function customerPushKeyBytes(value){
 const padding="=".repeat((4-value.length%4)%4);
 const raw=atob((value+padding).replace(/-/g,"+").replace(/_/g,"/"));
 return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function registerCustomerPushWorker(){
 if(!("serviceWorker" in navigator))return null;
 if(!paoyinCustomerPushRegistration){
  const workerUrl=new URL("sw.js",window.location.href);
  const scope=new URL("./",window.location.href).pathname;
  paoyinCustomerPushRegistration=await navigator.serviceWorker.register(workerUrl.href,{scope,updateViaCache:"none"});
  await paoyinCustomerPushRegistration.update().catch(()=>{});
  navigator.serviceWorker.addEventListener("message",event=>{
   if(event.data?.type==="PAOYIN_CUSTOMER_OPEN_ORDERS")openCustomerOrders();
  });
 }
 return paoyinCustomerPushRegistration;
}
async function refreshCustomerPushButton(){
 const button=$("#customer-push-toggle");if(!button)return;
 try{
  const registration=await registerCustomerPushWorker();
  const subscription=await registration?.pushManager?.getSubscription();
  const enabled=!!subscription;
  button.innerHTML='<span class="customer-push-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></span> '+(enabled?"Matikan Notifikasi":"Aktifkan Notifikasi");
  button.dataset.enabled=enabled?"1":"0";
 }catch(error){console.warn("Status notifikasi pelanggan belum dapat dibaca",error)}
}
async function toggleCustomerPushNotifications(showMessage=true){
 const button=$("#customer-push-toggle");
 if(!currentUser){if(showMessage)$("#account-dialog")?.showModal();return false}
 if(!("Notification" in window)||!("serviceWorker" in navigator)||!("PushManager" in window)){
  if(showMessage)alert("Browser ini belum mendukung notifikasi push. Coba gunakan Safari/Chrome versi terbaru.");return false;
 }
 const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
 const isStandalone=window.matchMedia?.("(display-mode: standalone)").matches||window.navigator.standalone;
 if(isIOS&&!isStandalone){
  if(showMessage)alert("Di iPhone, tambahkan website PAOYIN ke Layar Utama terlebih dahulu. Buka menu Bagikan di Safari, pilih Tambahkan ke Layar Utama, lalu buka PAOYIN dari ikonnya untuk mengaktifkan notifikasi.");return false;
 }
 try{
  const registration=await registerCustomerPushWorker();
  const existing=await registration.pushManager.getSubscription();
  if(existing){
   const {error}=await client.from("paoyin_customer_push_subscriptions").update({enabled:false,updated_at:new Date().toISOString()}).eq("endpoint",existing.endpoint);
   if(error)throw error;
   await existing.unsubscribe();
   await refreshCustomerPushButton();
   if(showMessage)alert("Notifikasi PAOYIN sudah dimatikan di perangkat ini.");
   return false;
  }
  const permission=Notification.permission==="default"?await Notification.requestPermission():Notification.permission;
  if(permission!=="granted"){
   if(showMessage)alert("Izin notifikasi belum diberikan. Aktifkan izin notifikasi PAOYIN melalui pengaturan browser atau perangkat.");return false;
  }
  const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:customerPushKeyBytes(PAOYIN_CUSTOMER_VAPID_PUBLIC_KEY)});
  const raw=subscription.toJSON();
  const {error}=await client.from("paoyin_customer_push_subscriptions").upsert({
   user_id:currentUser.id,endpoint:raw.endpoint,p256dh:raw.keys?.p256dh,auth:raw.keys?.auth,
   user_agent:navigator.userAgent,enabled:true,updated_at:new Date().toISOString()
  },{onConflict:"endpoint"});
  if(error){await subscription.unsubscribe().catch(()=>{});throw error}
  await refreshCustomerPushButton();
  if(showMessage)alert("Notifikasi PAOYIN berhasil diaktifkan di perangkat ini.");
  return true;
 }catch(error){
  console.error("Aktivasi push pelanggan gagal:",error);
  if(showMessage)alert("Notifikasi belum berhasil diaktifkan: "+(error.message||"Silakan coba lagi."));
  return false;
 }
}
$("#customer-push-toggle")?.addEventListener("click",toggleCustomerPushNotifications);
const CUSTOMER_PUSH_PROMPT_KEY="paoyin_customer_push_prompt_choice_v1";
function markCustomerPushPromptChoice(value){
 try{localStorage.setItem(CUSTOMER_PUSH_PROMPT_KEY,value)}catch(error){console.warn("Preferensi notifikasi belum dapat disimpan",error)}
}
async function scheduleCustomerPushPrompt(){
 if(!currentUser)return;
 try{
  if(localStorage.getItem(CUSTOMER_PUSH_PROMPT_KEY))return;
  if(!("Notification" in window)||!("serviceWorker" in navigator)||!("PushManager" in window))return;
  if(Notification.permission==="denied")return;
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent);
  const isStandalone=window.matchMedia?.("(display-mode: standalone)").matches||window.navigator.standalone;
  if(isIOS&&!isStandalone)return;
  await waitForCustomerLoadingScreen();
  const registration=await registerCustomerPushWorker();
  if(!registration)return;
  const existing=await registration.pushManager.getSubscription();
  if(existing){markCustomerPushPromptChoice("enabled");return}
  const openDialog=document.querySelector("dialog[open]");
  if(openDialog){
   openDialog.addEventListener("close",()=>window.setTimeout(scheduleCustomerPushPrompt,450),{once:true});
   return;
  }
  const dialog=$("#customer-push-prompt");
  if(dialog&&!dialog.open)dialog.showModal();
 }catch(error){console.warn("Ajakan notifikasi PAOYIN belum dapat ditampilkan",error)}
}
$("#customer-push-prompt-later")?.addEventListener("click",()=>{
 markCustomerPushPromptChoice("later");
 $("#customer-push-prompt")?.close();
});
$("#customer-push-prompt")?.addEventListener("cancel",()=>markCustomerPushPromptChoice("later"));
$("#customer-push-prompt-enable")?.addEventListener("click",async event=>{
 const button=event.currentTarget;
 button.disabled=true;
 button.textContent="Mengaktifkan…";
 const enabled=await toggleCustomerPushNotifications(false);
 if(enabled){
  markCustomerPushPromptChoice("enabled");
  $("#customer-push-prompt")?.close();
 }else if("Notification" in window&&Notification.permission==="denied"){
  markCustomerPushPromptChoice("later");
  $("#customer-push-prompt")?.close();
 }else{
  button.disabled=false;
  button.textContent="Coba Aktifkan Lagi";
 }
});
registerCustomerPushWorker().then(refreshCustomerPushButton).catch(error=>console.warn("Service worker pelanggan belum aktif:",error));
if(new URLSearchParams(window.location.search).get("open")==="orders"){
 window.addEventListener("load",()=>setTimeout(()=>openCustomerOrders(),650),{once:true});
}
