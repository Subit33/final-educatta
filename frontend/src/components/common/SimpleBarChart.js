import React from 'react';
import './SimpleBarChart.css';

const SimpleBarChart = ({ data, title, color = 'var(--color-primary)' }) => {
  if (!data || data.length === 0) {
    return (
      <div className="simple-bar-chart">
        <h4 className="chart-title">{title}</h4>
        <p className="chart-no-data">No data available</p>
      </div>
    );
  }

  // Find the maximum value to scale the bars
  const maxValue = Math.max(...data.map(item => item.count), 1);

  return (
    <div className="simple-bar-chart">
      <h4 className="chart-title">{title}</h4>
      <div className="chart-container">
        {data.map((item, index) => (
          <div key={index} className="chart-bar-container">
            <div className="chart-bar-wrapper">
              <div 
                className="chart-bar" 
                style={{ 
                  width: `${(item.count / maxValue) * 100}%`,
                  backgroundColor: color 
                }}
              ></div>
            </div>
            <div className="chart-label">
              <span className="chart-value">{item.count}</span>
              <span className="chart-category">{item.status || item.sign_up_status || 'Unknown'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SimpleBarChart;