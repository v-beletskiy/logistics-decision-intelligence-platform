/** Types generated for queries found in "src/bounded-contexts/operational-workspace/modules/shipment/infra/persistence/repository/queries/shipment.insert.sql" */
import { PreparedQuery } from '@pgtyped/runtime';

export type DateOrString = Date | string;

/** 'InsertShipment' parameters type */
export interface IInsertShipmentParams {
  deliveryBuildingNumber: string;
  deliveryCity: string;
  deliveryCompleted: boolean;
  deliveryCountry: string;
  deliveryEndAt: DateOrString;
  deliveryLatitude: number;
  deliveryLongitude: number;
  deliveryPostalCode: string;
  deliveryStartAt: DateOrString;
  deliveryStateOrRegion?: string | null | void;
  deliveryStreet: string;
  dimensionUnit: string;
  height: number;
  id: string;
  length: number;
  pickupBuildingNumber: string;
  pickupCity: string;
  pickupCompleted: boolean;
  pickupCountry: string;
  pickupEndAt: DateOrString;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupPostalCode: string;
  pickupStartAt: DateOrString;
  pickupStateOrRegion?: string | null | void;
  pickupStreet: string;
  status: string;
  tenantId: string;
  weightUnit: string;
  weightValue: number;
  width: number;
}

/** 'InsertShipment' return type */
export type IInsertShipmentResult = void;

/** 'InsertShipment' query type */
export interface IInsertShipmentQuery {
  params: IInsertShipmentParams;
  result: IInsertShipmentResult;
}

const insertShipmentIR: any = {"usedParamSet":{"tenantId":true,"id":true,"status":true,"pickupCompleted":true,"deliveryCompleted":true,"pickupCountry":true,"pickupStateOrRegion":true,"pickupCity":true,"pickupStreet":true,"pickupBuildingNumber":true,"pickupPostalCode":true,"pickupLatitude":true,"pickupLongitude":true,"pickupStartAt":true,"pickupEndAt":true,"deliveryCountry":true,"deliveryStateOrRegion":true,"deliveryCity":true,"deliveryStreet":true,"deliveryBuildingNumber":true,"deliveryPostalCode":true,"deliveryLatitude":true,"deliveryLongitude":true,"deliveryStartAt":true,"deliveryEndAt":true,"weightValue":true,"weightUnit":true,"length":true,"width":true,"height":true,"dimensionUnit":true},"params":[{"name":"tenantId","required":true,"transform":{"type":"scalar"},"locs":[{"a":136,"b":145},{"a":868,"b":877}]},{"name":"id","required":true,"transform":{"type":"scalar"},"locs":[{"a":880,"b":883}]},{"name":"status","required":true,"transform":{"type":"scalar"},"locs":[{"a":937,"b":944}]},{"name":"pickupCompleted","required":true,"transform":{"type":"scalar"},"locs":[{"a":947,"b":963}]},{"name":"deliveryCompleted","required":true,"transform":{"type":"scalar"},"locs":[{"a":966,"b":984}]},{"name":"pickupCountry","required":true,"transform":{"type":"scalar"},"locs":[{"a":990,"b":1004}]},{"name":"pickupStateOrRegion","required":false,"transform":{"type":"scalar"},"locs":[{"a":1007,"b":1026}]},{"name":"pickupCity","required":true,"transform":{"type":"scalar"},"locs":[{"a":1029,"b":1040}]},{"name":"pickupStreet","required":true,"transform":{"type":"scalar"},"locs":[{"a":1043,"b":1056}]},{"name":"pickupBuildingNumber","required":true,"transform":{"type":"scalar"},"locs":[{"a":1059,"b":1080}]},{"name":"pickupPostalCode","required":true,"transform":{"type":"scalar"},"locs":[{"a":1083,"b":1100}]},{"name":"pickupLatitude","required":true,"transform":{"type":"scalar"},"locs":[{"a":1106,"b":1121}]},{"name":"pickupLongitude","required":true,"transform":{"type":"scalar"},"locs":[{"a":1124,"b":1140}]},{"name":"pickupStartAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":1143,"b":1157}]},{"name":"pickupEndAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":1160,"b":1172}]},{"name":"deliveryCountry","required":true,"transform":{"type":"scalar"},"locs":[{"a":1178,"b":1194}]},{"name":"deliveryStateOrRegion","required":false,"transform":{"type":"scalar"},"locs":[{"a":1197,"b":1218}]},{"name":"deliveryCity","required":true,"transform":{"type":"scalar"},"locs":[{"a":1221,"b":1234}]},{"name":"deliveryStreet","required":true,"transform":{"type":"scalar"},"locs":[{"a":1237,"b":1252}]},{"name":"deliveryBuildingNumber","required":true,"transform":{"type":"scalar"},"locs":[{"a":1255,"b":1278}]},{"name":"deliveryPostalCode","required":true,"transform":{"type":"scalar"},"locs":[{"a":1281,"b":1300}]},{"name":"deliveryLatitude","required":true,"transform":{"type":"scalar"},"locs":[{"a":1306,"b":1323}]},{"name":"deliveryLongitude","required":true,"transform":{"type":"scalar"},"locs":[{"a":1326,"b":1344}]},{"name":"deliveryStartAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":1347,"b":1363}]},{"name":"deliveryEndAt","required":true,"transform":{"type":"scalar"},"locs":[{"a":1366,"b":1380}]},{"name":"weightValue","required":true,"transform":{"type":"scalar"},"locs":[{"a":1386,"b":1398}]},{"name":"weightUnit","required":true,"transform":{"type":"scalar"},"locs":[{"a":1401,"b":1412}]},{"name":"length","required":true,"transform":{"type":"scalar"},"locs":[{"a":1415,"b":1422}]},{"name":"width","required":true,"transform":{"type":"scalar"},"locs":[{"a":1425,"b":1431}]},{"name":"height","required":true,"transform":{"type":"scalar"},"locs":[{"a":1434,"b":1441}]},{"name":"dimensionUnit","required":true,"transform":{"type":"scalar"},"locs":[{"a":1444,"b":1458}]}],"statement":"WITH next_reference AS (\n  INSERT INTO operational_workspace.reference_counters AS counter (tenant_id, resource, last_number)\n  VALUES (:tenantId!, 'SHIPMENT', 1001)\n  ON CONFLICT (tenant_id, resource) DO UPDATE SET last_number = counter.last_number + 1\n  RETURNING last_number\n)\nINSERT INTO operational_workspace.shipments\n  (tenant_id, id, reference, status, pickup_completed, delivery_completed,\n   pickup_country, pickup_state_or_region, pickup_city, pickup_street, pickup_building_number, pickup_postal_code,\n   pickup_latitude, pickup_longitude, pickup_start_at, pickup_end_at,\n   delivery_country, delivery_state_or_region, delivery_city, delivery_street, delivery_building_number, delivery_postal_code,\n   delivery_latitude, delivery_longitude, delivery_start_at, delivery_end_at,\n   weight_value, weight_unit, length, width, height, dimension_unit)\nVALUES\n  (:tenantId!, :id!, (SELECT 'SH-' || last_number FROM next_reference), :status!, :pickupCompleted!, :deliveryCompleted!,\n   :pickupCountry!, :pickupStateOrRegion, :pickupCity!, :pickupStreet!, :pickupBuildingNumber!, :pickupPostalCode!,\n   :pickupLatitude!, :pickupLongitude!, :pickupStartAt!, :pickupEndAt!,\n   :deliveryCountry!, :deliveryStateOrRegion, :deliveryCity!, :deliveryStreet!, :deliveryBuildingNumber!, :deliveryPostalCode!,\n   :deliveryLatitude!, :deliveryLongitude!, :deliveryStartAt!, :deliveryEndAt!,\n   :weightValue!, :weightUnit!, :length!, :width!, :height!, :dimensionUnit!)"};

