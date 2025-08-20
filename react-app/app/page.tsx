export default function HomePage() {
  return (
    <div>
      <section className="hero">
        <h2>Track, Reduce, and Offset Your Carbon Footprint</h2>
        <p>Join our community in building a sustainable future. Calculate, visualize, and act on your CO₂ data with powerful, user-friendly tools designed for maximum impact.</p>
        <div className="spacer"></div>
        <a href="/calculate" className="btn btn-lg">Start Calculating</a>
      </section>

      <div className="spacer"></div>

      <section>
        <h2>Features</h2>
        <div className="spacer"></div>
        <div className="features">
          <div className="feature">
            <h3>Carbon Calculator</h3>
            <p>Simple inputs, fast results, realistic factors for accurate emissions tracking.</p>
          </div>
          <div className="feature">
            <h3>Data Visualization</h3>
            <p>Beautiful charts and trends to understand your environmental impact over time.</p>
          </div>
          <div className="feature">
            <h3>AI Recommendations</h3>
            <p>Smart, personalized suggestions to reduce your carbon footprint effectively.</p>
          </div>
          <div className="feature">
            <h3>Community Challenges</h3>
            <p>Participate in group challenges and compete with friends for sustainability.</p>
          </div>
          <div className="feature">
            <h3>Certificates</h3>
            <p>Earn and download certificates to celebrate your environmental achievements.</p>
          </div>
          <div className="feature">
            <h3>Progress Tracking</h3>
            <p>Monitor your journey with detailed reports and historical data analysis.</p>
          </div>
        </div>
      </section>
    </div>
  );
}