"""TestRail integration package — Python port of the api-js TestRail layer.

Module layout:

* ``client``         — HTTP client for the TestRail v2 API (`requests` based).
* ``parser``         — markdown test-case parser (importer source).
* ``validator``      — schema-style validation for parsed test cases.
* ``mapping_store``  — JSON read/write for ``caseMapping.json`` and ``runContext.json``.
* ``importer``       — create/update TestRail sections + cases from parsed markdown.
* ``run_creator``    — create a fresh TestRail run and persist its id.
* ``publisher``      — POST results to ``add_results_for_cases``.
* ``config``         — typed config loader from environment variables.
* ``publish``        — high-level orchestration: records → TestRail.
"""
