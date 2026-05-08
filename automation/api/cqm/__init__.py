"""CQM (Sonar) integration package — Python port of the api-js CQM reporters.

Module layout:

* ``utils``     — env helpers, failure cleaning, datetime formatting.
* ``direct``    — SSH tunnel + MySQL publish (no AWS Secrets Manager).
* ``aws``       — AWS Secrets Manager + SSH tunnel + MySQL publish.
* ``reporter``  — orchestrator: route AWS-first → DIRECT fallback per env flags.
"""
