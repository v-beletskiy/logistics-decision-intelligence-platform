CREATE TABLE IF NOT EXISTS integration_inbox (
    consumer_id text NOT NULL,
    event_id uuid NOT NULL,
    processed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (consumer_id, event_id)
);

CREATE TABLE IF NOT EXISTS integration_outbox (
    event_id uuid PRIMARY KEY,
    envelope jsonb NOT NULL,
    enqueued_at timestamptz NOT NULL DEFAULT now(),
    published_at timestamptz
);

CREATE INDEX IF NOT EXISTS integration_outbox_pending
    ON integration_outbox (enqueued_at, event_id)
    WHERE published_at IS NULL;
