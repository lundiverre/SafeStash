import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [{ name: "label", type: "string" }, { name: "unlockAt", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "withdraw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getStash", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "owner", type: "address" }, { name: "label", type: "string" }, { name: "amount", type: "uint256" }, { name: "unlockAt", type: "uint256" }, { name: "withdrawn", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyStashes", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "totalStashes", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#86efac";

function StashCard({ id, onRefetch }: { id: bigint; onRefetch: () => void }) {
  const { data: stash } = useReadContract({ address: ADDR, abi: ABI, functionName: "getStash", args: [id] });
  const { writeContract, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  useEffect(() => { if (isSuccess) onRefetch(); }, [isSuccess]);
  if (!stash) return null;
  const s = stash as any;
  const now = Math.floor(Date.now() / 1000);
  const unlocked = now >= Number(s.unlockAt);
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${s.withdrawn ? "#475569" : unlocked ? ACCENT : "#fbbf24"}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <div style={{ fontWeight: 600, color: "#e2e8f0" }}>{s.label}</div>
        <span style={{ fontSize: 11, color: s.withdrawn ? "#64748b" : unlocked ? ACCENT : "#fbbf24" }}>
          {s.withdrawn ? "Withdrawn" : unlocked ? "🔓 Unlocked" : `🔒 ${formatDistanceToNow(Number(s.unlockAt))}`}
        </span>
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color: ACCENT, marginBottom: 8 }}>{formatUSDC(s.amount)} USDC</div>
      {!s.withdrawn && unlocked && (
        <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "withdraw", args: [id] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "6px 14px", background: ACCENT, color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>
          {isPending ? "..." : "Withdraw"}
        </button>
      )}
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [label, setLabel] = useState("");
  const [amount, setAmount] = useState("0.01");
  const [unlockDays, setUnlockDays] = useState(30);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalStashes" });
  const { data: myIds, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyStashes", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setLabel(""); setAmount("0.01"); setTxHash(undefined); } }, [isSuccess]);

  const ids = (myIds as bigint[]) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔐 SafeStash</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} stashes locked</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ background: "#1e293b", borderRadius: 12, padding: 20, marginBottom: 20 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#e2e8f0", marginBottom: 14 }}>Lock a New Stash</div>
          {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 16 }}>Connect wallet first</div> : (
            <>
              <input value={label} onChange={e => setLabel(e.target.value)} placeholder="Stash label (e.g. Emergency Fund)" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
              <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Amount (USDC)</div>
                  <input value={amount} onChange={e => setAmount(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "8px 10px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Lock for: <span style={{ color: ACCENT }}>{unlockDays}d</span></div>
                  <input type="range" min={1} max={3650} value={unlockDays} onChange={e => setUnlockDays(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT, marginTop: 8 }} />
                </div>
              </div>
              <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "deposit", args: [label, BigInt(Math.floor(Date.now() / 1000) + unlockDays * 86400)], value: parseEther(amount) }, { onSuccess: h => setTxHash(h) })} disabled={!label || isPending} style={{ width: "100%", padding: 12, background: label ? ACCENT : "#334155", color: label ? "#000" : "#fff", border: "none", borderRadius: 8, cursor: label ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                {isPending ? "Locking..." : isSuccess ? "✅ Stashed!" : `🔐 Lock ${amount} USDC for ${unlockDays} days`}
              </button>
            </>
          )}
        </div>

        {ids.length > 0 && (
          <div>
            <div style={{ fontSize: 14, color: "#94a3b8", marginBottom: 10 }}>Your stashes ({ids.length})</div>
            {ids.map(id => <StashCard key={id.toString()} id={id} onRefetch={refetch} />)}
          </div>
        )}
        {address && ids.length === 0 && <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No stashes yet. Lock your first one!</div>}
      </div>
    </div>
  );
}
