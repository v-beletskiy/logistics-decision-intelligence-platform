import * as assert from "node:assert/strict";
import { test } from "node:test";
import type { ConfirmChannel, Message } from "amqplib";
import {
  integrationEventId,
  type IntegrationEventId,
} from "@logistics-decision-intelligence/integration-events";

import type { AppConfig } from "../../../../config/app-config.js";
import type { RabbitMqConnection } from "../../rabbitmq/connection.js";
import type { RabbitMqTopologyProvisioner } from "../../rabbitmq/topology-provisioner.js";
import type { ClaimedOutboxEvent } from "./outbox-store.js";
import type { OutboxStore } from "./outbox-store.js";
import { RabbitMqOutboxPublisher } from "./rabbitmq-outbox-publisher.js";

test("claims consecutive PostgreSQL batches and confirms each RabbitMQ batch once", async () => {
  const pages = [[claim("event-1"), claim("event-2")], [claim("event-3")]];
  const claimLimits: number[] = [];
  const published: string[] = [];
  const marked: string[] = [];
  let confirms = 0;

  const publisher = new RabbitMqOutboxPublisher(
    config(),
    {
      enqueueMany: async () => undefined,
      claimPendingBatch: async (limit: number) => {
        claimLimits.push(limit);
        return pages.shift() ?? [];
      },
      markPublished: async (eventId: string) => {
        marked.push(eventId);
        return true;
      },
      reschedule: async () => true,
    } as OutboxStore,
    connection({
      publish: (_exchange: string, _routingKey: string, content: Buffer) => {
        published.push(
          (JSON.parse(content.toString()) as { readonly id: string }).id,
        );
        return true;
      },
      waitForConfirms: async () => {
        confirms += 1;
      },
    }),
    topologyProvisioner(),
    new Set(),
  );

  const result = await publisher.publishPending();

  assert.deepEqual(claimLimits, [2, 2]);
  assert.deepEqual(published, [
    eventIdFor("event-1"),
    eventIdFor("event-2"),
    eventIdFor("event-3"),
  ]);
  assert.deepEqual(marked, [
    eventIdFor("event-1"),
    eventIdFor("event-2"),
    eventIdFor("event-3"),
  ]);
  assert.equal(confirms, 2);
  assert.deepEqual(result, {
    batchesProcessed: 2,
    itemsProcessed: 3,
    reachedBatchLimit: false,
  });
});

test("reschedules the claimed batch and stops draining when confirms fail", async () => {
  const pages = [[claim("event-1"), claim("event-2")], [claim("event-3")]];
  const rescheduled: string[] = [];
  let loads = 0;

  const publisher = new RabbitMqOutboxPublisher(
    config(),
    {
      enqueueMany: async () => undefined,
      claimPendingBatch: async () => {
        loads += 1;
        return pages.shift() ?? [];
      },
      markPublished: async () => {
        throw new Error("must not mark an unconfirmed event");
      },
      reschedule: async (eventId: string) => {
        rescheduled.push(eventId);
        return true;
      },
    } as OutboxStore,
    connection({
      publish: () => true,
      waitForConfirms: async () => {
        throw new Error("broker channel closed");
      },
    }),
    topologyProvisioner(),
    new Set(),
  );

  await assert.rejects(publisher.publishPending(), /broker channel closed/);

  assert.equal(loads, 1);
  assert.deepEqual(rescheduled, [eventIdFor("event-1"), eventIdFor("event-2")]);
});

test("continues immediately when a bounded drain ends with a full batch", async () => {
  const pages = [[claim("event-1"), claim("event-2")], [claim("event-3")]];
  let loads = 0;
  let complete!: () => void;
  const completed = new Promise<void>((resolve) => {
    complete = resolve;
  });

  const publisher = new RabbitMqOutboxPublisher(
    config(1),
    {
      enqueueMany: async () => undefined,
      claimPendingBatch: async () => {
        loads += 1;
        return pages.shift() ?? [];
      },
      markPublished: async (eventId: string) => {
        if (eventId === eventIdFor("event-3")) {
          complete();
        }
        return true;
      },
      reschedule: async () => true,
    } as OutboxStore,
    connection({
      publish: () => true,
      waitForConfirms: async () => undefined,
    }),
    topologyProvisioner(),
    new Set(),
  );

  publisher.onModuleInit();
  try {
    await withTimeout(completed, 1_000);
  } finally {
    await publisher.onModuleDestroy();
  }

  assert.equal(loads, 2);
});

