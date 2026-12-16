
"use client";

import {
  KeyWayProvider,
  KeyWayLoginButton,
  useKeyWay,
  useCkbWallet,
} from "@ckb-keyway/react";

import { KeyWayFiberChannel } from "./KeyWayFiberChannel";

function MerchantWallet() {
  const { ready, authenticated } = useKeyWay();

  const { address, balance } = useCkbWallet();

  if (!ready) {
    return <p>Loading KeyWay wallet...</p>;
  }

  const copyAddress = async () => {
    if (address) {
      await navigator.clipboard.writeText(address);
      alert("CKB address copied!");
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-2xl font-bold">
        Agie CKB Wallet
      </h2>

      <KeyWayLoginButton />

      {authenticated && (
        <div className="rounded-xl border bg-white p-5 space-y-4">
          <p className="font-semibold text-green-700">
            Wallet connected
          </p>

          <div>
            <p className="text-sm text-gray-500">
              CKB Testnet Address
            </p>

            <p className="mt-2 break-all rounded-lg bg-gray-100 p-3 text-sm">
              {address || "Loading address..."}
            </p>

            <button
              onClick={copyAddress}
              disabled={!address}
              className="mt-3 rounded-lg bg-green-700 px-4 py-2 text-white disabled:opacity-50"
            >
              Copy Address
            </button>
          </div>

          <div>
            <p className="text-sm text-gray-500">
              Wallet Balance
            </p>

            <p className="text-xl font-bold">
              {balance === undefined
                ? "Loading..."
                : balance.toString()}{" "}
              shannons
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AgieWallet() {
  const appId = process.env.NEXT_PUBLIC_KEYWAY_APP_ID;

  if (!appId) {
    return <p>KeyWay app ID is not configured.</p>;
  }

  return (
    <KeyWayProvider
      appId={appId}
      appName="Agie"
      theme="light"
    >
      <MerchantWallet />
      <KeyWayFiberChannel />
    </KeyWayProvider>
  );
}
