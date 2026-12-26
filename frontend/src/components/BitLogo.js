import React from 'react';
import bitLogoImg from '../assets/bit-logo.png';

/**
 * Official Bannari Amman Institute of Technology ("Stay Ahead") logo component.
 */
const BitLogo = ({ showFullText = false, compact = false, iconOnly = false, textOnly = false }) => {
  const imgElement = (
    <img
      src={bitLogoImg}
      alt="Bannari Amman Institute of Technology - Stay Ahead"
      style={{
        height: showFullText ? '88px' : compact ? '38px' : '48px',
        width: 'auto',
        maxWidth: iconOnly ? '56px' : '180px',
        objectFit: 'contain',
        display: 'block',
      }}
    />
  );

  if (iconOnly) {
    return <span className="d-inline-flex align-items-center justify-content-center">{imgElement}</span>;
  }

  if (showFullText) {
    return <div className="d-inline-flex flex-column align-items-center">{imgElement}</div>;
  }

  return (
    <div className="d-inline-flex align-items-center gap-2 min-w-0">
      {!textOnly && imgElement}
      <div className="lh-sm min-w-0">
        <div
          className="fw-bold text-dark text-truncate"
          style={{ fontSize: compact ? '0.84rem' : '0.96rem', letterSpacing: '0.01em' }}
        >
          MENTOR–MENTEE PORTAL
        </div>
        <div className="text-muted text-truncate" style={{ fontSize: '0.68rem' }}>
          Bannari Amman Institute of Technology
        </div>
      </div>
    </div>
  );
};

export default BitLogo;
