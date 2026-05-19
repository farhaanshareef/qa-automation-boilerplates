'use strict';

// Picks which CQM publish path to try first and whether to fall back.
//
// Precedence (matches both BE-Automation and Mobile-Automation behaviour):
//   1. CQM_DIRECT_DB=1               → DIRECT only, skip AWS
//   2. AWS env complete              → AWS first, fall back to DIRECT iff
//                                      DB_* populated AND CQM_DIRECT_DB ≠ 0
//   3. AWS incomplete + DB_* present → DIRECT only
//   4. neither                       → no usable path

const aws = require('./awsPublisher.cjs');
const direct = require('./directPublisher.cjs');

function decide() {
  const directAvailable = direct.directDbAvailable();
  const directForced = direct.directDbForced();
  const directForbidden = direct.directDbDisabledExplicitly();
  const awsReady = aws.awsPathConfigured();

  if (directForced) {
    return {
      primary: 'direct',
      fallback: null,
      reason: 'CQM_DIRECT_DB=1 forces direct DB; AWS path skipped.'
    };
  }
  if (awsReady) {
    return {
      primary: 'aws',
      fallback: directAvailable && !directForbidden ? 'direct' : null,
      reason:
        directAvailable && !directForbidden
          ? 'AWS configured (preferred); direct DB available as fallback.'
          : directForbidden
            ? 'AWS configured (preferred); direct fallback disabled by CQM_DIRECT_DB=0.'
            : 'AWS configured (preferred); no direct fallback (DB_* not set).'
    };
  }
  if (directAvailable && !directForbidden) {
    return {
      primary: 'direct',
      fallback: null,
      reason: 'AWS env incomplete; falling through to direct DB.'
    };
  }
  return {
    primary: null,
    fallback: null,
    reason:
      'Neither path is usable: AWS env incomplete and ' +
      (directForbidden
        ? 'direct DB explicitly disabled (CQM_DIRECT_DB=0).'
        : 'direct DB env (DB_HOST/USER/PASSWORD/NAME) not populated.')
  };
}

module.exports = { decide };
