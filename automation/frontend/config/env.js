const path = require('path');
const dotenv = require('dotenv');

const envDir = path.resolve(__dirname, '..');
dotenv.config({ path: path.join(envDir, '.env'), quiet: true });
dotenv.config({ path: path.join(envDir, '.env.local'), quiet: true });

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}. Set it in .env`);
  }
  return value;
}

const env = {
  baseUrl: requireEnv('BASE_URL'),
  username: requireEnv('ORANGEHRM_USERNAME'),
  password: requireEnv('ORANGEHRM_PASSWORD'),
  newPassword: requireEnv('ORANGEHRM_NEW_PASSWORD'),
  adminSearchUsername: requireEnv('ADMIN_SEARCH_USERNAME'),
  adminTargetEmployeeName: requireEnv('ADMIN_TARGET_EMPLOYEE_NAME'),
  adminUpdatedUsername: requireEnv('ADMIN_UPDATED_USERNAME'),
  pimEmployeeFirstName: requireEnv('PIM_EMPLOYEE_FIRST_NAME'),
  pimEmployeeMiddleName: requireEnv('PIM_EMPLOYEE_MIDDLE_NAME'),
  pimEmployeeLastName: requireEnv('PIM_EMPLOYEE_LAST_NAME'),
  pimEmployeeId: requireEnv('PIM_EMPLOYEE_ID'),
  pimEmployeePhotoPath: requireEnv('PIM_EMPLOYEE_PHOTO_PATH'),
  buzzPostText: requireEnv('BUZZ_POST_TEXT'),
  buzzPhotoPath: requireEnv('BUZZ_PHOTO_PATH'),
  testRail: {
    enabled: (process.env.TESTRAIL_INTEGRATION || 'false').toLowerCase() === 'true',
    url: process.env.TESTRAIL_URL || '',
    username: process.env.TESTRAIL_USERNAME || '',
    password: process.env.TESTRAIL_PASSWORD || '',
    projectId: process.env.TESTRAIL_PROJECT_ID || '',
    projectName: process.env.TESTRAIL_PROJECT_NAME || '',
    runName: process.env.TESTRAIL_RUN_NAME || '',
    environment: process.env.TESTRAIL_ENVIRONMENT || '',
    testCasesFile: process.env.TESTRAIL_TESTCASES_FILE || ''
  },
  cqm: {
    enabled: ['1', 'true'].includes((process.env.CQM_INTEGRATION || '0').toLowerCase())
  },
  headless: (process.env.HEADLESS || 'false').toLowerCase() === 'true'
};

module.exports = { env };
