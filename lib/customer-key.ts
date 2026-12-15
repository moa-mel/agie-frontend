/** Persistent, non-exportable browser signing identity. Never uploads a private key. */
const STORE="identity";
const KEY="agie-customer-p256-v1";
export type CustomerIdentity={privateKey:CryptoKey;publicKey:CryptoKey};
function db():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open(KEY,1);
  request.onupgradeneeded=()=>request.result.createObjectStore(STORE);
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}
export async function getCustomerIdentity():Promise<CustomerIdentity>{
 const database=await db();
 try {
  const saved=await new Promise<CustomerIdentity|undefined>((resolve,reject)=>{
   const request=database.transaction(STORE,"readonly").objectStore(STORE).get("keypair");
   request.onsuccess=()=>resolve(request.result as CustomerIdentity|undefined);
   request.onerror=()=>reject(request.error);
  });
  if(saved?.privateKey&&saved?.publicKey)return saved;
  const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]);
  await new Promise<void>((resolve,reject)=>{
   const transaction=database.transaction(STORE,"readwrite");
   transaction.objectStore(STORE).put(pair,"keypair");
   transaction.oncomplete=()=>resolve();transaction.onerror=()=>reject(transaction.error);
  });
  return pair;
 }finally{database.close()}
}
