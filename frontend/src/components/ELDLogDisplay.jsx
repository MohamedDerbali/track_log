import React from 'react';

const ELDLogDisplay = ({ eldLogs }) => {
  if (!eldLogs || eldLogs.length === 0) {
    return (
      <div className="logs-container">
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          height: '100%', 
          color: '#666' 
        }}>
          <p>No ELD logs available</p>
        </div>
      </div>
    );
  }

  const LogGrid = ({ log }) => {
    // Create 24-hour grid representation
    const hours = Array.from({ length: 24 }, (_, i) => i);
    
    // Create visual representation of the log
    const createLogBar = (entries) => {
      const bars = [];
      
      if (entries && entries.length > 0) {
        entries.forEach((entry, index) => {
          const startHour = entry.start_time || 0;
          const endHour = entry.end_time || startHour + (entry.duration || 0);
          const width = ((endHour - startHour) / 24) * 100;
          const left = (startHour / 24) * 100;
          
          let color = '#e0e0e0';
          switch (entry.duty_status) {
            case 'driving':
              color = '#ff4444';
              break;
            case 'on_duty_not_driving':
              color = '#ffaa00';
              break;
            case 'sleeper_berth':
              color = '#4444ff';
              break;
            case 'off_duty':
              color = '#44ff44';
              break;
            default:
              color = '#e0e0e0';
          }
          
          bars.push(
            <div
              key={index}
              style={{
                position: 'absolute',
                left: `${left}%`,
                width: `${width}%`,
                height: '100%',
                backgroundColor: color,
                border: '1px solid #fff',
                boxSizing: 'border-box'
              }}
              title={`${entry.duty_status}: ${entry.duration?.toFixed(1)}h - ${entry.location || ''}`}
            />
          );
        });
      }
      
      return bars;
    };

    return (
      <div style={{ margin: '1rem 0' }}>
        {/* Hour markers */}
        <div style={{ 
          display: 'flex', 
          fontSize: '0.7rem', 
          color: '#666', 
          marginBottom: '0.25rem' 
        }}>
          {hours.map((hour) => (
            <div key={hour} style={{ 
              flex: 1, 
              textAlign: 'center',
              borderLeft: hour % 6 === 0 ? '1px solid #ccc' : 'none'
            }}>
              {hour % 6 === 0 ? hour : ''}
            </div>
          ))}
        </div>
        
        {/* Log bars */}
        <div style={{ marginBottom: '1rem', color:"black !important" }}>
          {/* Off Duty */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.25rem' }}>
            <span style={{ width: '80px', fontSize: '0.8rem', color: '#333' }}>Off Duty</span>
            <div style={{ 
              position: 'relative', 
              flex: 1, 
              height: '20px', 
              backgroundColor: '#f0f0f0',
              border: '1px solid #ccc'
            }}>
              {createLogBar(log.log_entries?.filter(e => e.duty_status === 'off_duty'))}
            </div>
          </div>
          
          {/* Sleeper Berth */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.25rem' }}>
            <span style={{ width: '80px', fontSize: '0.8rem', color: '#333' }}>Sleeper</span>
            <div style={{ 
              position: 'relative', 
              flex: 1, 
              height: '20px', 
              backgroundColor: '#f0f0f0',
              border: '1px solid #ccc'
            }}>
              {createLogBar(log.log_entries?.filter(e => e.duty_status === 'sleeper_berth'))}
            </div>
          </div>
          
          {/* Driving */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.25rem' }}>
            <span style={{ width: '80px', fontSize: '0.8rem', color: '#333' }}>Driving</span>
            <div style={{ 
              position: 'relative', 
              flex: 1, 
              height: '20px', 
              backgroundColor: '#f0f0f0',
              border: '1px solid #ccc'
            }}>
              {createLogBar(log.log_entries?.filter(e => e.duty_status === 'driving'))}
            </div>
          </div>
          
          {/* On Duty Not Driving */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.25rem' }}>
            <span style={{ width: '80px', fontSize: '0.8rem', color: '#333' }}>On Duty</span>
            <div style={{ 
              position: 'relative', 
              flex: 1, 
              height: '20px', 
              backgroundColor: '#f0f0f0',
              border: '1px solid #ccc'
            }}>
              {createLogBar(log.log_entries?.filter(e => e.duty_status === 'on_duty_not_driving'))}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          fontSize: '0.7rem', 
          justifyContent: 'center',
          marginTop: '0.5rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ 
              width: '12px', 
              height: '12px', 
              backgroundColor: '#44ff44', 
              marginRight: '4px',
              border: '1px solid #ccc'
            }} />
            <span>Off Duty</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ 
              width: '12px', 
              height: '12px', 
              backgroundColor: '#4444ff', 
              marginRight: '4px',
              border: '1px solid #ccc'
            }} />
            <span>Sleeper</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ 
              width: '12px', 
              height: '12px', 
              backgroundColor: '#ff4444', 
              marginRight: '4px',
              border: '1px solid #ccc'
            }} />
            <span>Driving</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ 
              width: '12px', 
              height: '12px', 
              backgroundColor: '#ffaa00', 
              marginRight: '4px',
              border: '1px solid #ccc'
            }} />
            <span>On Duty</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="logs-container">
      <h3 style={{ color: '#fff', marginBottom: '1rem', fontWeight: '700' }}>Daily ELD Logs</h3>
      
      {eldLogs.map((log, index) => (
        <div key={log.id || index} className="eld-log">
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '1rem'
          }}>
            <h4>{log.log_date} - {log.driver_name}</h4>
            <div className={`compliance-status ${log.is_compliant ? 'compliant' : 'non-compliant'}`}>
              {log.is_compliant ? '✓ Compliant' : '⚠ Non-Compliant'}
            </div>
          </div>
          
          {/* Driver and Vehicle Info */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 1fr)', 
            gap: '1rem',
            marginBottom: '1rem',
            fontSize: '0.9rem',
            color: '#2d3748'
          }}>
            <div>
              <strong>Carrier:</strong> {log.carrier_name}<br />
              <strong>Driver:</strong> {log.driver_name}<br />
              <strong>Total Miles:</strong> {log.total_miles?.toFixed(0)} miles
            </div>
            <div>
              <strong>Truck:</strong> {log.truck_number || 'N/A'}<br />
              <strong>Trailer:</strong> {log.trailer_number || 'N/A'}<br />
              <strong>Shipping Docs:</strong> {log.shipping_docs || 'N/A'}
            </div>
          </div>

          {/* Hours Summary */}
          <div className="eld-log-grid" style={{ marginBottom: '1rem' }}>
            <div className="duty-hours">
              <strong>Off Duty</strong><br />
              {log.off_duty_hours?.toFixed(1)}h
            </div>
            <div className="duty-hours">
              <strong>Sleeper Berth</strong><br />
              {log.sleeper_berth_hours?.toFixed(1)}h
            </div>
            <div className="duty-hours">
              <strong>Driving</strong><br />
              {log.driving_hours?.toFixed(1)}h
            </div>
            <div className="duty-hours">
              <strong>On Duty</strong><br />
              {log.on_duty_not_driving_hours?.toFixed(1)}h
            </div>
          </div>

          {/* Visual Log Grid */}
          <LogGrid log={log} />

          {/* Compliance Message */}
          {log.compliance_message && (
            <div style={{ 
              marginTop: '0.5rem', 
              padding: '0.5rem',
              backgroundColor: log.is_compliant ? '#e8f5e8' : '#ffebee',
              color: log.is_compliant ? '#2e7d32' : '#c62828',
              borderRadius: '4px',
              fontSize: '0.9rem'
            }}>
              {log.compliance_message}
            </div>
          )}

          {/* Remarks */}
          {log.remarks && (
            <div style={{ 
              marginTop: '0.5rem',
              fontSize: '0.9rem',
              color: '#2d3748'
            }}>
              <strong>Remarks:</strong> {log.remarks}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default ELDLogDisplay;
