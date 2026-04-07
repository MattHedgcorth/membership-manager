import React from 'react';

const LoadingSpinner = ({ message = 'Working...' }) => {
  return (
    <div className="loading-overlay">
      <div className="spinner"></div>
      <p>{message}</p>
    </div>
  );
};

export default LoadingSpinner;
