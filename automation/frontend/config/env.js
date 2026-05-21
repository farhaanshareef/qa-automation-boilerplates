const dotenv = require('dotenv');

dotenv.config({ quiet: true });

const env = {
  baseUrl: process.env.BASE_URL || 'https://opensource-demo.orangehrmlive.com',
  username: process.env.ORANGEHRM_USERNAME || 'Admin',
  password: process.env.ORANGEHRM_PASSWORD || 'admin123',
  newPassword: process.env.ORANGEHRM_NEW_PASSWORD || 'admin1234',
  adminSearchUsername: process.env.ADMIN_SEARCH_USERNAME || 'Admin',
  adminTargetEmployeeName: process.env.ADMIN_TARGET_EMPLOYEE_NAME || 'Johnn Cenaa',
  adminUpdatedUsername: process.env.ADMIN_UPDATED_USERNAME || 'John Newman',
  pimEmployeeFirstName: process.env.PIM_EMPLOYEE_FIRST_NAME || 'John',
  pimEmployeeMiddleName: process.env.PIM_EMPLOYEE_MIDDLE_NAME || 'C',
  pimEmployeeLastName: process.env.PIM_EMPLOYEE_LAST_NAME || 'Newman',
  pimEmployeeId: process.env.PIM_EMPLOYEE_ID || '6767',
  pimEmployeePhotoPath:
    process.env.PIM_EMPLOYEE_PHOTO_PATH ||
    'C:\\Users\\hashim.raza\\IdeaProjects\\OrangeHRM-Automation\\resources\\PROFILE.jpg',
  buzzPostText:
    process.env.BUZZ_POST_TEXT ||
    "I have bought a new Ferrari F50 today! Here's a pic of her.",
  buzzPhotoPath:
    process.env.BUZZ_PHOTO_PATH ||
    'C:\\Users\\hashim.raza\\IdeaProjects\\OrangeHRM-Automation\\resources\\f50.jpg',
  testRail: {
    enabled: (process.env.TESTRAIL_INTEGRATION || 'false').toLowerCase() === 'true',
    url: process.env.TESTRAIL_URL || '',
    username: process.env.TESTRAIL_USERNAME || '',
    password: process.env.TESTRAIL_PASSWORD || '',
    projectId: process.env.TESTRAIL_PROJECT_ID || '',
    projectName: process.env.TESTRAIL_PROJECT_NAME || 'sample project',
    runName: process.env.TESTRAIL_RUN_NAME || 'OrangeHRM Playwright Automated Run',
    environment: process.env.TESTRAIL_ENVIRONMENT || 'local',
    testCasesFile: process.env.TESTRAIL_TESTCASES_FILE || 'testcases.md'
  },
  cqm: {
    enabled: ['1', 'true'].includes((process.env.CQM_INTEGRATION || '0').toLowerCase())
  },
  headless: (process.env.HEADLESS || 'false').toLowerCase() === 'true'
};

module.exports = { env };