/**
 * Query generated from SQL:
 * ```
 * WITH next_reference AS (
 *   INSERT INTO operational_workspace.reference_counters AS counter (tenant_id, resource, last_number)
 *   VALUES (:tenantId!, 'SHIPMENT', 1001)
 *   ON CONFLICT (tenant_id, resource) DO UPDATE SET last_number = counter.last_number + 1
 *   RETURNING last_number
 * )
 * INSERT INTO operational_workspace.shipments
 *   (tenant_id, id, reference, status, pickup_completed, delivery_completed,
 *    pickup_country, pickup_state_or_region, pickup_city, pickup_street, pickup_building_number, pickup_postal_code,
 *    pickup_latitude, pickup_longitude, pickup_start_at, pickup_end_at,
 *    delivery_country, delivery_state_or_region, delivery_city, delivery_street, delivery_building_number, delivery_postal_code,
 *    delivery_latitude, delivery_longitude, delivery_start_at, delivery_end_at,
 *    weight_value, weight_unit, length, width, height, dimension_unit)
 * VALUES
 *   (:tenantId!, :id!, (SELECT 'SH-' || last_number FROM next_reference), :status!, :pickupCompleted!, :deliveryCompleted!,
 *    :pickupCountry!, :pickupStateOrRegion, :pickupCity!, :pickupStreet!, :pickupBuildingNumber!, :pickupPostalCode!,
 *    :pickupLatitude!, :pickupLongitude!, :pickupStartAt!, :pickupEndAt!,
 *    :deliveryCountry!, :deliveryStateOrRegion, :deliveryCity!, :deliveryStreet!, :deliveryBuildingNumber!, :deliveryPostalCode!,
 *    :deliveryLatitude!, :deliveryLongitude!, :deliveryStartAt!, :deliveryEndAt!,
 *    :weightValue!, :weightUnit!, :length!, :width!, :height!, :dimensionUnit!)
 * ```
 */
export const insertShipment = new PreparedQuery<IInsertShipmentParams,IInsertShipmentResult>(insertShipmentIR);
