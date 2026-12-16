
"use client";

import { useState } from "react";
import { useKeyWay, useFiber } from "@ckb-keyway/react";

export function KeyWayFiberChannel() {
  const { authenticated } = useKeyWay();

  const {
    status,
    start,
    openChannel,
    channels,
    refreshChannels,
    error,
  } = useFiber();

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const startNode = async () => {
    try {
      setLoading(true);
      setMessage("Starting Fiber node...");

      await start();

      setMessage("Fiber node started successfully.");
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Failed to start Fiber node"
      );
    } finally {
      setLoading(false);
    }
  };

  const activateChannel = async () => {
    try {
      setLoading(true);
      setMessage("Opening Fiber channel...");

      // SDK handles the channel-opening workflow.
      // Default amount/peer selection is handled by KeyWay.
      const opened = await openChannel();

      setMessage(
        `Fiber channel ready: ${opened.channelId}`
      );

      await refreshChannels();
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Failed to activate Fiber channel"
      );
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) return null;

  return (
    <div className="mt-6 space-y-5 rounded-xl border bg-white p-5">
      <h3 className="text-xl font-bold">
        Agie Fiber Channel
      </h3>

      <p className="text-sm text-gray-600">
        Start your Fiber node and activate a channel
        to enable testnet payments.
      </p>

      <p className="text-sm">
        Node status: <strong>{status}</strong>
      </p>

      {status !== "running" && (
        <button
          type="button"
          onClick={startNode}
          disabled={loading || status === "starting"}
          className="rounded-lg bg-green-700 px-5 py-3 text-white disabled:opacity-50"
        >
          {loading ? "Starting..." : "Start Fiber Node"}
        </button>
      )}

      {status === "running" && (
        <>
          <button
            type="button"
            onClick={activateChannel}
            disabled={loading}
            className="rounded-lg bg-green-700 px-5 py-3 text-white disabled:opacity-50"
          >
            {loading ? "Opening..." : "Activate Fiber Channel"}
          </button>

          <button
            type="button"
            onClick={() => {
              void refreshChannels().catch((err) => {
                setMessage(
                  err instanceof Error
                    ? err.message
                    : "Could not refresh channels"
                );
              });
            }}
            className="ml-2 rounded-lg border px-5 py-3"
          >
            Refresh Channels
          </button>

          <p className="text-sm">
            Channels found: {channels.length}
          </p>
        </>
      )}

      {(message || error) && (
        <p className="break-all text-sm text-gray-700">
          {message || error?.message}
        </p>
      )}
    </div>
  );
}
