"use client";
import {useEffect,useMemo,useState} from "react";
type M={symbol:string;price:number;change24h:number;funding:number;mark:number;volume24h:number;volatility:number;spark:number[];anomaly:number};
const fmt=(n:number,d=2)=>n.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
const money=(n:number)=>"$"+fmt(n,n<1?5:n<100?3:2);
function Spark({data,up}:{data:number[];up:boolean}){
  if(data.length<2)return null;
  const min=Math.min(...data),max=Math.max(...data),w=110,h=30;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*w},${h-((v-min)/((max-min)||1))*h}`).join(" ");
  return <svg width={w} height={h}><polyline points={pts} fill="none" stroke={up?"#14f195":"#fb7185"} strokeWidth="1.8"/></svg>;
}
export default function Page(){
  const [markets,setMarkets]=useState<M[]>([]);const [ts,setTs]=useState(0);const [err,setErr]=useState("");
  const [sym,setSym]=useState("SOL");const [side,setSide]=useState<"long"|"short">("long");
  const [entry,setEntry]=useState(0);const [lev,setLev]=useState(10);const [margin,setMargin]=useState(1000);
  const [mmr,setMmr]=useState(0.5);const [move,setMove]=useState(5);
  async function load(){try{const r=await fetch("/api/markets");const d=await r.json();
    if(!d.ok)throw new Error(d.error||"fetch failed");setMarkets(d.markets);setTs(d.ts);setErr("");
    setEntry(prev=>prev||d.markets[0]?.price||0);}catch(e:any){setErr(String(e.message??e));}}
  useEffect(()=>{load();const id=setInterval(load,30000);return()=>clearInterval(id);},[]);
  const sel=markets.find(m=>m.symbol===sym);
  const liq=useMemo(()=>{if(!entry||!lev)return 0;const m=mmr/100;
    return side==="long"?entry*(1-1/lev)/(1-m):entry*(1+1/lev)/(1+m);},[entry,lev,mmr,side]);
  const dist=entry?Math.abs((liq-entry)/entry)*100:0;
  const notional=margin*lev;const size=entry?notional/entry:0;
  const pnlAt=(pct:number)=>{const px=entry*(1+pct/100);return (side==="long"?px-entry:entry-px)*size;};
  const fundingCost=sel?notional*(sel.funding/100)*(side==="long"?1:-1):0;
  const sorted=[...markets].sort((a,b)=>b.anomaly-a.anomaly);
  return(<div className="wrap">
    <div><span className="pill">Solana Perps &amp; Prediction Markets Hackathon</span><span className="pill">Live data · refresh 30s</span></div>
    <h1>Perp<span className="grad">Lens</span></h1>
    <p className="sub">A risk radar for Solana perpetuals traders. Perp venues on Solana (Drift, Phoenix, Jupiter Perps) move fast and liquidate faster — PerpLens puts live funding, realized volatility and an anomaly board next to a liquidation calculator and paper position simulator, so you size a trade knowing exactly where it dies.</p>
    {err&&<p className="neg">Live feed error: {err} — retrying automatically.</p>}
    {ts>0&&<p className="muted">Updated {new Date(ts).toLocaleTimeString()} · source: OKX SWAP public API (underlyings traded on Solana perp venues)</p>}

    <div className="card" style={{marginTop:16}}>
      <h2>⚠️ Anomaly board</h2>
      <p className="muted">Score blends extreme funding (crowded side paying up), 24h move and realized volatility. High score = liquidation-cascade weather.</p>
      <div style={{overflowX:"auto"}}><table><thead><tr><th>Market</th><th>Price</th><th>24h</th><th>Funding /8h</th><th>Vol (ann.)</th><th>48h</th><th>Anomaly</th></tr></thead>
      <tbody>{sorted.map(m=>(<tr key={m.symbol}>
        <td><b>{m.symbol}-PERP</b></td><td>{money(m.price)}</td>
        <td className={m.change24h>=0?"pos":"neg"}>{m.change24h>=0?"+":""}{fmt(m.change24h)}%</td>
        <td className={m.funding>=0?"pos":"neg"}>{m.funding>=0?"+":""}{fmt(m.funding,4)}%</td>
        <td>{fmt(m.volatility,0)}%</td><td><Spark data={m.spark} up={m.change24h>=0}/></td>
        <td><span className={"badge "+(m.anomaly>=55?"hot":m.anomaly>=30?"warm":"cool")}>{m.anomaly}</span></td></tr>))}
      </tbody></table></div>
      {!markets.length&&!err&&<p className="muted">Loading live markets…</p>}
    </div>

    <div className="grid">
      <div className="card">
        <h2>🧮 Liquidation calculator</h2>
        <p className="muted">Isolated-margin estimate with maintenance margin. Pick a market to load its live price as entry.</p>
        <div className="row">
          <div><label>Market</label><select value={sym} onChange={e=>{setSym(e.target.value);const m=markets.find(x=>x.symbol===e.target.value);if(m)setEntry(m.price);}}>
            {markets.map(m=><option key={m.symbol} value={m.symbol}>{m.symbol}-PERP</option>)}</select></div>
          <div><label>Side</label><select value={side} onChange={e=>setSide(e.target.value as any)}>
            <option value="long">Long</option><option value="short">Short</option></select></div>
          <div><label>Entry price ($)</label><input type="number" step="any" value={entry} onChange={e=>setEntry(parseFloat(e.target.value)||0)}/></div>
          <div><label>Leverage (×)</label><input type="number" min={1} max={100} value={lev} onChange={e=>setLev(Math.max(1,parseFloat(e.target.value)||1))}/></div>
          <div><label>Margin ($)</label><input type="number" value={margin} onChange={e=>setMargin(parseFloat(e.target.value)||0)}/></div>
          <div><label>Maintenance margin (%)</label><input type="number" step="0.1" value={mmr} onChange={e=>setMmr(parseFloat(e.target.value)||0)}/></div>
        </div>
        <p className="muted" style={{marginTop:14}}>Estimated liquidation price</p>
        <div className="big neg">{money(liq)}</div>
        <p className="muted">{fmt(dist)}% away from entry · position {fmt(size,4)} {sym} · notional ${fmt(notional,0)}
        {sel&&<> · funding at current rate: <b className={fundingCost>0?"neg":"pos"}>{fundingCost>0?"pay":"receive"} ${fmt(Math.abs(fundingCost))}/8h</b></>}</p>
      </div>

      <div className="card">
        <h2>📄 Paper position simulator</h2>
        <p className="muted">Same position, stressed. Drag the price move and read PnL before risking a cent — no wallet, no deposit.</p>
        <label>Price move: {move>0?"+":""}{move}% → {money(entry*(1+move/100))}</label>
        <input type="range" min={-30} max={30} step={0.5} value={move} onChange={e=>setMove(parseFloat(e.target.value))} style={{padding:0}}/>
        <div className={"big "+(pnlAt(move)>=0?"pos":"neg")}>{pnlAt(move)>=0?"+":"−"}${fmt(Math.abs(pnlAt(move)))}</div>
        <p className="muted">ROE {margin?fmt(pnlAt(move)/margin*100,1):"0"}% on ${fmt(margin,0)} margin
        {((side==="long"&&entry*(1+move/100)<=liq)||(side==="short"&&entry*(1+move/100)>=liq))&&<b className="neg"> · 💀 liquidated at this move</b>}</p>
        <table><thead><tr><th>Move</th><th>Price</th><th>PnL</th></tr></thead><tbody>
          {[-20,-10,-5,-2,2,5,10,20].map(p=>(<tr key={p}><td>{p>0?"+":""}{p}%</td><td>{money(entry*(1+p/100))}</td>
          <td className={pnlAt(p)>=0?"pos":"neg"}>{pnlAt(p)>=0?"+":"−"}${fmt(Math.abs(pnlAt(p)))}</td></tr>))}
        </tbody></table>
      </div>
    </div>

    <div className="card" style={{marginTop:16}}>
      <h2>Why Solana, why now</h2>
      <p className="muted">Perps are Solana's fastest-growing trading surface, but retail risk tooling lags the venues: funding flips, volatility spikes and crowded longs cascade into liquidations with no warning layer. PerpLens is that layer — a read-only, no-wallet risk terminal today, and a natural fit for Solana's sub-second, low-fee execution as an alerts + keeper companion tomorrow (funding-flip alerts, auto-deleverage warnings, prediction-market odds vs perp-implied probability).</p>
    </div>
    <footer>Built during the Solana Perps &amp; Prediction Markets Hackathon (Dec 2026) by Ryugujiken. Read-only analytics — not financial advice, no custody, no wallet connection. Liquidation math is an isolated-margin estimate; venue rules differ.</footer>
  </div>);
}
