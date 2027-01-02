import { RouteStatus } from "../../route/domain/route.aggregate.js";

interface Place {
  readonly street: string;
  readonly buildingNumber: string;
  readonly postalCode: string;
  readonly latitude: number;
  readonly longitude: number;
}

/** Real cities with invented addresses. */
const places = {
  Amiens: place("Rue de la Vallée", "18", "80000", 49.894, 2.296),
  Arras: place("Rue des Rosati", "44", "62000", 50.291, 2.777),
  Auxerre: place("Avenue de la Turgotine", "7", "89000", 47.798, 3.574),
  Avallon: place("Rue de Lyon", "31", "89200", 47.49, 3.908),
  Beauvais: place("Rue de Clermont", "102", "60000", 49.43, 2.081),
  Blois: place("Rue André Boulle", "9", "41000", 47.586, 1.336),
  "Bonneuil-sur-Marne": place("Route de Stains", "12", "94380", 48.774, 2.488),
  Chartres: place("Rue Jean Perrin", "5", "28000", 48.444, 1.489),
  "Château-Thierry": place("Avenue de l'Europe", "20", "02400", 49.046, 3.403),
  Compiègne: place("Rue du Four Saint-Jacques", "3", "60200", 49.418, 2.826),
  Dijon: place("Rue de Cracovie", "26", "21000", 47.322, 5.042),
  Étampes: place("Rue des Epinants", "14", "91150", 48.434, 2.161),
  Évreux: place("Rue Jacquard", "8", "27000", 49.024, 1.151),
  Fontainebleau: place("Rue Grande", "61", "77300", 48.405, 2.702),
  Gennevilliers: place(
    "Route Principale du Port",
    "33",
    "92230",
    48.933,
    2.294,
  ),
  "Le Havre": place("Quai de la Garonne", "2", "76600", 49.494, 0.108),
  "Le Mans": place("Rue de Belle-Île", "17", "72000", 48.006, 0.2),
  Lille: place("Rue de Cambrai", "140", "59000", 50.629, 3.057),
  Mantes: place("Rue des Garennes", "11", "78200", 48.991, 1.717),
  Meaux: place("Rue de la Bauve", "23", "77100", 48.961, 2.879),
  Orléans: place("Rue de la Lionne", "6", "45000", 47.903, 1.909),
  Pithiviers: place("Avenue du 8 Mai", "15", "45300", 48.172, 2.252),
  Reims: place("Rue Robert Fulton", "19", "51100", 49.258, 4.032),
  "Roissy-en-France": place(
    "Rue de la Belle Étoile",
    "95",
    "95700",
    49.004,
    2.517,
  ),
  Rouen: place("Boulevard Maritime", "38", "76000", 49.443, 1.099),
  Rungis: place("Rue de la Tour", "4", "94150", 48.757, 2.352),
  Sens: place("Rue de Sancey", "27", "89100", 48.198, 3.283),
  Soissons: place("Avenue de Reims", "52", "02200", 49.382, 3.324),
  Tours: place("Rue Édouard Vaillant", "73", "37000", 47.394, 0.685),
  Troyes: place("Rue des Gayettes", "10", "10000", 48.297, 4.074),
  Vernon: place("Rue de l'Industrie", "1", "27200", 49.093, 1.485),
} as const satisfies Record<string, Place>;

export type City = keyof typeof places;

function place(
  street: string,
  buildingNumber: string,
  postalCode: string,
  latitude: number,
  longitude: number,
): Place {
  return { street, buildingNumber, postalCode, latitude, longitude };
}


type Dimensions = readonly [length: number, width: number, height: number];

export interface DemoVehicle {
  readonly registrationNumber: string;
  readonly name: string;
  readonly maxWeightKg: number;
  readonly maxVolumeM3: number;
  readonly cargoSpaceMeters: Dimensions;
}

export const demoVehicles: readonly DemoVehicle[] = [
  vehicle("GK-218-ZT", "Renault Master", 1_300, 13, [4.2, 1.75, 1.8]),
  vehicle("FS-904-LB", "Iveco Daily", 3_200, 20, [4.9, 2, 2.05]),
  vehicle("HB-351-QC", "Renault D 12t", 6_500, 45, [7.4, 2.45, 2.5]),
  vehicle("GA-667-NM", "Mercedes Actros", 24_000, 90, [13.6, 2.45, 2.7]),
  vehicle("HD-120-VR", "Volvo FL 16t", 9_800, 52, [8.5, 2.45, 2.5]),
  vehicle("GR-482-KE", "MAN TGL", 6_200, 44, [7.2, 2.45, 2.5]),
  vehicle("HC-775-PS", "DAF LF", 10_400, 50, [8.2, 2.45, 2.5]),
  vehicle("FX-039-WD", "Scania P", 14_000, 60, [9.8, 2.45, 2.5]),
  vehicle("HE-506-BT", "Volvo FE", 15_500, 62, [10.1, 2.45, 2.5]),
  vehicle("GV-913-JH", "Iveco Eurocargo", 8_900, 48, [7.8, 2.45, 2.5]),
];

function vehicle(
  registrationNumber: string,
  name: string,
  maxWeightKg: number,
  maxVolumeM3: number,
  cargoSpaceMeters: Dimensions,
): DemoVehicle {
  return {
    registrationNumber,
    name,
    maxWeightKg,
    maxVolumeM3,
    cargoSpaceMeters,
  };
}

