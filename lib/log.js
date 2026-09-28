'use strict';

const crypto = require('crypto');

const MAX_ENTRIES = 200;

/** A bounded, persisted activity log: manual commands and scheduled runs, newest first. */
function createLog(store) {
  async function record(entry) {
    await store.mutate((s) => {
      if (!Array.isArray(s.log)) s.log = [];
      s.log.unshift({
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        status: 'ok',
        ...entry,
      });
      if (s.log.length > MAX_ENTRIES) s.log.length = MAX_ENTRIES;
    });
  }
  return { record };
}

module.exports = { createLog, MAX_ENTRIES };
