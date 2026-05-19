'use strict';

// Convenience barrel — most code reaches into the subdirectory it needs, but
// this lets callers do `require('@hybrid/core')` (or the relative-path
// equivalent) and pick a handle off the resulting object.
module.exports = {
  env: require('./env/envLoader.cjs'),
  frameworks: require('./frameworks.cjs'),
  testrail: {
    client: require('./testrail/client.cjs'),
    config: require('./testrail/config.cjs'),
    mappingStore: require('./testrail/mappingStore.cjs'),
    importer: require('./testrail/importer.cjs'),
    mdParser: require('./testrail/mdParser.cjs'),
    schemaValidator: require('./testrail/schemaValidator.cjs'),
    runCreator: require('./testrail/runCreator.cjs'),
    resultPublisher: require('./testrail/resultPublisher.cjs'),
    publishRecords: require('./testrail/publishRecords.cjs'),
    junitParser: require('./testrail/junitParser.cjs')
  },
  cqm: {
    cqmDb: require('./cqm/cqmDb.cjs'),
    awsPublisher: require('./cqm/awsPublisher.cjs'),
    directPublisher: require('./cqm/directPublisher.cjs'),
    sshTunnel: require('./cqm/sshTunnel.cjs'),
    routing: require('./cqm/routing.cjs'),
    publishRecords: require('./cqm/publishRecords.cjs')
  },
  reporters: {
    records: require('./reporters/records.cjs')
  }
};
