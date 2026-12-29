import { PARTS } from './words.js';

/** What the reader is told. The picture has one written line in each numbered strip. */
export function readPrompt(job) {
  const kind = job.type === 'bike' ? 'b' : 's';
  const names = PARTS.filter((x) => !x.only || x.only === kind).map((x) => `${x.en} | ${x.si} | ${x.also}`).join('\n');
  return `The picture shows handwriting from a motorbike repair shop in Sri Lanka. A staff member stood beside an accident-damaged ${job.type === 'bike' ? 'motorbike' : 'scooter'}${job.model ? ` (${job.brand || ''} ${job.model})` : ''} and wrote what must be replaced, repaired or painted, one item on each line. Each strip has its number printed in red in the left margin.

The words can be English, Singlish (Sinhala in English letters) or Sinhala letters, often short or misspelt: "Headlight cowling", "Lower Panal", "Majjad", "Front shocket - RH", "Brake yoke - LH", "Floorside patty", "kannadiya wam". Common words: majjad = mudguard, panal = panel, shocket = shock absorber, chassy = chassis, issaraha = front, pitipassa = rear, wam / L / LH = left, dakuna / R / RH = right, dekama or 2 = both or quantity 2, paint = painting, hadanna / heda = repair the old part, aluth = new.

The shop's own list, "English name | Sinhala | other ways it is written":
${names}

Answer with JSON only: {"lines":[{"row":1,"said":"exactly as written","name":"English part name","side":"L" or "R" or "","work":"new" or "fix" or "paint" or "labour","qty":1,"price":null,"sure":true}]}
Rules: use the English name from the list when one fits, otherwise a short plain English part name. "work" is "new" unless the line says repair or paint, or it is labour. "price" is a number only when an amount in rupees is written on the line. "sure" is false when you had to guess. If one strip names two different parts, give two lines with the same row. If a strip cannot be read, give it with name "" and sure false. Never add a part that is not written.`;
}