/** Invented names, as first and last name. */
export const demoDrivers = [
  ["Amélie", "Garnier"],
  ["Karim", "Belaïd"],
  ["Sofia", "Marques"],
  ["Thomas", "Lefèvre"],
  ["Inès", "Roussel"],
  ["Mateusz", "Nowak"],
  ["Claire", "Dubois"],
  ["Youssef", "Haddad"],
  ["Paul", "Renaud"],
  ["Elena", "Popescu"],
] as const satisfies readonly (readonly [string, string])[];

export type DemoShipment = readonly [
  from: City,
  to: City,
  weightKg: number,
  volumeM3: number,
];

export interface DemoRoute {
  readonly status: RouteStatus;
  /** Relative to the creation of the tenant, so the data never looks old. */
  readonly startsInHours: number;
  /** Position in `demoVehicles` and `demoDrivers`. */
  readonly crew?: number;
  readonly shipments: readonly DemoShipment[];
  /** Stops in driving order, as shipment position and operation. */
  readonly stops: readonly `${number}${"P" | "D"}`[];
}

/**
 * Ordered by start, because references are numbered in this order. The planned
 * routes with a crew drive a detour, so the optimizer finds a better order.
 */
export const demoRoutes: readonly DemoRoute[] = [
  {
    status: RouteStatus.Completed,
    startsInHours: -51,
    crew: 2,
    shipments: [
      ["Bonneuil-sur-Marne", "Troyes", 590, 6],
    ],
    stops: ["0P", "0D"],
  },
  {
    status: RouteStatus.Completed,
    startsInHours: -28,
    crew: 1,
    shipments: [
      ["Roissy-en-France", "Soissons", 530, 8],
      ["Meaux", "Reims", 667, 8.7],
    ],
    stops: ["0P", "1P", "0D", "1D"],
  },
  {
    status: RouteStatus.Cancelled,
    startsInHours: -25,
    shipments: [
      ["Rungis", "Tours", 500, 3],
    ],
    stops: ["0P", "0D"],
  },
  {
    status: RouteStatus.InProgress,
    startsInHours: -2,
    crew: 3,
    shipments: [
      ["Rungis", "Chartres", 1_780, 7],
      ["Étampes", "Le Mans", 517, 7.7],
    ],
    stops: ["0P", "1P", "0D", "1D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 3,
    crew: 4,
    shipments: [
      ["Gennevilliers", "Amiens", 1_720, 3],
      ["Beauvais", "Lille", 1_857, 3.7],
      ["Compiègne", "Arras", 594, 4.4],
    ],
    stops: ["0P", "2P", "1P", "2D", "0D", "1D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 5,
    crew: 5,
    shipments: [
      ["Rungis", "Étampes", 1_840, 5],
      ["Pithiviers", "Orléans", 577, 5.7],
    ],
    stops: ["0P", "1P", "0D", "1D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 18,
    crew: 6,
    shipments: [
      ["Roissy-en-France", "Soissons", 1_570, 8],
      ["Compiègne", "Reims", 1_707, 8.7],
      ["Meaux", "Château-Thierry", 1_844, 3.4],
    ],
    stops: ["0P", "1P", "2P", "0D", "2D", "1D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 31,
    crew: 7,
    shipments: [
      ["Bonneuil-sur-Marne", "Auxerre", 1_450, 6],
      ["Fontainebleau", "Troyes", 1_587, 6.7],
      ["Sens", "Dijon", 1_724, 7.4],
      ["Troyes", "Avallon", 1_861, 8.1],
    ],
    stops: ["0P", "2P", "1P", "1D", "3P", "0D", "3D", "2D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 42,
    crew: 8,
    shipments: [
      ["Gennevilliers", "Évreux", 1_390, 8],
      ["Mantes", "Rouen", 1_527, 8.7],
      ["Vernon", "Le Havre", 1_664, 3.4],
    ],
    stops: ["0P", "2P", "1P", "0D", "1D", "2D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 54,
    crew: 9,
    shipments: [
      ["Rungis", "Orléans", 1_300, 5],
      ["Étampes", "Blois", 1_437, 5.7],
      ["Chartres", "Tours", 1_574, 6.4],
    ],
    stops: ["0P", "2P", "1P", "0D", "1D", "2D"],
  },
  {
    status: RouteStatus.Planned,
    startsInHours: 66,
    shipments: [
      ["Gennevilliers", "Le Havre", 1_240, 7],
    ],
    stops: ["0P", "0D"],
  },
];

/** Shipments that wait for a route. */
export const demoWaitingShipments: readonly DemoShipment[] = [
  ["Gennevilliers", "Beauvais", 840, 5.2],
  ["Compiègne", "Lille", 1_250, 7.5],
  ["Gennevilliers", "Amiens", 2_100, 11.4],
  ["Beauvais", "Arras", 430, 2.8],
  ["Rungis", "Orléans", 1_720, 9.6],
  ["Étampes", "Blois", 660, 4.1],
  ["Bonneuil-sur-Marne", "Dijon", 7_400, 28],
];

/** The address and position of a city's only sample location. */
export function locateDemoCity(city: City) {
  const { latitude, longitude, ...address } = places[city];
  return {
    address: { country: "France", city, ...address },
    location: { latitude, longitude },
  };
}
