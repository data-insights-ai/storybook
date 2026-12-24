import type { NetworkGraphEdge, NetworkGraphNode } from "./NetworkGraph";

/* Invented networks in private and documentation ranges; no real site. */

/** The zones of a site around its two gateways. */
export const zoneNodes: NetworkGraphNode[] = [
  { id: "fw-core", label: "fw-core", detail: "gateway · 6 zones", kind: "gateway", weight: 6, hub: true },
  { id: "fw-edge", label: "fw-edge", detail: "gateway · 3 zones", kind: "gateway", weight: 3 },
  { id: "inside", label: "inside", detail: "14 networks", kind: "group", weight: 14 },
  { id: "servers", label: "servers", detail: "9 networks", kind: "group", weight: 9 },
  { id: "dmz", label: "dmz", detail: "3 networks · 2 findings", kind: "group", weight: 3, tone: "danger" },
  { id: "management", label: "management", detail: "2 networks", kind: "group", weight: 2 },
  { id: "backup", label: "backup", detail: "1 network", kind: "group", weight: 1 },
  { id: "guest", label: "guest wifi", detail: "1 network", kind: "group", weight: 1 },
  { id: "lab", label: "lab", detail: "2 networks · new", kind: "group", weight: 2, fresh: true },
  { id: "outside", label: "outside", detail: "192.0.2.0/24 and beyond", kind: "external", weight: 4 },
  { id: "partner", label: "partner vpn", detail: "198.51.100.0/24", kind: "external", weight: 1 },
];

export const zoneEdges: NetworkGraphEdge[] = [
  { id: "core-edge", source: "fw-core", target: "fw-edge", weight: 52000, label: "transit · 52k flows" },
  { id: "core-inside", source: "inside", target: "fw-core", weight: 38000, label: "38k flows", directed: true },
  { id: "core-servers", source: "fw-core", target: "servers", weight: 41000, label: "41k flows", directed: true },
  { id: "core-mgmt", source: "management", target: "fw-core", weight: 900, label: "ssh, https · 900 flows" },
  { id: "core-backup", source: "servers", target: "backup", weight: 2400, label: "2.4k flows", directed: true },
  { id: "core-lab", source: "lab", target: "fw-core", weight: 60, label: "60 flows", fresh: true },
  {
    id: "guest-servers",
    source: "guest",
    target: "servers",
    weight: 140,
    label: "denied only · 140 attempts",
    tone: "danger",
    directed: true,
  },
  { id: "edge-dmz", source: "fw-edge", target: "dmz", weight: 7800, label: "7.8k flows" },
  { id: "edge-guest", source: "guest", target: "fw-edge", weight: 3100, label: "3.1k flows", directed: true },
  { id: "edge-out", source: "fw-edge", target: "outside", weight: 64000, label: "64k flows" },
  { id: "edge-partner", source: "partner", target: "fw-edge", weight: 300, label: "ipsec · 300 flows" },
];

/** The networks of the zone "servers". */
export const networkNodes: NetworkGraphNode[] = [
  { id: "fw-core", label: "fw-core", detail: "gateway", kind: "gateway", hub: true },
  ...[
    ["10.20.10.0/24", "file and print", 46],
    ["10.20.11.0/24", "databases", 18],
    ["10.20.12.0/24", "directory", 6],
    ["10.20.13.0/24", "web front ends", 22],
    ["10.20.14.0/24", "build agents", 31],
    ["10.20.15.0/24", "monitoring", 8],
    ["10.20.16.0/24", "mail relay", 4],
    ["10.20.17.0/24", "virtualisation hosts", 12],
    ["10.20.18.0/25", "storage replication", 5],
    ["10.20.18.128/25", "time and name services", 3],
  ].map(([cidr, role, hosts]): NetworkGraphNode => ({
    id: String(cidr),
    label: String(cidr),
    detail: cidr === "10.20.13.0/24" ? `3 findings · ${role}` : `${role} · ${hosts} hosts`,
    kind: "group",
    weight: Number(hosts),
    tone: cidr === "10.20.13.0/24" ? "danger" : undefined,
  })),
  { id: "rest", label: "6 more networks", detail: "under 3 hosts each", kind: "folded", weight: 6 },
  { id: "inside", label: "inside", detail: "zone", kind: "external", weight: 14 },
];

const FLOWS = [9000, 4100, 2600, 12800, 700, 300, 1500, 5100, 2200, 400, 90, 38000];

export const networkEdges: NetworkGraphEdge[] = [
  ...networkNodes
    .filter((node) => node.id !== "fw-core")
    .map((node, i): NetworkGraphEdge => ({
      id: `fw-${node.id}`,
      source: "fw-core",
      target: node.id,
      weight: FLOWS[i],
      label: `${FLOWS[i]} flows`,
    })),
  { id: "web-db", source: "10.20.13.0/24", target: "10.20.11.0/24", weight: 6400, label: "6.4k flows", directed: true },
  { id: "virt-store", source: "10.20.17.0/24", target: "10.20.18.0/25", weight: 3300, label: "3.3k flows" },
  { id: "dir-all", source: "10.20.10.0/24", target: "10.20.12.0/24", weight: 1900, label: "ldap · 1.9k flows" },
];

