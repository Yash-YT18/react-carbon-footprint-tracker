"use client";
import { useEffect, useState } from "react";

function number(n: any, d = 0) {
  const v = Number(n);
  return Number.isFinite(v) ? v.toFixed(d) : "--";
}

function catColor(name: "good"|"satisfactory"|"moderate"|"ufs"|"poor"|"verypoor"|"severe"|"muted") {
  const map: Record<string,{bg:string,text:string}> = {
    good: { bg: "#d1fae5", text: "#064e3b" },
    satisfactory: { bg: "#e0f2fe", text: "#0c4a6e" },
    moderate: { bg: "#fef3c7", text: "#78350f" },
    ufs: { bg: "#fde68a", text: "#7c2d12" },
    poor: { bg: "#fecaca", text: "#7f1d1d" },
    verypoor: { bg: "#fca5a5", text: "#7f1d1d" },
    severe: { bg: "#ef4444", text: "#111827" },
    muted: { bg: "#e5e7eb", text: "#374151" },
  };
  return map[name] || map.muted;
}

function aqiCategory(aqi: number) {
  if (!Number.isFinite(aqi)) return { label: "--", color: catColor("muted"), note: "" };
  if (aqi <= 50) return { label: "Good", color: catColor("good"), note: "Air quality is good." };
  if (aqi <= 100) return { label: "Satisfactory", color: catColor("satisfactory"), note: "Air quality is satisfactory." };
  if (aqi <= 200) return { label: "Moderate", color: catColor("moderate"), note: "Some pollutants may pose a concern for sensitive groups." };
  if (aqi <= 300) return { label: "Poor", color: catColor("poor"), note: "Members of sensitive groups may experience health effects." };
  if (aqi <= 400) return { label: "Very Poor", color: catColor("verypoor"), note: "Health effects may be experienced; reduce prolonged outdoor exertion." };
  return { label: "Severe", color: catColor("severe"), note: "Serious health effects; avoid outdoor exertion." };
}

