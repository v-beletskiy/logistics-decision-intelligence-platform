import type { RecommendationFinding } from "@/shared/domain/recommendation/recommendation";
import type { RouteStatus } from "@/shared/domain/route/route";

interface Place {
  readonly street: string;
  readonly buildingNumber: string;
  readonly postalCode: string;
  readonly latitude: number;
  readonly longitude: number;
}

/** Real cities with invented addresses. */
export const places = {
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

export interface VehicleSeed {
  readonly registrationNumber: string;
  readonly name: string;
  readonly maxWeightKg: number;
  readonly maxVolumeM3: number;
}

export const vehicles = [
  vehicle("GK-218-ZT", "Renault Master", 1_300, 13),
  vehicle("FS-904-LB", "Iveco Daily", 3_200, 20),
  vehicle("HB-351-QC", "Renault D 12t", 6_500, 45),
  vehicle("GA-667-NM", "Mercedes Actros", 24_000, 90),
  vehicle("HD-120-VR", "Volvo FL 16t", 9_800, 52),
  vehicle("GR-482-KE", "MAN TGL", 6_200, 44),
  vehicle("HC-775-PS", "DAF LF", 10_400, 50),
  vehicle("FX-039-WD", "Scania P", 14_000, 60),
  vehicle("HE-506-BT", "Volvo FE", 15_500, 62),
  vehicle("GV-913-JH", "Iveco Eurocargo", 8_900, 48),
] as const satisfies readonly VehicleSeed[];

function vehicle(
  registrationNumber: string,
  name: string,
  maxWeightKg: number,
  maxVolumeM3: number,
): VehicleSeed {
  return { registrationNumber, name, maxWeightKg, maxVolumeM3 };
}

/** Invented names, as first and last name. */
export const drivers = [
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

export interface RouteSeed {
  readonly number: number;
  readonly status: RouteStatus;
  readonly startsInHours: number;
  /** Position in `vehicles` and `drivers`. */
  readonly crew?: number;
  /** Pickup and delivery city of each shipment. */
  readonly shipments: readonly (readonly [City, City])[];
  /** Stops in driving order, as shipment position and operation. */
  readonly stops: readonly `${number}${"P" | "D"}`[];
  readonly proposal?: ProposalSeed;
}

export interface ProposalSeed {
  readonly createdHoursAgo: number;
  /** Driving minutes that the shorter roads cost. */
  readonly slowerByMinutes?: number;
  /** Accepting fails because the route changed after the proposal. */
  readonly isOutdated?: boolean;
  /** Omit while the analysis is still running. */
  readonly analysis?: {
    readonly summary: string;
    readonly confidence: number;
    readonly findings: readonly RecommendationFinding[];
  };
}

export const routes: readonly RouteSeed[] = [
  {
    number: 1042,
    status: "PLANNED",
    startsInHours: 3,
    crew: 4,
    shipments: [
      ["Gennevilliers", "Amiens"],
      ["Beauvais", "Lille"],
      ["Compiègne", "Arras"],
    ],
    stops: ["0P", "2P", "1P", "2D", "0D", "1D"],
    proposal: {
      createdHoursAgo: 0.4,
      analysis: {
        summary:
          "Delivering Amiens before Arras removes a drive back south. Every pickup still happens before its delivery.",
        confidence: 91,
        findings: [
          {
            category: "RISK",
            title: "Tight delivery window in Arras",
            description:
              "The new plan reaches Arras close to the end of its window, so a delay on the way could miss it.",
          },
          {
            category: "STRENGTH",
            title: "No more backtracking",
            description:
              "The route now goes north in one direction after Beauvais.",
          },
          {
            category: "ASSUMPTION",
            title: "Usual traffic",
            description:
              "Driving times assume no roadworks or closures on the A1.",
          },
        ],
      },
    },
  },
  {
    number: 1038,
    status: "PLANNED",
    startsInHours: 5,
    crew: 5,
    shipments: [
      ["Rungis", "Étampes"],
      ["Pithiviers", "Orléans"],
    ],
    stops: ["0P", "1P", "0D", "1D"],
    proposal: {
      createdHoursAgo: 1.2,
      analysis: {
        summary:
          "Étampes is on the way to Pithiviers, so delivering there first avoids driving the same road twice.",
        confidence: 88,
        findings: [
          {
            category: "STRENGTH",
            title: "Earlier delivery in Étampes",
            description: "The customer in Étampes receives the goods sooner.",
          },
        ],
      },
    },
  },
  {
    number: 1047,
    status: "PLANNED",
    startsInHours: 18,
    crew: 6,
    shipments: [
      ["Roissy-en-France", "Soissons"],
      ["Compiègne", "Reims"],
      ["Meaux", "Château-Thierry"],
    ],
    stops: ["0P", "1P", "2P", "0D", "2D", "1D"],
    proposal: { createdHoursAgo: 0.05 },
  },
  {
    number: 1051,
    status: "PLANNED",
    startsInHours: 31,
    crew: 7,
    shipments: [
      ["Bonneuil-sur-Marne", "Auxerre"],
      ["Fontainebleau", "Troyes"],
      ["Sens", "Dijon"],
      ["Troyes", "Avallon"],
    ],
    stops: ["0P", "2P", "1P", "1D", "3P", "0D", "3D", "2D"],
    proposal: {
      createdHoursAgo: 2,
      analysis: {
        summary:
          "Loading in Fontainebleau on the way to Sens avoids a return north before Troyes.",
        confidence: 84,
        findings: [
          {
            category: "RISK",
            title: "Fuller truck early on",
            description:
              "Two pickups come before the first delivery, so check the loading order.",
          },
          {
            category: "RISK",
            title: "Driver break falls near a delivery",
            description:
              "The mandatory break is likely around Auxerre. Agree on where to take it.",
          },
          {
            category: "STRENGTH",
            title: "Shorter first half",
            description: "Most of the saving comes before Troyes.",
          },
        ],
      },
    },
  },
  {
    number: 1053,
    status: "PLANNED",
    startsInHours: 42,
    crew: 8,
    shipments: [
      ["Gennevilliers", "Évreux"],
      ["Mantes", "Rouen"],
      ["Vernon", "Le Havre"],
    ],
    stops: ["0P", "2P", "1P", "0D", "1D", "2D"],
    proposal: {
      createdHoursAgo: 3.5,
      slowerByMinutes: 45,
      isOutdated: true,
      analysis: {
        summary:
          "The new order is shorter, but it uses slower roads around Mantes, so the trip takes a little longer.",
        confidence: 73,
        findings: [
          {
            category: "RISK",
            title: "More time on city roads",
            description:
              "Mantes is slow during the morning rush, which could add further delay.",
          },
          {
            category: "ASSUMPTION",
            title: "Distance matters most",
            description:
              "The proposal is better only if fewer kilometres are worth a longer trip.",
          },
        ],
      },
    },
  },
  {
    number: 1056,
    status: "PLANNED",
    startsInHours: 54,
    crew: 9,
    shipments: [
      ["Rungis", "Orléans"],
      ["Étampes", "Blois"],
      ["Chartres", "Tours"],
    ],
    stops: ["0P", "2P", "1P", "0D", "1D", "2D"],
    proposal: {
      createdHoursAgo: 20,
      analysis: {
        summary:
          "Going through Étampes before Chartres shortens the way out of Paris.",
        confidence: 90,
        findings: [
          {
            category: "STRENGTH",
            title: "Same delivery order",
            description: "Only the pickups change places.",
          },
        ],
      },
    },
  },
  {
    number: 1040,
    status: "IN_PROGRESS",
    startsInHours: -2,
    crew: 3,
    shipments: [
      ["Rungis", "Chartres"],
      ["Étampes", "Le Mans"],
    ],
    stops: ["0P", "1P", "0D", "1D"],
  },
  {
    number: 1058,
    status: "PLANNED",
    startsInHours: 66,
    shipments: [["Gennevilliers", "Le Havre"]],
    stops: ["0P", "0D"],
  },
  {
    number: 1035,
    status: "COMPLETED",
    startsInHours: -28,
    crew: 1,
    shipments: [
      ["Roissy-en-France", "Soissons"],
      ["Meaux", "Reims"],
    ],
    stops: ["0P", "1P", "0D", "1D"],
  },
  {
    number: 1033,
    status: "COMPLETED",
    startsInHours: -51,
    crew: 2,
    shipments: [["Bonneuil-sur-Marne", "Troyes"]],
    stops: ["0P", "0D"],
  },
  {
    number: 1036,
    status: "CANCELLED",
    startsInHours: -25,
    shipments: [["Rungis", "Tours"]],
    stops: ["0P", "0D"],
  },
];

/** Shipments without a route, as pickup, delivery, kilograms, and cubic meters. */
export const waitingShipments: readonly (readonly [
  City,
  City,
  number,
  number,
])[] = [
  ["Gennevilliers", "Beauvais", 840, 5.2],
  ["Compiègne", "Lille", 1_250, 7.5],
  ["Gennevilliers", "Amiens", 2_100, 11.4],
  ["Beauvais", "Arras", 430, 2.8],
  ["Rungis", "Orléans", 1_720, 9.6],
  ["Étampes", "Blois", 660, 4.1],
  ["Bonneuil-sur-Marne", "Dijon", 7_400, 28],
];
