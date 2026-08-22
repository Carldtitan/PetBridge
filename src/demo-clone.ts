import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export type DemoDog = {
  id: string;
  name: string;
  breed: string;
  age: string;
  status: string;
  medical: string[];
  medications: string[];
  behavior: string[];
  diet: string[];
  restrictions: string[];
  notes: { at: string; author: string; text: string }[];
};

const path = join(process.cwd(), ".petconnect", "demo-dogs.json");
const defaultDogs: DemoDog[] = [
  {
    id: "A0056702800",
    name: "Biscuit",
    breed: "Labrador mix",
    age: "4 years",
    status: "Available",
    medical: ["Chicken allergy", "Right knee examined 2026-08-20: normal gait"],
    medications: ["Carprofen 25 mg: STOPPED 2026-08-20"],
    behavior: ["Dog-friendly in supervised playgroups", "No bite history"],
    diet: ["Standard adult kibble, 2 cups twice daily"],
    restrictions: ["No activity restrictions"],
    notes: [
      { at: "2026-08-20T16:00:00-07:00", author: "Dr. A", text: "Bright and alert. Eating normally. Normal gait." },
      { at: "2026-08-21T11:30:00-07:00", author: "Kennel staff", text: "Normal morning walk; social with dogs." },
    ],
  },
  {
    id: "A-1088",
    name: "Milo",
    breed: "Terrier mix",
    age: "7 years",
    status: "Medical hold",
    medical: ["Chicken allergy", "Dental disease"],
    medications: ["Gabapentin 100 mg twice daily"],
    behavior: ["Shy with strangers", "Dog-selective"],
    diet: ["Chicken-free veterinary diet"],
    restrictions: ["Short walks only"],
    notes: [{ at: "2026-08-21T09:00:00-07:00", author: "Dr. C", text: "Continue short walks and current medication." }],
  },
];
let dogs: DemoDog[] = structuredClone(defaultDogs);

if (existsSync(path)) {
  try { dogs = JSON.parse(readFileSync(path, "utf8")); } catch {}
}

function persist() {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(dogs, null, 2));
}

export function listDemoDogs() { return dogs; }
export function getDemoDog(id: string) { return dogs.find((dog) => dog.id === id); }
export function addDemoNote(id: string, text: string) {
  const dog = getDemoDog(id);
  if (!dog) throw new Error("Animal not found.");
  const note = { at: new Date().toISOString(), author: "PetConnect", text: text.trim().slice(0, 3000) };
  dog.notes.unshift(note);
  persist();
  return note;
}

export function resetDemoDogs() {
  dogs = structuredClone(defaultDogs);
  persist();
}
