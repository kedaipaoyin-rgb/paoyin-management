const SUPABASE_URL="https://kamosaplgisyujtjqmgy.supabase.co";
const SUPABASE_KEY="sb_publishable_F-mXIQ8emuKBL_-1zl7QtA__l7kh5yv";
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=s=>document.querySelector(s);
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n)||0);
const escapeHtml=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let products=[],cart=[],category="Semua",preferredFulfillment="pickup";
const CART_STORAGE_KEY="paoyin_order_cart_v1";
function selectedUnitPrice(product,selected){
 let price=Number(product.price)||0;
 (product.variations||[]).forEach(group=>{const choice=(group.options||[]).find(o=>o.name===selected?.[group.name]);if(choice)price+=Number(choice.price)||0});
 return price;
}
function saveCart(){try{localStorage.setItem(CART_STORAGE_KEY,JSON.stringify(cart.map(x=>({id:x.id,quantity:x.quantity,options:x.options||{}}))))}catch(e){console.warn("Keranjang belum dapat disimpan",e)}}
function restoreCart(){
 try{const saved=JSON.parse(localStorage.getItem(CART_STORAGE_KEY)||"[]");if(!Array.isArray(saved))return;
 cart=saved.map(item=>{const p=products.find(x=>x.id===item.id);if(!p)return null;const options=item.options||{};return {...p,options,unitPrice:selectedUnitPrice(p,options),lineKey:p.id+JSON.stringify(options),quantity:Math.max(1,Math.min(20,Number(item.quantity)||1))}}).filter(Boolean);renderCart();
 }catch(e){cart=[];console.warn("Keranjang tersimpan tidak dapat dibaca",e)}
}
function renderCategories(){
 const cats=["Semua",...new Set(products.map(p=>p.category||"Lainnya"))];
 $("#categories").innerHTML=cats.map(c=>'<button class="category '+(c===category?"active":"")+'" data-category="'+escapeHtml(c)+'">'+(c==="Semua"?"Semua menu":escapeHtml(c))+"</button>").join("");
}
function renderProducts(){
 const visible=category==="Semua"?products:products.filter(p=>(p.category||"Lainnya")===category);
 $("#menu-grid").innerHTML=visible.length?visible.map((p,i)=>'<article class="menu-card"><div class="menu-art" style="background:'+(i%3===0?"#e9e5d9":i%3===1?"#e8e1d2":"#e5e8df")+(p.image_url?';background-image:url('+escapeHtml(p.image_url)+');background-size:cover;background-position:center':'')+'"><div class="mini-cup" '+(p.image_url?'hidden':'')+'>P.</div></div><div class="menu-info"><small>'+escapeHtml(p.category||"MENU PAOYIN").toUpperCase()+'</small><h3>'+escapeHtml(p.name)+'</h3>'+(p.description?'<p class="menu-description">'+escapeHtml(p.description)+'</p>':'')+'<div class="menu-buy"><b>'+money(p.price)+'</b><button class="add-button" data-add="'+escapeHtml(p.id)+'" aria-label="Tambah '+escapeHtml(p.name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div></article>').join(""):'<div class="empty-menu">Belum ada menu pada kategori ini.</div>';
}
function renderCart(){
 const itemCount=cart.reduce((n,x)=>n+x.quantity,0);
 $("#cart-count").textContent=itemCount;
 const dock=$("#cart-dock");if(dock){dock.hidden=itemCount===0;$("#cart-dock-count").textContent=itemCount+" item"+(itemCount===1?"":"");$("#cart-dock-total").textContent=money(cart.reduce((n,x)=>n+(x.unitPrice??x.price)*x.quantity,0));}
 const total=cart.reduce((n,x)=>n+(x.unitPrice??x.price)*x.quantity,0);
 $("#cart-total").textContent=money(total);$("#checkout-total").textContent=money(total);$("#checkout-open").disabled=!cart.length;
 $("#cart-items").innerHTML=cart.length?cart.map(x=>'<div class="cart-row"><div><b>'+escapeHtml(x.name)+'</b><small>'+money(x.unitPrice??x.price)+' / item'+(Object.keys(x.options||{}).length?' · '+escapeHtml(Object.entries(x.options).map(([k,v])=>k+': '+v).join(', ')):'')+'</small></div><div class="quantity"><button data-minus="'+escapeHtml(x.lineKey||x.id)+'" aria-label="Kurangi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><span>'+x.quantity+'</span><button data-plus="'+escapeHtml(x.lineKey||x.id)+'" aria-label="Tambah"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div>').join(""):'<p class="empty-cart">Keranjangmu masih kosong.</p>';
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
function openCart(){ $("#cart-panel").classList.add("open");$("#scrim").classList.add("open"); }
function closeCart(){ $("#cart-panel").classList.remove("open");$("#scrim").classList.remove("open"); }
async function loadMenu(){
 try{
  const {data,error}=await client.rpc("paoyin_public_menu");
  if(error)throw error;
  products=Array.isArray(data)?data:[];
  restoreCart();
  if(!products.length){$("#menu-grid").innerHTML='<div class="empty-menu">Menu PAOYIN belum tersedia. Silakan kembali lagi nanti.</div>';return}
  renderCategories();renderProducts();
 }catch(e){$("#menu-grid").innerHTML='<div class="empty-menu">Menu belum dapat dimuat. Periksa koneksi internet lalu muat ulang halaman.</div>';console.error(e)}
}
document.addEventListener("click",async e=>{
 const copy=e.target.closest("[data-copy-account]");
 if(copy){const value=copy.dataset.copyAccount;try{await navigator.clipboard.writeText(value);const prior=copy.textContent;copy.textContent="Tersalin ✓";setTimeout(()=>copy.textContent=prior,1600)}catch(err){const field=document.createElement("textarea");field.value=value;document.body.appendChild(field);field.select();try{document.execCommand("copy");copy.textContent="Tersalin ✓";setTimeout(()=>copy.textContent="Salin nomor rekening",1600)}finally{field.remove()}}return}
 const cat=e.target.closest("[data-category]");
 if(cat){category=cat.dataset.category;renderCategories();renderProducts();return}
 const add=e.target.closest("[data-add]");
 if(add){const p=products.find(x=>x.id===add.dataset.add);if(!p)return;openProductOptions(p);return}
 const plus=e.target.closest("[data-plus]");if(plus){const x=cart.find(z=>(z.lineKey||z.id)===plus.dataset.plus);if(x)x.quantity=Math.min(20,x.quantity+1);renderCart();return}
 const minus=e.target.closest("[data-minus]");if(minus){const x=cart.find(z=>(z.lineKey||z.id)===minus.dataset.minus);if(x)x.quantity--;cart=cart.filter(z=>z.quantity>0);renderCart();return}
});
$("#product-options-close").addEventListener("click",()=>$("#product-options-dialog").close());
$("#product-options-form").addEventListener("submit",e=>{e.preventDefault();const product=products.find(x=>x.id===e.currentTarget.dataset.productId);if(!product)return;const data=new FormData(e.currentTarget),options={};(product.variations||[]).forEach((g,i)=>options[g.name]=data.get("variation_"+i));$("#product-options-dialog").close();addConfiguredProduct(product,options)});
$("#header-cart").addEventListener("click",openCart);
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
$("#checkout-form").addEventListener("submit",async e=>{
 e.preventDefault();
 const form=e.currentTarget,button=$("#submit-order"),error=$("#form-error");
 error.textContent="";
 if(!cart.length){error.textContent="Keranjang masih kosong.";return}
 const data=new FormData(form),fulfillment=data.get("fulfillment");
 const items=cart.map(x=>({product_id:x.id,quantity:x.quantity,options:x.options||{}}));
 button.disabled=true;button.textContent="Mengirim pesanan…";
 try{
  const {data:result,error:rpcError}=await client.rpc("paoyin_place_order",{
   p_customer_name:data.get("customer_name"),p_customer_phone:data.get("customer_phone"),
   p_fulfillment:fulfillment,p_delivery_address:data.get("delivery_address")||"",
   p_customer_notes:data.get("customer_notes")||"",p_items:items
  });
  if(rpcError)throw rpcError;
  $("#checkout-dialog").close();
  $("#success-code").textContent=result.order_code;
  const trackingUrl=window.location.origin+window.location.pathname+"?track="+encodeURIComponent(result.tracking_token||"");
  $("#success-total").textContent=money(result.total);
  const pay=$("#success-payment");
  const waRaw=String(publicPaymentInfo.whatsapp||"").replace(/\D/g,"");
  const wa=waRaw.startsWith("0")?"62"+waRaw.slice(1):waRaw;
  const accounts=Array.isArray(publicPaymentInfo.accounts)?publicPaymentInfo.accounts:[];
  const orderLines=cart.map(x=>"- "+x.name+" × "+x.quantity+(Object.keys(x.options||{}).length?" ("+Object.entries(x.options).map(([k,v])=>k+": "+v).join(", ")+")":"")).join("\n");
  const waMessage=["Halo PAOYIN, saya sudah transfer untuk pesanan "+result.order_code+".","Nama: "+data.get("customer_name"),"No. HP: "+data.get("customer_phone"),"Pesanan:\n"+orderLines,"Total transfer: "+money(result.total),"Saya lampirkan bukti transfer di chat ini."].join("\n");
  const waLink=wa?'<a class="checkout-button" style="display:block;text-align:center;margin-top:14px" target="_blank" rel="noopener" href="https://wa.me/'+wa+'?text='+encodeURIComponent(waMessage)+'">Kirim Bukti Transfer via WhatsApp</a>':'';
  const accountCards=accounts.map((a,i)=>'<div style="border:1px solid #dedbd0;border-radius:12px;padding:13px;margin:10px 0"><b>'+escapeHtml(a.bank_name)+'</b><p style="margin:5px 0;color:#777;font-size:13px">Atas nama '+escapeHtml(a.account_name)+'</p><strong style="font-size:20px;letter-spacing:.5px">'+escapeHtml(a.account_number)+'</strong><button type="button" class="copy-account" data-copy-account="'+escapeHtml(a.account_number)+'" style="display:block;margin-top:9px;border:1px solid #191916;border-radius:8px;padding:8px 12px;background:#fff;color:#191916;font-weight:700">Salin nomor rekening</button></div>').join("");
  pay.innerHTML=accounts.length?'<div class="payment-instruction"><b>Transfer ke rekening PAOYIN</b><p>'+escapeHtml(publicPaymentInfo.instructions||"Silakan transfer sesuai total pesanan.")+'</p>'+accountCards+'<small>Jumlah transfer: <b>'+money(result.total)+'</b></small>'+waLink+'<p style="font-size:12px;color:#777;margin-top:10px">Setelah transfer, tekan tombol WhatsApp dan lampirkan bukti transfer sebelum mengirim pesan.</p></div>':'<p>Rekening pembayaran belum diatur. Silakan hubungi kedai untuk konfirmasi pembayaran.</p>';
  pay.insertAdjacentHTML("afterbegin",'<a class="checkout-button tracking-link" target="_blank" rel="noopener" href="'+escapeHtml(trackingUrl)+'">Lacak pesanan</a>');
  $("#success-dialog").showModal();
  cart=[];saveCart();renderCart();form.reset();$("#address-label").hidden=true;$("#address-label textarea").required=false;
 }catch(err){error.textContent=err.message||"Pesanan belum berhasil dikirim. Silakan coba lagi."}
 finally{button.disabled=false;button.innerHTML='Kirim pesanan <span>→</span>'}
});
document.querySelectorAll("[data-fulfillment-start]").forEach(button=>button.addEventListener("click",()=>{preferredFulfillment=button.dataset.fulfillmentStart;document.querySelector("#menu")?.scrollIntoView({behavior:"smooth",block:"start"})}));

function trackingSteps(order){
 const delivery=order.fulfillment==="delivery";
 return delivery?[
  ["Baru","Pesanan diterima"],["Dikonfirmasi","Pesanan dikonfirmasi"],["Disiapkan","Sedang disiapkan"],
  ["Siap diambil","Siap dijemput pengantar"],["Mencari driver","Sedang menyiapkan pengantaran"],
  ["Driver ditemukan","Pengantar sudah ditentukan"],["Dalam perjalanan","Pesanan dalam perjalanan"],["Selesai","Pesanan selesai"]
 ]:[
  ["Baru","Pesanan diterima"],["Dikonfirmasi","Pesanan dikonfirmasi"],["Disiapkan","Sedang disiapkan"],
  ["Siap diambil","Siap diambil di kedai"],["Selesai","Pesanan selesai"]
 ];
}
function renderOrderTracking(order){
 const host=$("#order-tracking-view");if(!host)return;
 const steps=trackingSteps(order),current=steps.findIndex(s=>s[0]===order.status);
 const payment=order.payment_status==="Lunas"?"Pembayaran terverifikasi":order.payment_status==="Menunggu verifikasi"?"Bukti pembayaran menunggu verifikasi":"Menunggu pembayaran";
 const timeline=steps.map((s,i)=>'<div class="tracking-step '+(i<current?"done":i===current?"current":"")+'"><span class="tracking-dot">'+(i<current?"✓":i+1)+'</span><div><b>'+escapeHtml(s[1])+'</b>'+(i===current?'<small>Sedang berlangsung</small>':"")+'</div></div>').join("");
 const driver=order.fulfillment==="delivery"&&(order.driver_name||order.driver_service||order.driver_vehicle)?'<section class="tracking-driver"><b>Informasi pengantar</b><p>'+[order.driver_service,order.driver_name].filter(Boolean).map(escapeHtml).join(" · ")+'</p>'+(order.driver_vehicle?'<p>Nomor kendaraan: <b>'+escapeHtml(order.driver_vehicle)+'</b></p>':"")+(order.driver_phone?'<p>Telepon pengantar: <a href="tel:'+escapeHtml(order.driver_phone)+'">'+escapeHtml(order.driver_phone)+'</a></p>':"")+(order.delivery_eta?'<p>Estimasi tiba: <b>'+escapeHtml(order.delivery_eta)+'</b></p>':"")+(order.delivery_note?'<p>'+escapeHtml(order.delivery_note)+'</p>':"")+'</section>':"";
 host.innerHTML='<div class="tracking-shell"><button class="tracking-back" type="button" onclick="document.getElementById(\'order-tracking-view\').remove()">← Kembali</button><div class="tracking-card"><span class="tracking-eyebrow">PAOYIN · LACAK PESANAN</span><h1>'+escapeHtml(order.status==="Selesai"?"Pesanan selesai!":order.status==="Dalam perjalanan"?"Pesanan sedang diantar":"Pesananmu sedang diproses")+'</h1><p class="tracking-code">Kode pesanan <b>'+escapeHtml(order.order_code)+'</b></p><span class="tracking-payment">'+escapeHtml(payment)+'</span><div class="tracking-timeline">'+timeline+'</div>'+driver+'<p class="tracking-updated">Diperbarui: '+new Date(order.updated_at||order.created_at).toLocaleString("id-ID",{timeZone:"Asia/Jakarta"})+'</p><p class="tracking-footnote">Status diperbarui oleh tim PAOYIN. Lokasi GPS pengantar tidak ditampilkan. Informasi pengantaran diperbarui langsung oleh tim PAOYIN.</p></div></div>';
}
async function startOrderTracking(){
 const token=new URLSearchParams(location.search).get("track");if(!token)return;
 const host=document.createElement("section");host.id="order-tracking-view";document.body.appendChild(host);
 const refresh=async()=>{
  if(!host.isConnected)return;
  const {data,error}=await client.rpc("paoyin_public_track_order",{p_tracking_token:token});
  if(error||!data){host.innerHTML='<div class="tracking-shell"><div class="tracking-card"><h2>Pesanan tidak ditemukan</h2><p>Periksa kembali tautan pelacakan dari PAOYIN.</p></div></div>';return}
  renderOrderTracking(data);
  if(!["Selesai","Dibatalkan"].includes(data.status))window.setTimeout(refresh,10000);
 };
 refresh();
}

renderCart();loadMenu();loadPublicPaymentInfo();loadSiteContent();startOrderTracking();

const siteContentDefaults={"introEyebrow":"CERITA PAOYIN","introText":"Di PAOYIN, kami percaya setiap jeda kecil bisa membuat hari terasa lebih baik. Kami menyajikan minuman yang menemani kerja, obrolan, dan momen favoritmu.","brandSlogan":"","heroTitleFirst":"Temukan jeda","heroTitleSecond":"favoritmu.","heroDescription":"Teman untuk hari yang sibuk, obrolan yang panjang, dan momen kecil yang berarti.","heroButton":"JELAJAHI MENU","heroFootLeft":"PAOYIN COFFEE SHOP","heroFootRight":"MADE TO BRIGHTEN YOUR DAY","menuEyebrow":"MADE FRESH FOR YOU","menuTitleFirst":"Menu","menuTitleSecond":"PAOYIN.","menuDescription":"Pilih yang paling kamu suka. Siapkan, lalu nikmati.","orderEyebrow":"YOUR ORDER, YOUR WAY","orderTitleFirst":"Nikmati dengan","orderTitleSecond":"caramu sendiri.","pickupTitle":"Ambil di kedai","pickupDescription":"Pesan lebih dulu, lalu ambil pesananmu di PAOYIN.","pickupButton":"Pilih menu untuk diambil","deliveryTitle":"Pesan antar","deliveryDescription":"Duduk santai, kami siapkan pesanan untuk diantar.","deliveryButton":"Pilih menu untuk diantar","footerCopyright":"© PAOYIN COFFEE SHOP","footerBackTop":"KEMBALI KE ATAS ↑","sceneWelcome":"Hai! Selamat datang di PAOYIN 👋"};
async function loadSiteContent(){
 try{
  const {data,error}=await client.from("paoyin_site_content").select("content").eq("id","main").maybeSingle();
  if(error)throw error;
  const content={...siteContentDefaults,...(data?.content||{})};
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
 if(type==="welcome"||type==="menu")document.querySelector("#menu")?.scrollIntoView({behavior:"smooth",block:"start"});
 if(type==="order"||type==="ojol")document.querySelector("#order")?.scrollIntoView({behavior:"smooth",block:"start"});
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
