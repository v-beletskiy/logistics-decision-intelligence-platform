/* This file is generated from JSON Schema. Do not edit it manually. */

export interface IntegrationEventEnvelopeV1 {
  specversion: "1.0";
  id: string;
  source: string;
  type: string;
  subject: string;
  time: string;
  dataschema: string;
  tenantid: string;
  data: {
    [k: string]: unknown;
  };
}