const ROLES = ["ws", "print", "scan", "nas", "ws", "ws", "cam", "ws"];

/** One network's hosts: a file server everyone talks to, a path to the outside marked, a few new hosts. */
export const hostNodes: NetworkGraphNode[] = [
  { id: "gw", label: "10.20.10.1", detail: "gateway", kind: "gateway" },
  { id: "fs", label: "10.20.10.5", detail: "fs-01 · file server", kind: "host", weight: 9, hub: true, marked: true },
  ...Array.from({ length: 36 }, (_, i): NetworkGraphNode => {
    const octet = 20 + i;
    return {
      id: `h${octet}`,
      label: `10.20.10.${octet}`,
      detail: `${ROLES[i % ROLES.length]}-${String(i + 1).padStart(2, "0")}${i === 7 ? " · 1 finding" : ""}`,
      kind: "host",
      weight: 1 + (i % 4),
      fresh: i === 33 || i === 34,
      tone: i === 7 ? "danger" : undefined,
      marked: i === 7,
    };
  }),
  { id: "rest", label: "112 more hosts", detail: "quiet in this period", kind: "folded", weight: 1 },
  { id: "out", label: "192.0.2.10", detail: "outside", kind: "external", marked: true },
];

export const hostEdges: NetworkGraphEdge[] = [
  ...hostNodes
    .filter((node) => node.id.startsWith("h"))
    .map((node, i): NetworkGraphEdge => ({
      id: `fs-${node.id}`,
      source: node.id,
      target: "fs",
      weight: 20 + ((i * 37) % 400),
      label: "smb",
      directed: true,
      fresh: node.fresh,
    })),
  { id: "fs-gw", source: "fs", target: "gw", weight: 1200, label: "1.2k flows", marked: true },
  { id: "h27-gw", source: "h27", target: "gw", weight: 300, label: "300 flows", marked: true, tone: "danger" },
  { id: "gw-out", source: "gw", target: "out", weight: 900, label: "https · 900 flows", marked: true, directed: true },
  { id: "rest-gw", source: "rest", target: "gw", weight: 80, label: "80 flows" },
];

/** The areas of a network and the firewalls between them: the large one stands among its lines. */
export const areaNodes: NetworkGraphNode[] = [
  { id: "internal", label: "Internal", detail: "5 interfaces", kind: "group", weight: 60 },
  { id: "vpn", label: "Remote access (VPN)", detail: "1 interface", kind: "group", weight: 6 },
  { id: "dmz", label: "DMZ", detail: "1 interface", kind: "group", weight: 6 },
  { id: "internet", label: "Internet side", detail: "1 interface", kind: "external", weight: 2 },
  { id: "open", label: "Not assigned", detail: "4 interfaces", kind: "folded", weight: 4 },
  { id: "core", label: "fw-core-1", detail: "5 interfaces", kind: "gateway", tone: "danger", weight: 5 },
  { id: "edge-1", label: "fw-edge-1", detail: "2 interfaces", kind: "gateway", weight: 2 },
  { id: "edge-2", label: "fw-edge-2", detail: "2 interfaces", kind: "gateway", weight: 2 },
  { id: "branch", label: "fw-branch-1", detail: "2 interfaces", kind: "gateway", weight: 2 },
];

export const areaEdges: NetworkGraphEdge[] = [
  { id: "internal-core", source: "internal", target: "core", weight: 624, label: "624 connections", directed: true },
  { id: "core-open", source: "core", target: "open", weight: 624, label: "624 connections", directed: true },
  { id: "core-vpn", source: "core", target: "vpn" },
  { id: "core-dmz", source: "core", target: "dmz" },
  { id: "edge-1-internal", source: "edge-1", target: "internal" },
  { id: "edge-1-open", source: "edge-1", target: "open" },
  { id: "edge-2-internal", source: "edge-2", target: "internal" },
  { id: "edge-2-open", source: "edge-2", target: "open" },
  { id: "branch-internal", source: "branch", target: "internal" },
  { id: "branch-internet", source: "branch", target: "internet" },
];

const LONG_NAMES: Record<string, string> = {
  internal: "Internal production network north",
  vpn: "Remote access of partners and staff",
  dmz: "Published services and mail relay",
  internet: "Internet side of the main site",
  open: "Interfaces without an area yet",
};

/** The same network with names as long as they come. */
export const longNamedNodes: NetworkGraphNode[] = areaNodes.map((node) => ({
  ...node,
  label: LONG_NAMES[node.id] ?? node.label,
}));
