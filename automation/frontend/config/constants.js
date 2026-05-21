const routes = {
  loginPath: '/web/index.php/auth/login',
  changePasswordPath: '/web/index.php/pim/updatePassword',
  adminUserManagementPath: '/web/index.php/admin/viewSystemUsers',
  pimModulePath: '/web/index.php/pim/viewPimModule',
  pimAddEmployeePath: '/web/index.php/pim/addEmployee',
  buzzPath: '/web/index.php/buzz/viewBuzz',
  dashboardUrlPattern: /.*\/dashboard\/index/,
  dashboardUrlFragment: '/dashboard/index',
  changePasswordUrlPattern: /.*\/pim\/updatePassword/,
  changePasswordUrlFragment: '/pim/updatePassword',
  adminUserManagementUrlPattern: /.*\/admin\/viewSystemUsers/,
  adminUserEditUrlPattern: /.*\/admin\/saveSystemUser\/\d+/,
  adminUserManagementUrlFragment: '/admin/viewSystemUsers',
  pimEmployeeListUrlPattern: /.*\/pim\/viewEmployeeList/,
  pimAddEmployeeUrlPattern: /.*\/pim\/addEmployee/,
  pimPersonalDetailsUrlPattern: /.*\/pim\/viewPersonalDetails\/empNumber\/\d+/,
  pimPersonalDetailsUrlFragment: '/pim/viewPersonalDetails',
  buzzUrlPattern: /.*\/buzz\/viewBuzz/,
  buzzUrlFragment: '/buzz/viewBuzz'
};

const timeouts = {
  defaultTimeoutMs: 10_000,
  defaultNavigationTimeoutMs: 15_000
};

module.exports = {
  routes,
  timeouts
};
