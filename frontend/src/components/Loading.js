import React from 'react';

const Loading = ({ message = 'Loading data...' }) => {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <div className="spinner-border text-primary mb-2" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
      <small>{message}</small>
    </div>
  );
};

export default Loading;

