import React from 'react';

const Alert = ({ type = 'success', message, onClose }) => {
  if (!message) return null;

  return (
    <div className={`alert alert-${type}`}>
      <span>{message}</span>
      {onClose && (
        <button 
          onClick={onClose}
          style={{ 
            marginLeft: 'auto', 
            background: 'none', 
            border: 'none', 
            color: 'inherit', 
            cursor: 'pointer',
            fontSize: '18px'
          }}
        >
          &times;
        </button>
      )}
    </div>
  );
};

export default Alert;
