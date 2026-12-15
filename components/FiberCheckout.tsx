"use client";
import {useState} from 'react';
import {useFiberNode,ConnectButton,FiberPayQuickCard} from '@fiber-pay/react';
export default function FiberCheckout(){
  const [password,setPassword]=useState('');
  const fiber=useFiberNode({network:'testnet',walletId:'agie-testnet-wallet'});
  return <div className="agie-fiber-widget max-w-full min-w-0 overflow-hidden rounded-3xl bg-white p-4 sm:p-8 shadow-a border border-[#e4ece2]">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e7ede5] pb-6"><div><h2 className="text-2xl font-bold">Agie Fiber Wallet</h2><p className="text-sm muted mt-1">Create and settle testnet invoices</p></div><span className="chip">● TESTNET</span></div>
    <label className="label-a mt-6" htmlFor="fiber-password">Wallet password</label><input id="fiber-password" className="input-a" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your wallet password" autoComplete="off"/>
    {password&&<div className="mt-4"><ConnectButton fiber={fiber} strategy="password" password={password}/></div>}
    <div className="mt-6"><FiberPayQuickCard fiber={fiber} network="testnet" invoiceAmount="1"/></div>
    <p className="mt-6 rounded-xl bg-[#f2f7ec] p-4 text-xs text-[#6c856f] leading-6">Use a second wallet with a different public key to pay the invoice. The test wallet does not automatically verify a merchant sale in Agie's Django database.</p>
  </div>;
}
