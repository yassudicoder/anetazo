"""Database models. Every row belongs to a workspace (tenant) except users' sessions and worker heartbeats.

    tenancy.py   Tenant (workspace), User, Session, KVState, PromptVersion, Payment (offline payment ledger)
    platform.py  Agent (+ versions), Pipeline (+ versions), PipelineRun, ContentItem, Connection, Dataset (+ records),
                 ApiKey, Membership, ExecutionEvent, Notification, UsageCounter, WebhookDelivery, WorkspaceAsset
    ops.py       Job, JobEvent, ModelRun, AuditLog, WorkerHeartbeat
    autoseo.brain.models: the workspace brain (memories, skills, chat sessions) — imported here so the tables exist
"""

from autoseo.models.ops import AuditLog, Job, JobEvent, ModelRun, WorkerHeartbeat
from autoseo.models.platform import (
    Agent,
    AgentVersion,
    ApiKey,
    Connection,
    ContentItem,
    Dataset,
    DatasetRecord,
    ExecutionEvent,
    Membership,
    Notification,
    Pipeline,
    PipelineRun,
    PipelineVersion,
    UsageCounter,
    WebhookDelivery,
    WorkspaceAsset,
)
from autoseo.models.tenancy import KVState, Payment, PromptVersion, Session, Tenant, User

__all__ = [
    "Agent",
    "AgentVersion",
    "ApiKey",
    "AuditLog",
    "Connection",
    "ContentItem",
    "Dataset",
    "DatasetRecord",
    "ExecutionEvent",
    "Job",
    "JobEvent",
    "KVState",
    "Membership",
    "ModelRun",
    "Notification",
    "Pipeline",
    "PipelineRun",
    "PipelineVersion",
    "PromptVersion",
    "Session",
    "Tenant",
    "UsageCounter",
    "User",
    "WebhookDelivery",
    "WorkerHeartbeat",
    "WorkspaceAsset",
]

import autoseo.brain.models  # noqa: E402,F401  (registers the brain tables on Base.metadata)
