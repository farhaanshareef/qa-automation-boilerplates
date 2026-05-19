'use strict';

// Reconciles a list of TestCaseDoc records against a TestRail project:
//   - missing sections are created
//   - existing cases (matched by refs OR title+section) are PATCHED via update_case
//   - new cases POSTed via add_case
// Writes the resulting automationId -> testRailCaseId mapping back to disk.

class CaseImporter {
  constructor({
    client,
    projectId,
    suiteId,
    mappingStore,
    templateId,
    customQanameId,
    titlePrefixWithId = false,
    logger = silentLogger()
  }) {
    if (!client) throw new Error('CaseImporter: client is required');
    if (!projectId) throw new Error('CaseImporter: projectId is required');
    if (!mappingStore) throw new Error('CaseImporter: mappingStore is required');
    this.client = client;
    this.projectId = projectId;
    this.suiteId = suiteId;
    this.mappingStore = mappingStore;
    this.templateId = templateId;
    this.customQanameId = customQanameId;
    this.titlePrefixWithId = titlePrefixWithId;
    this.logger = logger;
  }

  async importCases(testCases) {
    const sections = await this._ensureSections(testCases);
    const existingCases = await this.client.getCases(this.projectId, this.suiteId);
    const mapping = this.mappingStore.loadMapping();

    let created = 0;
    let updated = 0;

    for (const tc of testCases) {
      const sectionName = tc.section || tc.module;
      const section = sections.get(sectionName);
      if (!section) {
        this.logger.warn(`Skipping ${tc.caseId}: section "${sectionName}" not resolvable.`);
        continue;
      }

      const existing = this._findExisting(existingCases, tc, section.id);
      const payload = this._toPayload(tc);

      try {
        if (existing || mapping[tc.caseId]) {
          const caseId = existing ? existing.id : mapping[tc.caseId];
          try {
            const result = await this.client.updateCase(caseId, payload);
            mapping[tc.caseId] = (result && result.id) || caseId;
            updated += 1;
            this.logger.info(`UPDATED ${tc.caseId} (case ${mapping[tc.caseId]}) — "${tc.title}"`);
          } catch (updateError) {
            // Stale mapping (case deleted in TestRail) — recreate instead of failing silently.
            this.logger.warn(
              `${tc.caseId} update failed (${updateError.message}); creating a new case.`
            );
            delete mapping[tc.caseId];
            const result = await this.client.addCase(section.id, payload);
            mapping[tc.caseId] = result.id;
            existingCases.push(result);
            created += 1;
            this.logger.info(`CREATED ${tc.caseId} -> case ${result.id} — "${tc.title}"`);
          }
        } else {
          const result = await this.client.addCase(section.id, payload);
          mapping[tc.caseId] = result.id;
          existingCases.push(result);
          created += 1;
          this.logger.info(`CREATED ${tc.caseId} -> case ${result.id} — "${tc.title}"`);
        }
      } catch (error) {
        this.logger.warn(`${tc.caseId} FAILED: ${error.message}`);
      }
    }

    this.mappingStore.saveMapping(mapping);
    return { mapping, created, updated };
  }

  async _ensureSections(testCases) {
    const remoteSections = await this.client.getSections(this.projectId, this.suiteId);
    const byName = new Map((remoteSections || []).map((s) => [s.name, s]));
    const wanted = [...new Set(testCases.map((tc) => tc.section || tc.module).filter(Boolean))];

    for (const name of wanted) {
      if (!byName.has(name)) {
        const created = await this.client.addSection(this.projectId, this.suiteId ? { name, suite_id: this.suiteId } : { name });
        byName.set(name, created);
        this.logger.info(`Created section "${name}" (id=${created.id}).`);
      }
    }
    return byName;
  }

  _findExisting(existingCases, tc, sectionId) {
    return (existingCases || []).find((existingCase) => {
      const sameRef = String(existingCase.refs || '')
        .split(',')
        .map((ref) => ref.trim())
        .includes(tc.caseId);
      const sameTitleAndSection =
        existingCase.title === this._buildTitle(tc) && existingCase.section_id === sectionId;
      return sameRef || sameTitleAndSection;
    });
  }

  _buildTitle(tc) {
    if (this.titlePrefixWithId) {
      return `${tc.caseId} ${tc.title}`;
    }
    return tc.title;
  }

  _toPayload(tc) {
    const payload = {
      title: this._buildTitle(tc),
      refs: tc.references || tc.caseId
    };

    if (this.templateId !== undefined) payload.template_id = this.templateId;
    if (tc.typeId !== undefined) payload.type_id = tc.typeId;
    else payload.type_id = typeIdFor(tc.type);

    if (tc.priorityId !== undefined) payload.priority_id = tc.priorityId;
    else payload.priority_id = priorityIdFor(tc.priority || tc.label);

    const preconditions = buildPreconditions(tc);
    if (preconditions) payload.custom_preconds = preconditions;

    if (Array.isArray(tc.steps) && tc.steps.length > 0) {
      payload.custom_steps = tc.steps.join('\n');
    } else if (tc.stepsText) {
      payload.custom_steps = tc.stepsText;
    }

    if (tc.expectedResult) payload.custom_expected = tc.expectedResult;
    if (this.customQanameId !== undefined) payload.custom_qaname = this.customQanameId;
    return payload;
  }
}

function buildPreconditions(tc) {
  if (tc.preconditions) return tc.preconditions;
  const lines = [];
  if (tc.actor) lines.push(`Actor: ${tc.actor}`);
  if (tc.label) lines.push(`Label: ${tc.label}`);
  if (tc.description && tc.description !== tc.title) lines.push(`Description: ${tc.description}`);
  return lines.join('\n');
}

function typeIdFor(type) {
  const normalized = String(type || '').toLowerCase();
  if (normalized.includes('security')) return 8;
  if (normalized.includes('performance')) return 9;
  return 6;
}

function priorityIdFor(priority) {
  const normalized = String(priority || '').toLowerCase();
  if (normalized.includes('critical')) return 4;
  if (normalized.includes('high')) return 3;
  if (normalized.includes('low')) return 1;
  return 2;
}

function silentLogger() {
  return {
    info: () => {},
    warn: (msg) => process.stderr.write(`${msg}\n`)
  };
}

module.exports = CaseImporter;
module.exports.CaseImporter = CaseImporter;