export default function AQIClient() {
  const [loading, setLoading] = useState(false);
  const [lat, setLat] = useState<string>("");
  const [lon, setLon] = useState<string>("");
  const [aqi, setAqi] = useState<number | null>(null);
  const [label, setLabel] = useState<string>("Choose a city or use your location.");
  const [cat, setCat] = useState(aqiCategory(NaN));
  const [pollutants, setPollutants] = useState<Record<string, any>>({});

  const loadOpenMeteo = async (lat: string, lon: string) => {
    // Fallback (no key)
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 0, 0);
    const startStr = start.toISOString().split("T")[0];
    const endStr = end.toISOString().split("T")[0];
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,ozone,nitrogen_dioxide,sulphur_dioxide&start_date=${startStr}&end_date=${endStr}`;
    const res = await fetch(url);
    const data = await res.json();
    const pm25 = data?.hourly?.pm2_5?.[12];
    const pm10 = data?.hourly?.pm10?.[12];
    // crude index proxy just to show UI
    const proxyAqi = Math.max(Number(pm25||0)*2, Number(pm10||0));
    setAqi(Number.isFinite(proxyAqi) ? Math.round(proxyAqi) : null);
    setPollutants({ pm25, pm10, no2: data?.hourly?.nitrogen_dioxide?.[12], o3: data?.hourly?.ozone?.[12], so2: data?.hourly?.sulphur_dioxide?.[12], co: data?.hourly?.carbon_monoxide?.[12] });
  };

  const load = async () => {
    try {
      setLoading(true);
      const L = lat || localStorage.getItem("aqi:lastLat") || "28.6139";
      const N = lon || localStorage.getItem("aqi:lastLon") || "77.2090";
      localStorage.setItem("aqi:lastLat", L);
      localStorage.setItem("aqi:lastLon", N);
      setLabel(`Lat ${L}, Lon ${N}`);

      // Try WAQI
      const token = process.env.NEXT_PUBLIC_WAQI_TOKEN;
      if (token) {
        const url = `https://api.waqi.info/feed/geo:${L};${N}/?token=${token}`;
        const res = await fetch(url);
        if (res.ok) {
          const d = await res.json();
          if (d?.status === "ok") {
            const val = Number(d?.data?.aqi);
            setAqi(Number.isFinite(val) ? Math.round(val) : null);
            setPollutants({
              pm25: d?.data?.iaqi?.pm25?.v,
              pm10: d?.data?.iaqi?.pm10?.v,
              no2: d?.data?.iaqi?.no2?.v,
              o3: d?.data?.iaqi?.o3?.v,
              so2: d?.data?.iaqi?.so2?.v,
              co: d?.data?.iaqi?.co?.v,
            });
            return;
          }
        }
      }

      // Try OWM
      const owm = process.env.NEXT_PUBLIC_OWM_API_KEY;
      if (owm) {
        const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${L}&lon=${N}&appid=${owm}`;
        const res = await fetch(url);
        if (res.ok) {
          const d = await res.json();
          const idx = Number(d?.list?.[0]?.main?.aqi);
          if (idx) {
            // Map 1..5 -> label scale proxy
            setAqi(idx * 50);
            setPollutants({ pm25: d?.list?.[0]?.components?.pm2_5, pm10: d?.list?.[0]?.components?.pm10, no2: d?.list?.[0]?.components?.no2, o3: d?.list?.[0]?.components?.o3, so2: d?.list?.[0]?.components?.so2, co: d?.list?.[0]?.components?.co });
            return;
          }
        }
      }

      // Fallback: Open‑Meteo
      await loadOpenMeteo(L, N);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    setCat(aqiCategory(aqi ?? NaN));
  }, [aqi]);

  return (
    <div className="card" style={{ padding: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0 }}>Air Quality Index</h2>
        <div style={{ display: "flex", gap: 8 }}>
          <input className="input" placeholder="lat" value={lat} onChange={(e)=>setLat(e.target.value)} style={{ width: 120 }} />
          <input className="input" placeholder="lon" value={lon} onChange={(e)=>setLon(e.target.value)} style={{ width: 120 }} />
          <button className="btn btn-outline" onClick={load}>Refresh</button>
        </div>
      </div>
      <p className="muted" style={{ marginTop: 6 }}>{label}</p>

      <div style={{ position: "relative" }}>
        {loading && (
          <div style={{position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.05)", borderRadius:16, zIndex:2}}>
            <div style={{ width:28, height:28, border:"3px solid var(--border-primary)", borderTopColor:"var(--primary-500)", borderRadius:"50%", animation:"spin 0.9s linear infinite"}} />
          </div>
        )}
        <div style={{ display:"flex", alignItems:"center", gap: 16 }}>
          <div style={{ display:"flex", alignItems:"center", gap: 12 }}>
            <div style={{ minWidth: 110, height: 110, borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 42, fontWeight: 800, background: cat.color.bg, color: cat.color.text, boxShadow: "var(--shadow-md)" }}>{aqi ?? "--"}</div>
            <div className="muted" style={{ fontWeight: 800, fontSize: 18 }}>{cat.label}</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800 }}> AQI: {cat.label}</div>
            <div className="muted">{cat.note}</div>
          </div>
        </div>
      </div>

      <div className="spacer" />

      <div className="stat-grid">
        <div className="stat"><div className="stat-title">PM2.5</div><div className="stat-value"><span>{number(pollutants.pm25,1)}</span> µg/m³</div></div>
        <div className="stat"><div className="stat-title">PM10</div><div className="stat-value"><span>{number(pollutants.pm10,1)}</span> µg/m³</div></div>
        <div className="stat"><div className="stat-title">NO₂</div><div className="stat-value"><span>{number(pollutants.no2,1)}</span> µg/m³</div></div>
        <div className="stat"><div className="stat-title">O₃</div><div className="stat-value"><span>{number(pollutants.o3,1)}</span> µg/m³</div></div>
        <div className="stat"><div className="stat-title">SO₂</div><div className="stat-value"><span>{number(pollutants.so2,1)}</span> µg/m³</div></div>
        <div className="stat"><div className="stat-title">CO</div><div className="stat-value"><span>{number(pollutants.co,1)}</span> µg/m³</div></div>
      </div>
    </div>
  );
}