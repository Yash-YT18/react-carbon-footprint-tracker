"use client";

import { useEffect, useState } from 'react';

export default function CalculatePage() {
  const [distance, setDistance] = useState<string>("");
  const [electricity, setElectricity] = useState<string>("");
  const [food, setFood] = useState<string>("Veg");
  const [resultsVisible, setResultsVisible] = useState(false);
  const [travelCO2, setTravelCO2] = useState(0);
  const [electricityCO2, setElectricityCO2] = useState(0);
  const [foodCO2, setFoodCO2] = useState(0);
  const [totalCO2, setTotalCO2] = useState(0);
  const [tips, setTips] = useState<string[]>([]);
  const [habits, setHabits] = useState<string[]>([]);

  const calc = async () => {
    const d = parseFloat(distance) || 0;
    const e = parseFloat(electricity) || 0;
    // Basic factors (placeholder; align with your JS later):
    const travel = d * 0.12; // kg/km
    const elec = e * 0.92;   // kg/kWh
    const foodFactor = food === 'Veg' ? 2 : food === 'Mixed' ? 3 : 4; // daily kg

    const total = travel + elec + foodFactor;
    const t = Number(travel.toFixed(2));
    const el = Number(elec.toFixed(2));
    const f = Number(foodFactor.toFixed(2));
    const ttl = Number(total.toFixed(2));
    setTravelCO2(t);
    setElectricityCO2(el);
    setFoodCO2(f);
    setTotalCO2(ttl);
    setResultsVisible(true);

    try {
      const mod = await import('../../lib/data');
      await mod.saveCarbonData({ travel_co2: t, electricity_co2: el, food_co2: f, total_co2: ttl });
    } catch (e) {
      console.error('Save failed', e);
    }
  };

  const refreshTips = () => {
    const newTips = [
      'Use public transport or carpool when possible',
      'Switch to LED lighting and turn off unused devices',
      'Choose seasonal, local produce and reduce red meat',
    ];
    setTips(newTips);
  };

  const startHabits = () => {
    setHabits([
      'Walk 5,000+ steps and avoid short car trips',
      'Unplug chargers when not in use',
      'Plan 3 veggie meals this week',
    ]);
  };

  useEffect(() => {
    // Load default tips initially
    refreshTips();
  }, []);

  return (
    <div className="card">
      <h2>🌱 Calculate Your CO₂ Emissions</h2>
      <p className="muted">Enter your daily activities to get personalized carbon footprint insights.</p>
      <div className="spacer" />

      <label htmlFor="distance">Travel Distance (km)</label>
      <input type="number" id="distance" placeholder="e.g., 10" inputMode="decimal" value={distance} onChange={(e)=>setDistance(e.target.value)} />

      <label htmlFor="electricity">Electricity Usage (kWh)</label>
      <input type="number" id="electricity" placeholder="e.g., 5" inputMode="decimal" value={electricity} onChange={(e)=>setElectricity(e.target.value)} />

      <label htmlFor="food">Diet Type</label>
      <select id="food" value={food} onChange={(e)=>setFood(e.target.value)}>
        <option value="Veg">Veg</option>
        <option value="Mixed">Mixed</option>
        <option value="Non-Veg">Non-Veg</option>
      </select>

      <div className="spacer" />
      <button className="btn btn-lg" onClick={calc} style={{ width: '100%' }}>Calculate My Footprint</button>

      {resultsVisible && (
        <div id="resultsSection" className="results" aria-live="polite">
          <div className="spacer" />

          <div className="card" aria-label="Calculation results">
            <h3 style={{ marginTop: 0 }}>Your CO₂ Results</h3>
            <p style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 12px' }}>{totalCO2} kg total</p>
            <div className="stat-grid">
              <div className="stat">
                <div className="stat-title">Travel</div>
                <div className="stat-value"><span>{travelCO2}</span> kg</div>
              </div>
              <div className="stat">
                <div className="stat-title">Electricity</div>
                <div className="stat-value"><span>{electricityCO2}</span> kg</div>
              </div>
              <div className="stat">
                <div className="stat-title">Food</div>
                <div className="stat-value"><span>{foodCO2}</span> kg</div>
              </div>
            </div>
          </div>

          <div className="spacer" />

          <div className="card" aria-label="AI recommendations">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>🤖 AI-Powered Recommendations</h3>
              <button className="btn btn-outline" onClick={refreshTips}>Refresh tips</button>
            </div>
            <p className="muted" style={{ margin: '8px 0 0' }}>Actionable tips to reduce environmental impact.</p>
            <ul style={{ margin: '10px 0 0 18px' }}>
              {tips.map((t,i)=> <li key={i}>{t}</li>)}
            </ul>
          </div>

          <div className="spacer" />

          <div className="card" aria-label="AI-Powered Habit Coach">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0 }}>🎯 AI-Powered Habit Coach</h3>
              <button className="btn btn-outline" onClick={startHabits}>Start</button>
            </div>
            <p className="muted" style={{ margin: '8px 0 0' }}>Personalized daily habits based on your footprint.</p>
            <ul style={{ margin: '10px 0 0 18px' }}>
              {habits.map((h,i)=> <li key={i}>{h}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}