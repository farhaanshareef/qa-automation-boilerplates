"""
CQM DB helper: connect via SSH tunnel and insert automation run / execution data.
Config is passed as a dict (from config.ini [SSH_Database] + [database]).
"""
from datetime import datetime

import pymysql
from sshtunnel import SSHTunnelForwarder


class DBHelper:
    """Connect to CQM database via SSH tunnel and perform inserts."""

    def __init__(self, config: dict):
        """
        Args:
            config: dict with keys (any case):
                ssh_host, ssh_user, ssh_pkey or ssh_pem_path,
                db_host or host, db_port or port (default 3306),
                db_user or user, db_pass or password, db_name or database
        """
        self.config = {k.lower(): v for k, v in config.items() if v is not None}
        self.tunnel = None
        self.conn = None

    def _get(self, *keys, default=None):
        for k in keys:
            v = self.config.get(k.lower())
            if v is not None:
                return v
        return default

    def connect(self):
        ssh_host = self._get("ssh_host")
        ssh_user = self._get("ssh_user")
        ssh_pkey = self._get("ssh_pkey", "ssh_pem_path")
        db_host = self._get("db_host", "host")
        db_port = int(self._get("db_port", "port") or 3306)
        db_user = self._get("db_user", "user")
        db_pass = self._get("db_pass", "password") or ""
        db_name = self._get("db_name", "database")
        if not all([ssh_host, ssh_user, ssh_pkey, db_host, db_user, db_name]):
            raise ValueError(
                "CQM config missing: need ssh_host, ssh_user, ssh_pkey/ssh_pem_path, "
                "host, user, database (and optionally port, password)"
            )
        try:
            self.tunnel = SSHTunnelForwarder(
                (ssh_host, 22),
                ssh_username=ssh_user,
                ssh_pkey=ssh_pkey,
                remote_bind_address=(db_host, db_port),
            )
            self.tunnel.start()
            local_port = self.tunnel.local_bind_port

            self.conn = pymysql.connect(
                host="127.0.0.1",
                port=local_port,
                user=db_user,
                password=db_pass,
                db=db_name,
                charset="utf8mb4",
                cursorclass=pymysql.cursors.DictCursor,
            )
        except Exception as e:
            print(f"Failed to connect to CQM DB: {e}")
            raise

    def close(self):
        if self.conn:
            try:
                self.conn.close()
            except Exception:
                pass
            self.conn = None
        if self.tunnel:
            try:
                self.tunnel.stop()
            except Exception:
                pass
            self.tunnel = None

    def insert_automation_run(self, data: dict) -> int:
        """
        Insert one row into automation_run. Returns the inserted row's ID.

        Expects data dict with:
        component_id, master_branch_commit_id, total_test_cases, total_test_passed,
        total_test_failed, total_test_skipped, execution_start_time, execution_end_time, executed_at
        """
        try:
            with self.conn.cursor() as cur:
                query = """
                    INSERT INTO automation_run (
                        component_id,
                        master_branch_commit_id,
                        total_test_cases,
                        total_test_passed,
                        total_test_failed,
                        total_test_skipped,
                        execution_start_time,
                        execution_end_time,
                        executed_at
                    ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                """
                cur.execute(
                    query,
                    (
                        data["component_id"],
                        data["master_branch_commit_id"],
                        data["total_test_cases"],
                        data["total_test_passed"],
                        data["total_test_failed"],
                        data["total_test_skipped"],
                        data["execution_start_time"],
                        data["execution_end_time"],
                        data["executed_at"],
                    ),
                )
                self.conn.commit()
                automation_run_id = cur.lastrowid
                print("Inserted into automation_run (id=%s)." % automation_run_id)
                return automation_run_id
        except Exception as e:
            print("Error inserting into automation_run: %s" % e)
            raise

    def insert_test_executions(self, test_details: list, automation_run_id: int) -> None:
        """
        Insert test execution rows into automation_execution.

        Args:
            test_details: list of dicts with test_case_id, test_case_name, test_case_status,
                failure_reason, test_start_time, test_end_time, recorded_at
            automation_run_id: FK from automation_run.id
        """
        try:
            with self.conn.cursor() as cur:
                for test in test_details:
                    query = """
                        INSERT INTO test_case_execution (
                            automation_run_id,
                            test_case_id,
                            test_case_name,
                            test_case_status,
                            failure_reason,
                            test_start_time,
                            test_end_time,
                            recorded_at
                        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    """
                    failure_reason = test.get("failure_reason") if test.get("test_case_status") == "failed" else None
                    cur.execute(
                        query,
                        (
                            automation_run_id,
                            test.get("test_case_id") or test.get("test_case_name") or "unknown",
                            test.get("test_case_name", ""),
                            test.get("test_case_status", "unknown"),
                            failure_reason,
                            test.get("test_start_time"),
                            test.get("test_end_time"),
                            test.get("recorded_at"),
                        ),
                    )
                self.conn.commit()
                print("Inserted %s test execution record(s)." % len(test_details))
        except Exception as e:
            print("Error inserting test executions: %s" % e)
            self.conn.rollback()
            raise
