/** PAOYIN Sheets bridge.
 * Script Properties: PAOYIN_API_KEY (long random value).
 * Deploy as Web App. Public static clients cannot keep a secret truly private; pilot use only.
 * Sheet PAOYIN_DATA stores one JSON record per row. Do not manually edit its structure.
 */
/** Run once from the Apps Script editor to create and display the connection key. */
function setupPaoyin(){
 var props=PropertiesService.getScriptProperties();
 var key=props.getProperty('PAOYIN_API_KEY');
 if(!key){
  key=Utilities.getUuid().replace(/-/g,'')+Utilities.getUuid().replace(/-/g,'');
  props.setProperty('PAOYIN_API_KEY',key);
 }
 Logger.log('PAOYIN_API_KEY (copy this into PAOYIN MANAGEMENT): '+key);
 return 'Kunci PAOYIN siap. Salin nilainya dari Execution log.';
}
function doGet(){return out({ok:true,app:'PAOYIN MANAGEMENT',version:2});}
function doPost(e){
 var lock=LockService.getScriptLock();
 try{
  var b=JSON.parse((e&&e.postData&&e.postData.contents)||'{}');
  var k=PropertiesService.getScriptProperties().getProperty('PAOYIN_API_KEY');
  if(!k||b.key!==k)throw Error('Kunci akses tidak sesuai');
  if(b.action==='ping')return out({ok:true,version:2});
  if(b.action==='loadAll'){
   lock.waitLock(20000);
   var existing=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('PAOYIN_DATA');
   var arrayCollections=['products','ingredients','recipes','ledger','people','accounts','purchases','movements','expenses','sales','funding','payables','settlements','cashClosings','refunds','shifts','audit'];
   var payload={};
   arrayCollections.forEach(function(name){payload[name]=[];});
   if(!existing||existing.getLastRow()<2)return out({ok:true,payload:payload,saved:0});
   var values=existing.getRange(2,1,existing.getLastRow()-1,3).getValues();
   values.forEach(function(row){
    var collection=String(row[0]||'');
    if(!collection||collection==='settings')return;
    var value=JSON.parse(String(row[2]||'null'));
    if(arrayCollections.indexOf(collection)>=0){
     if(!payload[collection])payload[collection]=[];
     payload[collection].push(value);
    }else{
     payload[collection]=value;
    }
   });
   return out({ok:true,payload:payload,saved:values.length});
  }
  if(b.action!=='saveAll')throw Error('Aksi tidak dikenal');
  if(!b.payload||typeof b.payload!=='object')throw Error('Data yang dikirim tidak valid');
  lock.waitLock(20000);
  var ss=SpreadsheetApp.getActiveSpreadsheet();
  var sh=ss.getSheetByName('PAOYIN_DATA')||ss.insertSheet('PAOYIN_DATA');
  var rows=[];
  Object.keys(b.payload).forEach(function(name){
   if(name==='settings')return;
   var value=b.payload[name];
   if(Array.isArray(value)){
    value.forEach(function(item){rows.push([name,String((item&&item.id)||''),JSON.stringify(item)]);});
   }else{
    rows.push([name,'',JSON.stringify(value)]);
   }
  });
  sh.clearContents();
  sh.getRange(1,1,1,3).setValues([['Koleksi','ID','Data JSON']]);
  if(rows.length)sh.getRange(2,1,rows.length,3).setValues(rows);
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1,3);
  return out({ok:true,saved:rows.length,updatedAt:new Date().toISOString()});
 }catch(err){
  return out({ok:false,error:String(err.message||err)});
 }finally{
  try{lock.releaseLock();}catch(ignore){}
 }
}
function out(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
