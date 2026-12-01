import type { StoreCategory } from "@/lib/divisions/types";

// Category structure for the hardware store. `plannedTypes` is a wish list of product TYPES, not inventory: no prices, stock,
// suppliers or specifications are stated, and no product page exists until a verified record is added to store-products.ts.
const D = "2026-11-28";
export const STORE_CATEGORIES: StoreCategory[] = [
  { slug: "development-boards", name: "Development Boards", short: "Development boards", order: 1, summary: "ESP32, ESP8266, Arduino-compatible and other microcontroller boards for prototyping IoT devices.",
    intro: ["Development boards are the quickest way to try an idea before designing a custom board. We plan to carry boards our own team uses and can support."],
    plannedTypes: ["ESP32 development boards", "ESP8266 boards", "Arduino-compatible boards", "Other microcontroller boards", "Raspberry Pi-compatible products, only once sourcing is verified"], relatedSolutions: ["temperature-humidity-monitoring"], relatedServices: ["iot-hardware-development", "iot-mvp-prototyping"], updatedAt: D },
  { slug: "sensors", name: "Sensors", short: "Sensors", order: 2, summary: "Temperature, humidity, level, pH, oxygen, gas, motion, current and soil sensors for IoT projects.",
    intro: ["Sensors are chosen by range, accuracy, interface and operating conditions. Every listing will show specifications taken from the datasheet or measured on our bench, never estimated."],
    plannedTypes: ["Temperature and humidity sensors", "Pressure sensors", "Proximity and ultrasonic sensors", "Water-level sensors", "pH, dissolved oxygen and TDS or conductivity probes", "Gas sensors", "Motion sensors", "Current and voltage sensors", "Soil moisture sensors", "Industrial sensors"], relatedSolutions: ["cold-room-monitoring", "water-quality-monitoring"], relatedServices: ["iot-hardware-development"], updatedAt: D },
  { slug: "controllers-and-modules", name: "Controllers and Modules", short: "Controllers and modules", order: 3, summary: "Relay and MOSFET modules, motor drivers, regulators, charging modules and RS485 and CAN interfaces.",
    intro: ["Control and interface modules connect a microcontroller to real loads and buses. Compatibility notes will be stated only for combinations we have tested."],
    plannedTypes: ["Relay modules", "MOSFET modules", "Motor drivers", "Power management modules", "Battery charging modules", "Voltage regulators", "RS485 modules", "CAN bus modules"], relatedSolutions: ["industrial-machine-monitoring"], relatedServices: ["pcb-design-development", "iot-hardware-development"], updatedAt: D },
  { slug: "communication-and-networking", name: "Communication and Networking", short: "Communication and networking", order: 4, summary: "LoRa, GSM, 4G, Wi-Fi and Bluetooth modules, antennas and serial converters for connected devices.",
    intro: ["Radio modules can need regulatory approval depending on the band and market. Listings will note what we know about approvals and will not imply a certification that has not been verified."],
    plannedTypes: ["LoRa modules", "GSM modules", "4G modules", "Wi-Fi modules", "Bluetooth modules", "Antennas", "Serial communication converters"], relatedSolutions: ["smart-agriculture-monitoring", "asset-monitoring"], relatedServices: ["iot-system-integration"], updatedAt: D },
  { slug: "power-and-accessories", name: "Power and Accessories", short: "Power and accessories", order: 5, summary: "Power supplies, batteries, charging modules, connectors, cables, breadboards and prototyping accessories.",
    intro: ["Power problems cause many field failures. We plan to list supplies and batteries with their rated values and any safety notes from the manufacturer."],
    plannedTypes: ["Power supplies", "Batteries", "Charging modules", "Connectors", "Wires and cables", "Breadboards", "Prototyping accessories"], relatedSolutions: ["aquaculture-monitoring"], relatedServices: ["iot-hardware-development"], updatedAt: D },
  { slug: "enclosures-and-mechanical", name: "Enclosures and Mechanical Components", short: "Enclosures and mechanical", order: 6, summary: "3D-printed and waterproof enclosures, DIN-rail boxes, sensor brackets and custom printed parts.",
    intro: ["Enclosures come from our enclosure design service and from verified suppliers. We will state an ingress rating only for enclosures that have been tested."],
    plannedTypes: ["3D-printed electronics enclosures", "Waterproof enclosures", "DIN-rail enclosures", "Sensor mounting brackets", "PCB enclosures", "Custom 3D-printed parts"], relatedSolutions: ["cold-room-monitoring"], relatedServices: ["3d-cad-enclosure-design"], updatedAt: D },
];
