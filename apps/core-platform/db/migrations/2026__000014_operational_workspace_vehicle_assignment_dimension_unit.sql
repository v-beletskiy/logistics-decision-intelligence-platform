ALTER TABLE operational_workspace.vehicle_compartments
  DROP CONSTRAINT vehicle_compartments_dimension_unit_check,
  ADD CONSTRAINT vehicle_compartments_dimension_unit_check CHECK (
    dimension_unit IN ('CENTIMETER', 'MILLIMETER', 'INCH', 'METER')
  );

ALTER TABLE operational_workspace.assignment_shipments
  DROP CONSTRAINT assignment_shipments_dimension_unit_check,
  ADD CONSTRAINT assignment_shipments_dimension_unit_check CHECK (
    dimension_unit IN ('CENTIMETER', 'MILLIMETER', 'INCH', 'METER')
  );
