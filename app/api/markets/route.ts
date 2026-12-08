export const dynamic = "force-dynamic";
// Live perp market data from OKX public API (no key): SWAP tickers,
// funding rate, 1H candles for realized volatility. Solana-ecosystem
// symbols first — the underlyings traded on Solana perp venues
// (Drift, Phoenix, Jupiter Perps).
const SYMBOLS = ["SOL","JUP","PYTH","WIF","BONK","RAY","RENDER","JTO","BTC","ETH"];
async function j(u:string){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw new Error(u+" "+r.status);const d=await r.json();if(d.code!=="0")throw new Error(u+" code "+d.code);return d.data;}
export async function GET(){
  try{
    const tickers=await j("https://www.okx.com/api/v5/market/tickers?instType=SWAP");
    const tmap=new Map(tickers.map((t:any)=>[t.instId,t]));
    const markets=await Promise.all(SYMBOLS.map(async s=>{
      const inst=`${s}-USDT-SWAP`;const t:any=tmap.get(inst);
      let funding=0,vol=0,spark:number[]=[];
      try{const f=await j(`https://www.okx.com/api/v5/public/funding-rate?instId=${inst}`);
        funding=parseFloat(f[0]?.fundingRate??"0")*100;}catch{}
      try{const k=await j(`https://www.okx.com/api/v5/market/candles?instId=${inst}&bar=1H&limit=49`);
        const closes=k.map((c:any)=>parseFloat(c[4])).reverse();spark=closes;
        const rets=closes.slice(1).map((c:number,i:number)=>Math.log(c/closes[i]));
        const mean=rets.reduce((a:number,b:number)=>a+b,0)/rets.length;
        const sd=Math.sqrt(rets.reduce((a:number,b:number)=>a+(b-mean)**2,0)/rets.length);
        vol=sd*Math.sqrt(24*365)*100;}catch{}
      const price=parseFloat(t?.last??"0"),open=parseFloat(t?.open24h??"0");
      const change=open?((price-open)/open)*100:0;
      const anomaly=Math.min(100,Math.round(Math.abs(funding)*900+Math.abs(change)*2.2+Math.max(0,vol-60)*0.25));
      return {symbol:s,price,change24h:change,funding,mark:price,
        volume24h:parseFloat(t?.volCcy24h??"0"),volatility:vol,spark,anomaly};
    }));
    return Response.json({ok:true,ts:Date.now(),source:"OKX SWAP public API",markets});
  }catch(e:any){return Response.json({ok:false,error:String(e?.message??e)},{status:502});}
}