test("retries an unrouted mandatory event without retrying routed events", async () => {
  const mandatoryType = "test.required.v1";
  const request = claim("event-1");
  const ordinary = claim("event-2");
  const pages = [[{
    ...request,
    event: { ...request.event, type: mandatoryType },
  }, ordinary]];
  const marked: string[] = [];
  const rescheduled: string[] = [];
  let onReturn: ((message: Message) => void) | undefined;
  const broker: RabbitMqConnection = {
    createConfirmChannel: async () => ({
      on: (name: string, handler: (message: Message) => void) => {
        if (name === "return") onReturn = handler;
      },
      off: () => { onReturn = undefined; },
      once: () => undefined,
      publish: (_exchange: string, _key: string, _body: Buffer, options: { mandatory: boolean }) => {
        if (options.mandatory) {
          onReturn?.({ properties: { messageId: request.event.id } } as Message);
        }
        return true;
      },
      waitForConfirms: async () => undefined,
    } as unknown as ConfirmChannel),
  } as RabbitMqConnection;
  const publisher = new RabbitMqOutboxPublisher(
    config(),
    {
      claimPendingBatch: async () => pages.shift() ?? [],
      markPublished: async (id: string) => { marked.push(id); return true; },
      reschedule: async (id: string) => { rescheduled.push(id); return true; },
    } as unknown as OutboxStore,
    broker,
    topologyProvisioner(),
    new Set([mandatoryType]),
  );

  await publisher.publishPending();

  assert.deepEqual(marked, [ordinary.event.id]);
  assert.deepEqual(rescheduled, [request.event.id]);
});

function config(outboxMaxBatchesPerDrain = 10): AppConfig {
  return {
    messaging: {
      retryBaseDelayMs: 1_000,
      outboxBatchSize: 2,
      outboxMaxBatchesPerDrain,
      outboxPollIntervalMs: 5_000,
    },
  } as unknown as AppConfig;
}

function claim(eventName: string): ClaimedOutboxEvent {
  const eventId = eventIdFor(eventName);
  return {
    event: {
      specversion: "1.0",
      id: eventId,
      source: "urn:logistics-decision-intelligence:test",
      type: "test.event.v1",
      subject: `event/${eventId}`,
      time: "2026-08-03T00:00:00.000Z",
      dataschema: "urn:logistics-decision-intelligence:test:event:v1",
      tenantid: "e75a6194-423a-4e59-94f1-0876fc583a0b",
      data: {},
    },
    lockToken: `lock-${eventId}`,
  };
}

function eventIdFor(eventName: string): IntegrationEventId {
  const eventNumber = Number(eventName.replace("event-", ""));
  return integrationEventId(
    `00000000-0000-4000-8000-${eventNumber.toString().padStart(12, "0")}`,
  );
}

function connection(
  channel: Pick<ConfirmChannel, "publish" | "waitForConfirms">,
): RabbitMqConnection {
  const completeChannel = {
    ...channel,
    close: async () => undefined,
    on: () => completeChannel,
    off: () => completeChannel,
    once: () => completeChannel,
  } as unknown as ConfirmChannel;
  return {
    createConfirmChannel: async () => completeChannel,
  } as RabbitMqConnection;
}

function topologyProvisioner(): RabbitMqTopologyProvisioner {
  return {
    assertExchanges: async () => undefined,
    assertSubscription: async () => undefined,
  } as RabbitMqTopologyProvisioner;
}

async function withTimeout(operation: Promise<void>, timeoutMs: number) {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("Timed out waiting for the outbox drain.")),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
