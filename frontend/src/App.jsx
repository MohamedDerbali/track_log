import React, { useState, useEffect } from 'react';
import RouteMap from './components/RouteMap';
import ELDLogDisplay from './components/ELDLogDisplay';
import { routeAPI } from './services/api';

function App() {
  const [formData, setFormData] = useState({
    current_location: '',
    pickup_location: '',
    dropoff_location: '',
    current_cycle_used: 0,
    driver_name: 'John Doe',
    carrier_name: 'ABC Trucking Co.',
    truck_number: 'T-101',
    trailer_number: 'TR-201'
  });

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.current_location || !formData.pickup_location || !formData.dropoff_location) {
      setError('Please fill in all location fields');
      return;
    }

    setLoading(true);
    setIsCalculating(true);
    setError(null);
    setCurrentStep(1);

    try {
      // Simulate step-by-step calculation with delays for better UX
      setTimeout(() => setCurrentStep(2), 1000);
      setTimeout(() => setCurrentStep(3), 2000);
      setTimeout(() => setCurrentStep(4), 3000);
      
      const response = await routeAPI.calculateRoute({
        current_location: formData.current_location,
        pickup_location: formData.pickup_location,
        dropoff_location: formData.dropoff_location,
        current_cycle_used: parseFloat(formData.current_cycle_used) || 0,
        driver_name: formData.driver_name,
        carrier_name: formData.carrier_name,
        truck_number: formData.truck_number,
        trailer_number: formData.trailer_number
      });
      
      setTimeout(() => {
        setResults(response);
        setCurrentStep(5);
      }, 500);
      
    } catch (err) {
      console.error('Error calculating route:', err);
      setError(err.error || 'An error occurred while calculating the route');
    } finally {
      setTimeout(() => {
        setLoading(false);
        setIsCalculating(false);
        setCurrentStep(1);
      }, 4500);
    }
  };

  const clearResults = () => {
    setResults(null);
    setError(null);
  };

  // Get current time for realistic display
  const [currentTime, setCurrentTime] = useState(new Date());
  
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const getStepMessage = () => {
    const steps = [
      { icon: '🗺️', text: 'Analyzing route coordinates...' },
      { icon: '⏰', text: 'Calculating HOS compliance...' },
      { icon: '📊', text: 'Generating ELD logs...' },
      { icon: '🚛', text: 'Optimizing fuel stops...' },
      { icon: '✅', text: 'Route planning complete!' }
    ];
    return steps[currentStep - 1] || steps[0];
  };

  return (
    <div className="container">
      {/* Live Status Bar */}
      <div style={{ marginTop: '3rem' }}>
        {/* Enhanced Header */}
        <div className="header">
          <h1>🚛 Truck Route Planner</h1>
          
          {/* Feature badges */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '1rem',
            marginTop: '1.5rem',
            flexWrap: 'wrap'
          }}>
            {['FMCSA Compliant', 'Real-time Maps', 'Auto ELD Logs', 'HOS Validation'].map((feature, index) => (
              <span key={index} style={{
                background: 'rgba(255, 255, 255, 0.2)',
                padding: '0.4rem 0.8rem',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: '500',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`
              }}>
                {feature}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="form-container">
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            {/* Location Fields */}
            <div className="form-group">
              <label htmlFor="current_location">Current Location *</label>
              <input
                type="text"
                id="current_location"
                name="current_location"
                value={formData.current_location}
                onChange={handleInputChange}
                placeholder="e.g., Chicago, IL"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pickup_location">Pickup Location *</label>
              <input
                type="text"
                id="pickup_location"
                name="pickup_location"
                value={formData.pickup_location}
                onChange={handleInputChange}
                placeholder="e.g., Atlanta, GA"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="dropoff_location">Dropoff Location *</label>
              <input
                type="text"
                id="dropoff_location"
                name="dropoff_location"
                value={formData.dropoff_location}
                onChange={handleInputChange}
                placeholder="e.g., Miami, FL"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="current_cycle_used">Current Cycle Used (Hours)</label>
              <input
                type="number"
                id="current_cycle_used"
                name="current_cycle_used"
                value={formData.current_cycle_used}
                onChange={handleInputChange}
                min="0"
                max="70"
                step="0.5"
                placeholder="0"
              />
            </div>

            {/* Driver Info */}
            <div className="form-group">
              <label htmlFor="driver_name">Driver Name</label>
              <input
                type="text"
                id="driver_name"
                name="driver_name"
                value={formData.driver_name}
                onChange={handleInputChange}
                placeholder="John Doe"
              />
            </div>

            <div className="form-group">
              <label htmlFor="carrier_name">Carrier Name</label>
              <input
                type="text"
                id="carrier_name"
                name="carrier_name"
                value={formData.carrier_name}
                onChange={handleInputChange}
                placeholder="ABC Trucking Co."
              />
            </div>

            <div className="form-group">
              <label htmlFor="truck_number">Truck Number</label>
              <input
                type="text"
                id="truck_number"
                name="truck_number"
                value={formData.truck_number}
                onChange={handleInputChange}
                placeholder="T-101"
              />
            </div>

            <div className="form-group">
              <label htmlFor="trailer_number">Trailer Number</label>
              <input
                type="text"
                id="trailer_number"
                name="trailer_number"
                value={formData.trailer_number}
                onChange={handleInputChange}
                placeholder="TR-201"
              />
            </div>
          </div>

          {/* Buttons */}
          <div style={{ textAlign: 'center' }}>
            <button type="submit" className="btn" disabled={loading}>
              {loading ? 'Calculating Route...' : 'Calculate Route & Generate Logs'}
            </button>
            {results && (
              <button type="button" className="btn" onClick={clearResults}>
                Clear Results
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error">
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Enhanced Loading Display */}
      {loading && (
        <div className="form-container" style={{
          background: 'rgba(0, 0, 0, 0.8)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          textAlign: 'center',
          color: '#fff'
        }}>
          <div className="loading">
            <div style={{ marginBottom: '2rem' }}>
              <div style={{
                fontSize: '3rem',
                marginBottom: '1rem',
                animation: 'bounce 1s infinite'
              }}>
                {getStepMessage().icon}
              </div>
              <h3 style={{ marginBottom: '1rem', color: '#fff' }}>
                {getStepMessage().text}
              </h3>
              
              {/* Progress Bar */}
              <div style={{
                width: '300px',
                height: '6px',
                background: 'rgba(255, 255, 255, 0.2)',
                borderRadius: '3px',
                margin: '2rem auto',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${(currentStep / 5) * 100}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #667eea, #764ba2)',
                  borderRadius: '3px',
                  transition: 'width 0.5s ease-out'
                }} />
              </div>
              
              <p style={{ opacity: 0.8, fontSize: '1rem' }}>
                Step {currentStep} of 5 - Processing your route...
              </p>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% {
            transform: translateY(0);
          }
          40% {
            transform: translateY(-10px);
          }
          60% {
            transform: translateY(-5px);
          }
        }
      `}</style>

      {/* Results */}
      {results && !loading && (
        <>
          {/* Enhanced Route Summary */}
          <div className="form-container" style={{ 
            marginTop: '2rem',
            background: 'rgba(255, 255, 255, 0.15)',
            animation: 'slideInFromBottom 0.6s ease-out'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '2rem'
            }}>
              <div style={{
                width: '50px',
                height: '4px',
                background: 'var(--success-gradient)',
                borderRadius: '2px',
                marginRight: '1rem'
              }} />
              <h3 style={{ color: '#fff', margin: 0, fontSize: '1.8rem', fontWeight: '700' }}>
                📊 Trip Summary
              </h3>
              <div style={{
                width: '50px',
                height: '4px',
                background: 'var(--success-gradient)',
                borderRadius: '2px',
                marginLeft: '1rem'
              }} />
            </div>
            
            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {[
                {
                  icon: '🛣️',
                  title: 'Total Distance',
                  value: `${results.route?.total_distance?.toFixed(0)} miles`,
                  gradient: 'var(--primary-gradient)',
                  delay: '0s'
                },
                {
                  icon: '⏱️',
                  title: 'Drive Time',
                  value: `${results.route?.estimated_drive_time?.toFixed(1)} hours`,
                  gradient: 'var(--secondary-gradient)',
                  delay: '0.1s'
                },
                {
                  icon: '☕',
                  title: 'Required Breaks',
                  value: `${results.required_breaks?.length || 0}`,
                  gradient: 'var(--warning-gradient)',
                  delay: '0.2s'
                },
                {
                  icon: '📋',
                  title: 'ELD Log Days',
                  value: `${results.eld_logs?.length || 0}`,
                  gradient: 'var(--danger-gradient)',
                  delay: '0.3s'
                }
              ].map((stat, index) => (
                <div key={index} style={{ 
                  background: `linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)`,
                  border: '1px solid rgba(255,255,255,0.2)',
                  padding: '2rem 1.5rem', 
                  borderRadius: '16px', 
                  textAlign: 'center',
                  backdropFilter: 'blur(10px)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.3s ease',
                  cursor: 'pointer',
                  animation: `slideInUp 0.6s ease-out ${stat.delay} both`
                }}
                className="stat-card">
                  <div style={{
                    fontSize: '2.5rem',
                    marginBottom: '1rem',
                    filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))'
                  }}>
                    {stat.icon}
                  </div>
                  <div style={{
                    color: '#fff',
                    fontWeight: '600',
                    marginBottom: '0.5rem',
                    fontSize: '1rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {stat.title}
                  </div>
                  <div style={{
                    fontSize: '2rem',
                    fontWeight: '800',
                    background: stat.gradient,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text'
                  }}>
                    {stat.value}
                  </div>
                  
                  <div style={{
                    position: 'absolute',
                    bottom: '0',
                    left: '0',
                    right: '0',
                    height: '4px',
                    background: stat.gradient
                  }} />
                </div>
              ))}
            </div>
            
            <style jsx>{`
              @keyframes slideInFromBottom {
                from {
                  opacity: 0;
                  transform: translateY(50px);
                }
                to {
                  opacity: 1;
                  transform: translateY(0);
                }
              }
              
              @keyframes slideInUp {
                from {
                  opacity: 0;
                  transform: translateY(30px) scale(0.9);
                }
                to {
                  opacity: 1;
                  transform: translateY(0) scale(1);
                }
              }
              
              .stat-card:hover {
                transform: translateY(-8px) scale(1.05);
                box-shadow: 0 20px 40px rgba(0,0,0,0.3);
              }
            `}</style>

            {/* Break Requirements */}
            {results.required_breaks && results.required_breaks.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <h4 style={{ color: '#333', marginBottom: '0.5rem' }}>Required Breaks:</h4>
                {results.required_breaks.map((breakItem, index) => (
                  <div key={index} style={{ 
                    background: '#fff3e0', 
                    padding: '0.5rem', 
                    margin: '0.25rem 0', 
                    borderRadius: '4px',
                    fontSize: '0.9rem'
                  }}>
                    <strong>{breakItem.type.replace('_', ' ').toUpperCase()}:</strong> {breakItem.reason}
                    <br />
                    <small>Duration: {breakItem.duration} hours | Timing: {breakItem.timing}</small>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Map and Logs */}
          <div className="results-container">
            <RouteMap mapData={results.map_data} />
            <ELDLogDisplay eldLogs={results.eld_logs} />
          </div>
        </>
      )}

    </div>
  );
}

export default App;
