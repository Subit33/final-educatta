import React from 'react';
import './BarChart.css';

const BarChart = ({ data, title, color = '#1976d2' }) => {
  // Find the maximum value to scale the bars
  const maxValue = Math.max(...data.map(item => item.count), 1);

  return (
    <div className="bar-chart">
      <h4 className="chart-title">{title}</h4>
      <div className="chart-container">
        {data.map((item, index) => (
          <div key={index} className="chart-bar-container">
            <div className="chart-bar-wrapper">
              <div 
                className="chart-bar" 
                style={{ 
                  height: `${(item.count / maxValue) * 100}%`,
                  backgroundColor: color 
                }}
              ></div>
            </div>
            <div className="chart-label">
              <span className="chart-value">{item.count}</span>
              <span className="chart-category">{item.status || item.sign_up_status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BarChart;