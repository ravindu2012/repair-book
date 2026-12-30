import { bikeSvg } from './bikes.js';
import { ZONES, partsAt, BRANDS, SCOOTERS, COLOURS, CODES, findParts, partByName } from './words.js';
import { Ink, inkRows, inkPicture, inkThumb } from './ink.js';
import { openErp } from './erp.js';
import { merge, pour } from './merge.js';
import { paper, paperHtml, paperPdf, docNo, linesFor, money, rs, amount, sum, isWork, lineName, WORK, showDate, today, okAmount, codeName, inkSvg, billSum } from './doc.js';

/* Words on the screen: [Sinhala, English] */
const W = {
  title: ['රිපෙයාර් කොටේෂන් පොත', 'Repair quotation book'], find: ['බයික් නම්බර් එක හරි නම හරි', 'Bike number or name'], add: ['අලුත් බයික් එකක්', 'New bike'],
  c1: ['කොටේෂන් හදනවා', 'Quotation'], c2: ['උත්තරේ එනකම් ඉන්නවා', 'Waiting for the answer'], c3: ['හදනවා', 'In repair'], c4: ['දෙන්න ලෑස්තියි', 'Bill and hand over'],
  none: ['තාම බයික් එකක් නෑ', 'No bikes yet'], none1: ['ඇක්සිඩන්ට් වෙච්ච බයික් එකේ නම්බර් එකෙන් පටන් ගන්න. කැඩිච්ච තැන් ඔබලා, නැත්නම් පෑනෙන් ලියලා කොටේෂන් එක හදන්න.', 'Start with the number of the damaged bike. Tap the broken places or write them with the pen, and the quotation is made.'], none2: ['ඇක්සිඩන්ට් වෙච්ච බයික් එකේ නම්බර් එකෙන් පටන් ගන්න. කැඩිච්ච තැන් ඔබලා, නැත්නම් ටයිප් කරලා කොටේෂන් එක හදන්න.', 'Start with the number of the damaged bike. Tap the broken places or type them, and the quotation is made.'],
  estimate: ['ඉන්ෂුවරන්ස් නැතුව', 'No insurance'], days: ['දවස් {n}', '{n} days'], today: ['අද', 'today'], showdone: ['දීපු බයික් {n}', '{n} handed over'],
  s1: ['විස්තර', 'Details'], s2: ['කැඩිච්ච දේවල්', 'Damage'], s3: ['කොටේෂන් එක', 'Quotation'], s3e: ['එස්ටිමේට් එක', 'Estimate'], s4: ['ඉන්ෂුවරන්ස් උත්තරේ', 'Insurance answer'], s4e: ['කස්ටමර්ගේ උත්තරේ', 'Customer answer'], s5: ['රිපෙයාර්', 'Repair'], s6: ['අවසාන බිල', 'Final invoice'],
  bike: ['බයික් එක', 'The bike'], plate: ['බයික් නම්බර් එක', 'Bike number'], scooter: ['ස්කූටර්', 'Scooter'], motorbike: ['මෝටර් බයික්', 'Motorbike'], brand: ['බ්‍රෑන්ඩ් එක', 'Make'], model: ['මොඩල් එක', 'Model'], year: ['හදපු අවුරුද්ද', 'Year made'], color: ['පාට', 'Colour'], chassis: ['චැසි නම්බර් එක', 'Chassis number'], engine: ['එන්ජින් නම්බර් එක', 'Engine number'], km: ['මීටරේ කිලෝමීටර්', 'Kilometres on the meter'],
  customer: ['කස්ටමර්', 'Customer'], name: ['නම', 'Name'], phone: ['ෆෝන් නම්බර් එක', 'Phone'], address: ['ලිපිනය', 'Address'],
  whopays: ['ඉන්ෂුවරන්ස් එකෙන්ද?', 'Is it an insurance claim?'], yesins: ['ඔව්, ඉන්ෂුවරන්ස්', 'Yes, insurance'], noins: ['නෑ, කස්ටමර් ගෙවනවා', 'No, customer pays'],
  company: ['ඉන්ෂුවරන්ස් කම්පැනිය', 'Insurance company'], pick: ['තෝරන්න', 'Choose'], policy: ['පොලිසි නම්බර් එක', 'Policy number'], claim: ['ක්ලේම් නම්බර් එක', 'Claim number'], accident: ['ඇක්සිඩන්ට් වෙච්ච දවස', 'Accident date'],
  remove: ['කොටේෂන් එක මකන්න', 'Delete this quotation'], sure: ['කොටේෂන් එකයි ෆොටෝයි ඔක්කොම මැකෙනවා. ආයේ ගන්න බෑ.', 'The quotation and all its photos are deleted. This cannot be undone.'], hasbill: ['මේකට ERP එකේ බිල් එකක් තියෙනවා ({b}). ඒක නිසා මකන්න බෑ.', 'It has a bill in the ERP ({b}), so it cannot be deleted.'], yes: ['ඔව්, මකන්න', 'Yes, delete'], no: ['එපා', 'No'], next: ['ඊළඟට', 'Next'],
  parts: ['කොටස්', 'Parts'], photos: ['ෆොටෝ', 'Photos'], page: ['කැඩිච්ච දේවල්', 'Damaged items'], pagehint: ['බයික් එකේ තැනක් ඔබන්න, නැත්නම් පෑනෙන් ලියන්න', 'Tap a place on the bike, or write with the pen'], typehint: ['බයික් එකේ තැනක් ඔබන්න, නැත්නම් ටයිප් කරන්න', 'Tap a place on the bike, or type'],
  hint: ['මෙතන පෑනෙන් ලියන්න. එක පේළියකට එක දෙයයි.', 'Write here with the pen, one item on each line.'], hintfinger: ['මෙතන ඇඟිල්ලෙන් ලියන්න. එක පේළියකට එක දෙයයි.', 'Write here with your finger, one item on each line.'], hinttype: ['ටයිප් කරන්න මෙතන ඔබන්න', 'Tap here to type an item'],
  read: ['ලියපු පේළි {n} කියවන්න', 'Read {n} lines'], take: ['ලියපු පේළි {n} ගන්න', 'Add {n} lines'], reading: ['කියවනවා...', 'Reading...'], undo: ['ආපහු', 'Undo'], finger: ['ඇඟිල්ලෙන් ලියන්න', 'Write with a finger'], typeit: ['ටයිප් කරන්න', 'Type an item'],
  price: ['ගාන දාන්න', 'Set price'], total: ['එකතුව', 'Total'], left: ['වම', 'Left'], right: ['දකුණ', 'Right'], L: ['වම', 'L'], R: ['දකුණ', 'R'], noside: ['පැත්තක් නෑ', 'No side'], unread: ['කියවන්න බැරි වුණා, ඔබලා ලියන්න', 'Could not be read, tap to type it'], check: ['හරිද බලන්න', 'please check'],
  new: ['අලුත්', 'New part'], fix: ['හදනවා', 'Repair'], paint: ['පේන්ට්', 'Paint'], labour: ['කූලිය', 'Labour'], qty: ['ගණන', 'Quantity'], item: ['මොකද්ද?', 'What is it?'], itemhint: ['සිංහලෙන් හරි ඉංග්‍රීසියෙන් හරි', 'In Sinhala or English'], printed: ['කොටේෂන් එකේ වැටෙන නම', 'Name on the quotation'], work: ['වැඩේ', 'Work'], del: ['මකන්න', 'Delete'], done: ['හරි', 'Done'], gone: ['මැකුවා', 'Deleted'], one: ['එකක ගාන (රු.)', 'Price of one (Rs.)'], before: ['කලින් ගාන', 'Earlier price'],
  noread: ['කියවන්න බැරි වුණා. ලියපු දේ තියෙනවා, ඔබලා නම දාන්න.', 'It could not be read. The writing is kept: tap a line to name it.'], readok: ['පේළි {n} ගත්තා. හරිද බලන්න.', '{n} lines added. Please check them.'],
  todo: ['තව ඕන දේවල්', 'Still needed'], np: ['ගාන නැති දේවල් {n}', '{n} items without a price'], nn: ['නම නැති පේළි {n}', '{n} lines without a name'], nl: ['තාම මුකුත් ලියලා නෑ', 'Nothing is written yet'], nplate: ['බයික් නම්බර් එක නෑ', 'No bike number'], nname: ['කස්ටමර්ගේ නම නෑ', 'No customer name'], nco: ['ඉන්ෂුවරන්ස් කම්පැනිය නෑ', 'No insurance company'], nch: ['චැසි නම්බර් එක නෑ', 'No chassis number'], nph: ['හානියේ ෆොටෝ නෑ', 'No photos of the damage'],
  allgood: ['ඔක්කොම තියෙනවා.', 'Everything is there.'], pdf: ['PDF එක ගන්න', 'Get the PDF'], making: ['PDF එක හදනවා...', 'Making the PDF...'], nopdf: ['PDF එක හදන්න බැරි වුණා. ඉන්ටර්නෙට් බලලා ආයේ ඔබන්න.', 'The PDF could not be made. Check the internet and try again.'],
  given: ['ඉන්ෂුවරන්ස් එකට දුන්නා', 'Given to the insurance'], givene: ['කස්ටමර්ට දුන්නා', 'Given to the customer'], givenon: ['{d} දුන්නා', 'Given on {d}'], discount: ['ඩිස්කවුන්ට් (රු.)', 'Discount (Rs.)'], paperdate: ['දිනය', 'Date'],
  quoted: ['අපි දාපු ගාන', 'We quoted'], passed: ['පාස් වුණ ගාන', 'Approved'], cut: ['කපපු ගාන', 'Cut'], allpass: ['ඔක්කොම පාස්', 'All approved'], ref: ['අනුමත ලිපියේ නම්බර් එක', 'Approval letter number'], okdate: ['අනුමත කරපු දවස', 'Approval date'], assessor: ['ඇසෙසර්ගේ නම', "Assessor's name"], letter: ['අනුමත ලිපියේ හරි ඇසෙසර් ලියපු කොළේ හරි ෆොටෝ එක', 'Photo of the approval letter or the marked paper'], start: ['වැඩේ පටන් ගන්න', 'Start the repair'], answerhint: ['ඇසෙසර් ලියන කෝඩ් එකයි (D/R, A/P) ගානයි දාන්න ගාන ඔබන්න.', 'Tap the price to enter what the assessor writes: the code (D/R, A/P) and the price.'], answere: ['කස්ටමර් හා කියපු දේවල් හරි දාන්න.', 'Tick what the customer agreed to.'],
  code: ['කෝඩ්, ගාන', 'Code, price'], checked: ['ඇසෙසර් බලපු කොපි එකේ PDF', "Assessor's copy (PDF)"], signhere: ['ඇසෙසර්ට මෙතන අත්සන් කරන්න කියන්න', 'Let the assessor sign here'], sign: ['ඇසෙසර්ගේ අත්සන', "Assessor's signature"], wipe: ['මකලා ආයේ', 'Clear'], seen: ['ඇසෙසර් බැලුවා', 'Assessor checked'], waitlines: ['ගලවලා බලලා තීරණය කරන ඒවා (D/R, T/R)', 'To decide after opening the bike (D/R, T/R)'],
  notyet: ['ඉන්ෂුවරන්ස් එකෙන් තාම පාස් වෙලා නෑ. ඊට කලින් වැඩ පටන් ගන්න එපා.', 'The insurance has not approved this yet. Do not start the repair before that.'], tickhint: ['ඉවර වෙන වෙන එක හරි දාන්න', 'Tick each item when it is finished'], cutlines: ['ඉන්ෂුවරන්ස් එකෙන් කපපු ඒවා', 'Cut by the insurance'], cuthint: ['කස්ටමර් තමන්ගේ සල්ලියෙන් හදනවා නම් හරි දාන්න.', 'Tick only if the customer pays for it.'], more: ['අලුතෙන් හම්බ වුණ හානි', 'More damage found'], morehint: ['බයික් එක ගැලෙව්වට පස්සේ හම්බ වෙන දේවල් වෙනම කොටේෂන් එකකින් යවන්න ඕන.', 'Damage found after opening the bike goes on a second quotation.'], addmore: ['එකතු කරන්න', 'Add an item'], morepdf: ['අමතර කොටේෂන් PDF එක', 'Second quotation PDF'], oldkept: ['ගලවපු පරණ කොටස් තියාගෙන ඉන්නවා', 'The old parts are kept'], ready: ['වැඩ ඉවරයි, බිල හදන්න', 'Repair finished, make the bill'], ofdone: ['{n} න් {m} ක් ඉවරයි', '{m} of {n} finished'], approvedq: ['පාස් වුණාද?', 'Approved?'],
  billempty: ['රිපෙයාර් එකේ ඉවර වුණ දේවල් හරි දැම්මම බිල හැදෙනවා.', 'The bill is made from the items ticked in Repair.'], billtotal: ['බිලේ එකතුව', 'Bill total'], inspassed: ['ඉන්ෂුවරන්ස් එක පාස් කරපු ගාන', 'Approved by the insurance'], ownpart: ['ඒකට වැඩිය කස්ටමර්ට', 'Above that, for the customer'], owntell: ['පරණ කොටස් වලට සහ මුල් ගාන (excess) වලට ඉන්ෂුවරන්ස් එක තව අඩු කරන්න පුළුවන්.', 'The insurance can take off more for the age of the parts and the excess.'], payhow: ['සල්ලි දුන්නේ', 'Paid by'], Cash: ['කෑෂ්', 'Cash'], Card: ['කාඩ්', 'Card'], Bank: ['බෑන්ක්', 'Bank'], handed: ['සල්ලි අරන් බයික් එක දුන්නා', 'Paid and handed over'], handedon: ['{d} බයික් එක දුන්නා', 'Handed over on {d}'],
  offline: ['ඉන්ටර්නෙට් නෑ. ලියන දේවල් ටැබ්ලට් එකේ තියෙනවා, ආවම ERP එකට යනවා.', 'No internet. What you write stays on the tablet and goes to the ERP later.'], login: ['ERP එකට ආයේ ලොග් වෙන්න ඕන. ලියපු දේවල් තියෙනවා.', 'Please log in to the ERP again. Nothing is lost.'], dologin: ['ලොග් වෙන්න', 'Log in'],
  stockof: ['ERP එකේ තියෙන ඒවා', 'In the ERP'], stock: ['ස්ටොක් {n}', '{n} in stock'], nostock: ['ස්ටොක් නෑ', 'none in stock'], often: ['නිතර යනවා', 'Sells often'], Original: ['ඔරිජිනල්', 'Original'], 'After market': ['ආෆ්ටර් මාකට්', 'After market'], noprice: ['ගාන නෑ', 'no price'], search: ['නම හරි පාර්ට් නම්බර් එක හරි', 'Name or part number'], nofound: ['හම්බ වුණේ නෑ. වෙන නමකින් හොයන්න.', 'Nothing found. Try another name.'], outside: ['අපේ ස්ටොක් එකෙන් නෙවෙයි', 'Not from our stock'], whichitem: ['ERP එකේ කොයි අයිටම් එකද?', 'Which Item in the ERP?'],
  erpbill: ['ERPNext බිල', 'ERPNext bill'], tobill: ['ERPNext එකට බිල යවන්න', 'Send the bill to ERPNext'], again: ['වෙනස් කරපු බිල ආයේ යවන්න', 'Send the changed bill again'], isdraft: ['Draft එකක්. ERPNext එකෙන් බලලා Submit කරන්න.', 'A draft. Check it in ERPNext and submit it.'], isdone: ['Submit කරලා ඉවරයි', 'Submitted'], pickfirst: ['මේ පාර්ට්ස් ERP එකේ මොනවද කියලා තෝරන්න', 'Say which Items these parts are'], differs: ['ERPNext බිලේ ගාන රු. {n}. මෙතන ගාන වෙනස්.', 'The ERPNext bill is Rs. {n}, which is not the sum here.'], billfirst: ['PDF එකේ බිල් නම්බර් එක එන්නේ ERPNext එකට යැව්වට පස්සේ.', 'The PDF gets its number once the bill is in ERPNext.'],
  whose: ['බිල කාගේ නමටද?', 'Whose bill is it?'], thephone: ['ෆෝන් නම්බර් එක මේ නමට', 'has this phone number'], thebike: ['බයික් එක මේ නමට', 'has this bike'], walkin: ['බිල "{n}" නමට, නම remarks වල', 'To "{n}", with the name in the remarks'], nophone: ['කස්ටමර්ගේ මොබයිල් නම්බර් එකත් ලියන්න', 'Write the mobile number of the customer too'], nobill: ['බිල හැදුණේ නෑ. ERP එක කියන්නේ: {n}', 'The bill was not made. The ERP says: {n}'], officefills: ['Draft එක හැදුවා. ඔෆිස් එකෙන් පුරවන්න ඕන: {n}', 'The draft is made. The office still has to fill in: {n}'], newcust: ['අලුත් කස්ටමර්: {n}', 'New customer: {n}'], nomobile: ['මොබයිල් නම්බර් එකක් නෑ. බිල "{n}" නමට යනවා, නම බිලේ remarks වල තියෙනවා.', 'There is no mobile number. The bill goes to "{n}", with the name in the remarks.'], go: ['යවන්න', 'Send'],
  from_job: ['මේ බයික් එක කලින් අපි ළඟට ඇවිත් තියෙනවා', 'This bike was here before'], from_list: ['ERP එකේ බයික් ලිස්ට් එකේ තියෙනවා', 'In the bike list of the ERP'], filled: ['හිස් තැන් පිරෙව්වා, බලලා හරිද කියලා බලන්න', 'Empty fields filled in, please check'], notowner: ['අයිතිකාරයා වෙනස්', 'Another owner now'], fill: ['විස්තර පුරවන්න', 'Fill in the details'], pdfready: ['PDF එක හැදුවා', 'The PDF is ready'], share: ['යවන්න, ප්‍රින්ට් කරන්න', 'Send or print'], download: ['ටැබ්ලට් එකට සේව් කරන්න', 'Save on the tablet'],
  takephoto: ['තව ෆොටෝ', 'More photos'], pfront: ['ඉස්සරහ', 'Front'], pback: ['පිටිපස්ස', 'Back'], pleft: ['වම් පැත්ත', 'Left side'], pright: ['දකුණු පැත්ත', 'Right side'], pplate: ['නම්බර් ප්ලේට් එක', 'Number plate'], pchassis: ['චැසි නම්බර් එක', 'Chassis number'], ptf: ['ඉස්සරහ ටයර් එක', 'Front tyre'], ptr: ['පිටිපස්සේ ටයර් එක', 'Rear tyre'], pdam: ['හානිය', 'Damage'], pletter: ['අනුමත ලිපිය', 'Approval letter'],
  nophoto: ['ෆොටෝ එක සේව් වුණේ නෑ. ආයේ ගන්න.', 'The photo was not saved. Take it again.'], notsaved: ['සේව් වුණේ නෑ. ඉන්ටර්නෙට් එක බලන්න.', 'Not saved. Check the internet.'], close: ['වහන්න', 'Close'], back: ['ආපහු', 'Back'],
};
const SHOTS = [['pfront', 'Front'], ['pback', 'Back'], ['pleft', 'Left side'], ['pright', 'Right side'], ['pplate', 'Number plate'], ['pchassis', 'Chassis number'], ['ptf', 'Front tyre'], ['ptr', 'Rear tyre']];
const INSURERS = {
  "Allianz Insurance Lanka Ltd": "Allianz",
  "Amana Takaful PLC": "Amana Takaful",
  "Ceylinco General Insurance Limited": "Ceylinco",
  "Continental Insurance Lanka Ltd": "Continental",
  "Cooperative Insurance Company PLC": "Cooperative",
  "Fairfirst Insurance Limited": "Fairfirst",
  "HNB General Insurance Ltd": "HNB General",
  "LOLC General Insurance PLC": "LOLC",
  "MBSL Insurance Company Limited": "MBSL",
  "National Insurance Trust Fund": "NITF",
  "Orient Insurance Limited": "Orient",
  "People's Insurance PLC": "People's",
  "Sanasa General Insurance Company Limited": "Sanasa",
  "Sri Lanka Insurance Corporation General Limited": "Sri Lanka Insurance",
};
const PAINTS = [[/red|rathu|රතු/i, '#cf1822'], [/black|kalu|කළු/i, '#2f3238'], [/blue|nil|නිල්/i, '#1f56b5'], [/gr[ae]y|alu|silver|අළු/i, '#80868f'], [/white|sudu|සුදු/i, '#eceff1'], [/yellow|kaha|කහ/i, '#f3b200'], [/green|kola|කොළ/i, '#2c7a4b'], [/orange|තැඹිලි/i, '#e8691b'], [/brown|දුඹුරු/i, '#6d4a35']];
const paintOf = (c) => (PAINTS.find(([re]) => re.test(c)) || [, ''])[1];
const STEPS = ['info', 'damage', 'quote', 'answer', 'repair', 'bill'];
const I = {
  back: '<path d="M15 4l-8 8 8 8"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>', plus: '<path d="M12 4v16M4 12h16"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>', tick: '<path d="M4 13l5 5L20 6"/>', pen: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>',
  undo: '<path d="M9 6L4 11l5 5M4 11h10a6 6 0 010 12"/>', cam: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/>', file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>', key: '<path d="M3 7h18v11H3zM7 11h.1M11 11h.1M15 11h.1M8 15h8"/>', spin: '<path d="M12 3a9 9 0 109 9"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (q, el = document) => el.querySelector(q);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ROW = 62;

const ui = { lang: 'si', find: '', zone: 'usual', pane: 'parts', finger: false, ink: {}, showDone: false, busy: '' };
try { ui.lang = localStorage.getItem('repair-book-lang') || 'si'; ui.finger = localStorage.getItem('repair-book-finger') === '1'; } catch (_) { /* no storage: start in Sinhala */ }
const t = (k, v = {}) => { const w = W[k] ? W[k][ui.lang === 'si' ? 0 : 1] : esc(k); return w.replace(/\{(\w)\}/g, (_, n) => v[n]); };
let jobs = [], store = null, pad = null, waiting = new Map();

/* Jobs */
const MAKE = (globalThis.REPAIR_BOOK || {}).brand || 'Honda';   // the make this shop repairs most
const blank = () => ({ id: uid(), no: 0, status: 'draft', made: today(), insured: true, plate: '', type: 'scooter', brand: MAKE, model: '', year: '', color: '', chassis: '', engine: '', km: '', customer: { name: '', phone: '', address: '' }, ins: { company: '', policy: '', claim: '', date: '', ref: '', okDate: '', assessor: '' }, lines: [], photos: [], dates: {}, discount: '', oldKept: false, paid: { how: '', date: '' } });
const whole = (j) => { const b = blank(); return { ...b, ...j, customer: { ...b.customer, ...j.customer }, ins: { ...b.ins, ...j.ins }, paid: { ...b.paid, ...j.paid }, lines: j.lines || [], photos: j.photos || [], dates: j.dates || {} }; };
const route = () => { const m = /^#job-([a-z0-9]+)-(\w+)$/.exec(location.hash); return m ? { job: jobs.find((j) => j.id === m[1]), step: STEPS.includes(m[2]) ? m[2] : 'damage' } : {}; };
const go = (id, step) => { location.hash = id ? `#job-${id}-${step}` : '#board'; };
const here = () => (ui.zone === 'usual' ? '' : ui.zone);
const zoneOf = (l) => (partByName(l.name) || {}).zone || l.zone || '';
const quoteTotal = (j) => Math.max(0, sum(linesFor(j, 'quote')) - (Number(j.discount) || 0));
const answered = (j) => j.lines.some((l) => !l.extra && l.ok);
// Writing that is not read yet stays with the job, so a sleeping tablet does not lose it
const penOf = (j) => { if (!ui.ink[j.id]) { try { ui.ink[j.id] = JSON.parse(j.pen || '[]'); } catch (_) { ui.ink[j.id] = []; } } return ui.ink[j.id]; };
const keepPen = (j) => { j.pen = ui.ink[j.id].length ? JSON.stringify(ui.ink[j.id]) : ''; save(j); };
const newLine = (x) => ({ id: uid(), said: '', name: '', side: '', work: 'new', qty: 1, price: '', note: '', ...x });

function save(job, now) {
  job.changed = Date.now();
  clearTimeout(waiting.get(job.id));
  const send = () => { waiting.delete(job.id); store.put(job).catch((e) => toast(e.message || t('notsaved'))); };
  if (now) send(); else waiting.set(job.id, setTimeout(send, 500));
}
const flush = () => { for (const [id, timer] of waiting) { clearTimeout(timer); waiting.delete(id); const j = jobs.find((x) => x.id === id); if (j) store.put(j).catch(() => {}); } };
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());


// The ERP home: what another tablet or the ERP changed goes into the job that is open here
const typing = () => { const el = document.activeElement; return (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName) && el.type !== 'checkbox') || (pad && pad.cur); };
const HOOKS = {
  change(id, before, after, bill) {
    let j = jobs.find((x) => x.id === id);
    const pen = j && j.pen, was = j && JSON.stringify(j);
    if (!j) { j = whole({ ...after, id }); jobs.push(j); } else pour(j, { ...whole(merge(before || {}, JSON.parse(JSON.stringify(j, (k, v) => (k === 'bill' ? undefined : v))), after)), id });
    if (bill) j.bill = bill; else delete j.bill;
    if (was && j.pen !== pen) delete ui.ink[id];
    if (store && was !== JSON.stringify(j) && !typing()) render();
  },
  gone(id) { jobs = jobs.filter((x) => x.id !== id); if (store && !typing()) render(); },
  state(s) { $('#state').innerHTML = s ? `<span>${t(s)}</span>${s === 'login' ? `<a class="btn red" href="/login?redirect-to=%2Frepair-book">${t('dologin')}</a>` : ''}` : ''; },
};

/* The board */
const age = (iso) => { if (!iso) return 0; const [y, m, d] = iso.split('-').map(Number); return Math.max(0, Math.round((new Date(new Date().toDateString()) - new Date(y, m - 1, d)) / 864e5)); };
function boardView() {
  const q = ui.find.trim().toLowerCase().replace(/[\s-]/g, ''), hit = (j) => !q || [j.plate, j.customer.name, j.model, j.ins.claim, j.customer.phone].some((v) => String(v).toLowerCase().replace(/[\s-]/g, '').includes(q));
  const live = jobs.filter(hit), cols = [['c1', ['draft'], 'made'], ['c2', ['sent'], 'quote'], ['c3', ['repair'], 'repair'], ['c4', ['ready'], 'ready']], done = live.filter((j) => j.status === 'done');
  const card = (j, since) => {
    const n = age(j.dates[since] || j.made), total = ['ready', 'done'].includes(j.status) ? billSum(j) : quoteTotal(j);
    return `<div class="slip"><button class="card" data-a="open" data-id="${esc(j.id)}"><div class="top"><span class="plate">${esc(j.plate || '?')}</span>${j.status === 'sent' && j.dates.checked ? `<span>${t('seen')}</span>` : ''}</div><b class="m">${esc([j.brand, j.model].filter(Boolean).join(' '))}</b><span>${esc(j.customer.name)}</span><span>${j.insured ? esc(INSURERS[j.ins.company] || j.ins.company) : t('estimate')}</span><div class="end"><b>${total ? 'Rs. ' + rs(total) : ''}</b><span class="days ${since === 'quote' && n > 7 ? 'late' : ''}">${n ? (n === 1 && ui.lang === 'en' ? '1 day' : t('days', { n })) : t('today')}</span></div></button><button class="bin" data-a="askdel" data-id="${esc(j.id)}" aria-label="${t('remove')} ${esc(j.plate)}">${ico('bin')}</button></div>`;
  };
  return `<header class="bar"><h1>${t('title')}</h1><input id="find" class="find" type="search" autocomplete="off" placeholder="${t('find')}" aria-label="${t('find')}" value="${esc(ui.find)}"><span class="grow"></span>${langs()}<button class="btn red" data-a="add">${ico('plus')}${t('add')}</button></header>
  ${jobs.length ? `<main class="board" id="scroll-board">${cols.map(([k, st, since]) => {
    const list = live.filter((j) => st.includes(j.status)).sort((a, b) => (a.dates[since] || a.made).localeCompare(b.dates[since] || b.made));
    return `<section class="col"><h2>${t(k)} <i>${list.length}</i></h2><p>${list.length ? 'Rs. ' + rs(sum(list, (j) => (j.status === 'ready' ? billSum(j) : quoteTotal(j)))) : '&nbsp;'}</p>${list.map((j) => card(j, since)).join('')}${k === 'c4' && done.length ? `<button class="btn quiet wide" data-a="showdone" aria-expanded="${ui.showDone}">${t('showdone', { n: done.length })}</button><div style="height:10px"></div>${ui.showDone ? done.sort((a, b) => (b.changed || 0) - (a.changed || 0)).slice(0, 60).map((j) => card(j, 'done')).join('') : ''}` : ''}</section>`;
  }).join('')}</main>` : `<main class="empty">${bikeSvg('scooter')}<div><h2>${t('none')}</h2><p>${t(store.pen ? 'none1' : 'none2')}</p><button class="btn red" data-a="add">${ico('plus')}${t('add')}</button></div></main>`}`;
}
const langs = () => `<div class="lang" role="group"><button data-a="lang" data-v="si" aria-pressed="${ui.lang === 'si'}">සිං</button><button data-a="lang" data-v="en" aria-pressed="${ui.lang === 'en'}">EN</button></div>`;

/* One job */
const reached = (j) => ({ draft: 1, sent: 3, repair: 4, ready: 5, done: 6 }[j.status]);
function jobBar(j, step) {
  const names = [t('s1'), t('s2'), j.insured ? t('s3') : t('s3e'), j.insured ? t('s4') : t('s4e'), t('s5'), t('s6')];
  return `<header class="bar"><button class="ico" data-a="board" aria-label="${t('back')}">${ico('back')}</button><span class="plate">${esc(j.plate || '?')}</span><div class="who"><b>${esc([j.brand, j.model].filter(Boolean).join(' '))}</b><br>${esc(j.customer.name)}</div>
  <nav class="steps">${STEPS.map((s, n) => `<button data-a="step" data-v="${s}" class="${n < reached(j) ? 'past' : ''}" ${s === step ? 'aria-current="step"' : ''}>${names[n]}</button>`).join('')}</nav><button class="ico" data-a="askdel" data-id="${esc(j.id)}" aria-label="${t('remove')}">${ico('bin')}</button>${langs()}</header>`;
}
const field = (j, path, label, x = {}) => { const v = path.split('.').reduce((o, k) => o[k], j); return `<label class="f"><span>${label}</span><input id="f-${path.replace('.', '-')}" data-f="${path}" value="${esc(v)}" autocomplete="off" ${x.type ? `type="${x.type}"` : ''} ${x.mode ? `inputmode="${x.mode}"` : ''} ${x.more || 'spellcheck="false"'} class="${x.cls || ''}"></label>`; };
const seg = (act, now, list) => `<div class="seg" role="group">${list.map(([v, label]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${String(now) === String(v)}">${label}</button>`).join('')}</div>`;

/* A bike we know from an earlier job. A whole number fills the empty
   fields by itself; the end of a chassis number, or two numbers that do not go together, waits for a tap. */
const at = (j, path) => path.split('.').reduce((o, k) => o[k], j);
const put = (j, path, v) => { const p = path.split('.'), last = p.pop(); p.reduce((o, k) => o[k], j)[last] = v; };
const OWNER = ['customer.name', 'customer.phone', 'customer.address'];
function knownCard(j) {
  const k = ui.known && ui.known.id === j.id && ui.known.found;
  if (!k) return '<div id="known"></div>';
  const theirs = OWNER.some((f) => k.was && k.was[f] && at(j, f) === k.was[f]), day = k.when ? k.when.split('-').reverse().join('.') : '';
  const where = t('from_' + k.from) + (day ? ', ' + esc(day) : '');
  if (k.was) return `<div id="known" class="known done"><div><b>${where}</b><span>${t('filled')}</span></div>${theirs ? `<button class="btn quiet" data-a="notowner">${t('notowner')}</button>` : ''}</div>`;
  return `<div id="known" class="known"><div><small>${where}</small><b>${esc([k.plate, k.brand, k.model, k.color].filter(Boolean).join(' '))}</b><span>${esc([k.customer.name, k.customer.phone].filter(Boolean).join(', '))}</span></div><button class="btn red" data-a="fill">${t('fill')}</button></div>`;
}
/** Fills what is empty; answers what it wrote, {field: value}, or nothing */
function fillFrom(j, k) {
  const was = {}, fresh = !j.model, key = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  for (const f of ['plate', 'brand', 'model', 'year', 'color', 'chassis', 'engine', ...OWNER]) { const v = at(k, f); if (v && v !== at(j, f) && (!at(j, f) || (f === 'brand' && fresh))) { put(j, f, v); was[f] = v; } }
  if (key(j.chassis) && key(k.chassis) !== key(j.chassis) && key(k.chassis).endsWith(key(j.chassis))) j.chassis = k.chassis;   // staff typed its end
  if (was.model) j.type = SCOOTERS.test(k.model) ? 'scooter' : 'bike';
  return Object.keys(was).length ? was : null;
}
const unfill = (j, was, only = Object.keys(was)) => only.forEach((f) => { if (was[f] && at(j, f) === was[f]) put(j, f, f === 'brand' ? MAKE : ''); });
/** The two numbers as staff typed them, without one that was filled in here */
const typedNumbers = (j, was = {}) => { const n = (f, least) => (j[f] === was[f] || j[f].replace(/[^A-Z0-9]/gi, '').length < least ? '' : j[f]); return { id: j.id, plate: n('plate', 5), chassis: n('chassis', 6) }; };
const what = (n) => n.plate + '|' + n.chassis;
let asking = 0;
async function lookKnown(id) {
  let j = route().job;
  if (!j || j.id !== id) return;
  const old = ui.known && ui.known.id === id ? ui.known : null, was = (old && old.found && old.found.was) || {};
  const typed = typedNumbers(j, was), now = { ...old, id, what: what(typed) };
  if (now.what === (old ? old.what : '|')) return;
  ui.known = now;
  let k = null;
  const n = ++asking;
  try { if (now.what !== '|') k = await store.known(typed); } catch (_) { if (ui.known === now) ui.known = old; return; }
  j = route().job;
  if (n !== asking || ui.known !== now || !j || j.id !== id) return;
  if (now.found && now.found.was) unfill(j, now.found.was);            // the number was corrected: that was another bike
  if (k && k.customer) { if (now.refused === k.customer.name) k.customer = { name: '', phone: '', address: '' }; if (k.sure) k.was = fillFrom(j, k); now.found = k.was || fillFrom(JSON.parse(JSON.stringify(j)), k) ? k : null; } else now.found = null;
  if (Object.keys(was).length || (now.found && now.found.was)) save(j, true);
  renderAround();
}
/** Another number is being typed: what the first one filled in goes at once, so the job never holds two bikes */
function otherNumber(j, f) {
  const k = ui.known && ui.known.id === j.id && ui.known.found, key = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!k || !k.was || k.was[f] || key(j[f]) === key(k[f])) return;
  unfill(j, k.was); ui.known = { ...ui.known, what: '', found: null }; renderAround();
}
let pause = 0;
const lookSoon = (j) => { clearTimeout(pause); pause = setTimeout(lookKnown, 700, j.id); };
/** Draws the page again but leaves the field alone in which somebody is typing */
function renderAround() {
  const el = document.activeElement, main = $('#scroll-info'), { job, step } = route();
  if (!typing()) return render();
  if (step !== 'info' || !main || !main.contains(el)) return;
  const next = document.createElement('div');
  next.innerHTML = infoView(job);
  const swap = (a, b) => { if (!a.contains(el)) a.replaceWith(b); else if (a !== el) { const news = [...b.children]; [...a.children].forEach((c, i) => news[i] && swap(c, news[i])); } };
  swap(main, next.firstElementChild);
  if (el.dataset.f && !el.value) el.value = at(job, el.dataset.f) || '';
}

function infoView(j) {
  return `<main class="form" id="scroll-info"><div class="in"><section><h2>${t('bike')}</h2>${field(j, 'plate', t('plate'), { cls: 'big', more: 'autocapitalize="characters" spellcheck="false"' })}${field(j, 'chassis', t('chassis'), { more: 'autocapitalize="characters" spellcheck="false"' })}${knownCard(j)}
  ${seg('type', j.type, [['scooter', t('scooter')], ['bike', t('motorbike')]])}
  <div class="pickers">${Object.keys(BRANDS).map((b) => `<button data-a="brand" data-v="${b}" aria-pressed="${j.brand === b}">${b}</button>`).join('')}</div>
  ${field(j, 'model', t('model'))}<div class="pickers">${(BRANDS[j.brand] || []).map((m) => `<button data-a="model" data-v="${esc(m)}" aria-pressed="${j.model === m}">${esc(m)}</button>`).join('')}</div>
  <div class="pair">${field(j, 'year', t('year'), { mode: 'numeric' })}${field(j, 'color', t('color'))}</div><div class="pickers">${COLOURS.map((c) => `<button data-a="colour" data-v="${c}" aria-pressed="${j.color === c}"><i class="dot" style="background:${paintOf(c)}"></i>${c}</button>`).join('')}</div><div class="pair">${field(j, 'engine', t('engine'), { more: 'autocapitalize="characters" spellcheck="false"' })}${field(j, 'km', t('km'), { mode: 'numeric' })}</div></section>
  <section><h2>${t('customer')}</h2>${field(j, 'customer.name', t('name'))}${field(j, 'customer.phone', t('phone'), { type: 'tel' })}${field(j, 'customer.address', t('address'))}
  <h2>${t('whopays')}</h2>${seg('insured', j.insured, [[true, t('yesins')], [false, t('noins')]])}
  ${j.insured ? `<label class="f"><span>${t('company')}</span><select id="f-company" data-f="ins.company"><option value="">${t('pick')}</option>${[...new Set([...Object.keys(INSURERS), j.ins.company].filter(Boolean))].map((c) => `<option ${c === j.ins.company ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label><div class="pair">${field(j, 'ins.policy', t('policy'))}${field(j, 'ins.claim', t('claim'))}</div>${field(j, 'ins.date', t('accident'), { type: 'date' })}` : ''}
  <button class="btn red wide" data-a="step" data-v="damage">${t('next')}: ${t('s2')}</button></section></div></main>`;
}

function rowsHtml(j) {
  const list = linesFor(j, 'quote'), parts = list.filter((l) => !isWork(l)), work = list.filter(isWork);
  let n = 0;
  const row = (l) => `<div class="row ${l.id === ui.fresh ? 'new' : ''}" id="l-${esc(l.id)}"><span class="n">${++n}</span><button class="what ${l.name ? '' : 'none'}" data-a="edit" data-id="${esc(l.id)}"><b>${l.name ? esc(lineName(l)) : esc(l.said) || t('unread')}</b><small>${l.ink ? inkSvg(l.ink) : siName(l)}${l.work !== 'new' && l.work !== 'labour' ? ` <em>${t(l.work)}</em>` : ''}${l.unsure ? ` <em>${t('check')}</em>` : ''}${l.note ? ` ${esc(l.note)}` : ''}</small></button><button class="qty" data-a="edit" data-id="${esc(l.id)}">x <b>${esc(l.qty)}</b></button><button class="pr ${Number(l.price) ? '' : 'no'}" data-a="price" data-id="${esc(l.id)}">${Number(l.price) ? rs(amount(l)) : t('price')}</button></div>`;
  return parts.map(row).join('') + (work.length ? `<div class="sect">${t('labour')}, ${t('fix')}, ${t('paint')}</div>` + work.map(row).join('') : '');
}
const siName = (l) => { const x = partByName(l.name); return ui.lang === 'si' && x ? esc(x.si) : esc(l.said && l.said !== l.name ? l.said : ''); };

function damageView(j) {
  const count = {};
  j.lines.forEach((l) => { const z = zoneOf(l); if (z) count[z] = (count[z] || 0) + 1; });
  const has = (en, side) => j.lines.some((l) => !l.extra && l.name === en && (side === undefined || l.side === side));
  const chip = (x) => (x.side ? `<span class="chip"><button data-a="part" data-v="${esc(x.en)}" class="${has(x.en, '') ? 'has' : ''}">${ui.lang === 'si' ? x.si : esc(x.en)}</button><button data-a="part" data-v="${esc(x.en)}" data-side="L" class="${has(x.en, 'L') ? 'has' : ''}">${t('L')}</button><button data-a="part" data-v="${esc(x.en)}" data-side="R" class="${has(x.en, 'R') ? 'has' : ''}">${t('R')}</button></span>` : `<span class="chip"><button data-a="part" data-v="${esc(x.en)}" class="${has(x.en) ? 'has' : ''}">${ui.lang === 'si' ? x.si : esc(x.en)}</button></span>`);
  const paint = paintOf(j.color), strokes = penOf(j), written = inkRows(strokes, ROW);
  const blankRows = Math.max(6, (written.length ? written[written.length - 1].row + 1 : 0) + 3), start = linesFor(j, 'quote').length, total = quoteTotal(j);
  const pen = store.pen || strokes.length;   // without the pen's lines, what was written before they were switched off is still there to take
  const shotsLeft = SHOTS.filter(([, cap]) => !j.photos.some((x) => x.cap === cap));
  const blank = Array.from({ length: blankRows }, (_, n) => `<i><span>${start + n + 1}</span></i>`).join('');
  return `<main class="two"><section class="bikepane" id="scroll-bike"><div class="tabs"><button data-a="pane" data-v="parts" aria-pressed="${ui.pane === 'parts'}">${t('parts')}</button><button data-a="pane" data-v="photos" aria-pressed="${ui.pane === 'photos'}">${t('photos')} ${j.photos.length || ''}</button></div>
  ${ui.pane === 'parts' ? `<div class="art" style="${paint ? `--paint:${paint}` : ''}">${bikeSvg(j.type)}</div>
  <div class="zones">${ZONES.map((z) => `<button data-a="zone" data-v="${z.id}" aria-pressed="${ui.zone === z.id}">${ui.lang === 'si' ? z.si : z.en}${count[z.id] ? ` (${count[z.id]})` : ''}</button>`).join('')}</div>
  <div class="chips">${partsAt(ui.zone, j).map(chip).join('')}</div>`
    : `<div style="height:10px"></div><div class="shots">${j.photos.map((x) => `<figure class="shot"><img src="${esc(store.photoUrl(x.id))}" alt="${esc(x.cap)}"><figcaption class="cap">${esc(shotName(x.cap))}</figcaption><button class="x" data-a="dropphoto" data-id="${esc(x.id)}" aria-label="${t('del')}">${ico('x')}</button></figure>`).join('')}${shotsLeft.map(([k, cap]) => shot(cap, t(k), 'need')).join('')}${shot('Damage', t('takephoto'), 'more')}</div>`}</section>
  <section class="book" id="scroll-book"><div class="top"><div><h2>${t('page')}</h2><p>${t(pen ? 'pagehint' : 'typehint')}</p></div><span class="no">${docNo(j, 'quote')}</span></div>
  <div class="rows">${rowsHtml(j)}${pen ? `<div class="pad">${blank}${strokes.length ? '' : `<p class="hint">${t(ui.finger ? 'hintfinger' : 'hint')}</p>`}<canvas id="pad"></canvas></div>` : `<button class="pad" data-a="type">${blank}<span class="hint">${t('hinttype')}</span></button>`}</div>
  <div id="inkbar">${inkBar(written.length)}</div>
  <div class="foot">${pen ? `<button class="btn" data-a="finger" aria-label="${t('finger')}" aria-pressed="${ui.finger}" style="${ui.finger ? 'background:var(--ink);color:#fff' : ''}">${ico('pen')}<span>${t('finger')}</span></button>` : ''}<button class="btn" data-a="type" aria-label="${t('typeit')}">${ico('key')}<span>${t('typeit')}</span></button><div class="sum"><small>${t('total')}</small><b>Rs. ${rs(total)}</b></div><button class="btn red" data-a="step" data-v="quote">${j.insured ? t('s3') : t('s3e')}</button></div></section></main>`;
}
const inkBar = (n) => (n || ui.busy === 'read' ? `<div class="inkbar"><button class="btn" data-a="inkundo" ${ui.busy ? 'disabled' : ''}>${ico('undo')}${t('undo')}</button><button class="btn red ${ui.busy === 'read' ? 'busy' : ''}" data-a="read" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'read' ? ico('spin') + t('reading') : ico('tick') + t(store.canRead ? 'read' : 'take', { n })}</button></div>` : '');
const shot = (cap, label, cls) => (store.canPhoto ? `<label class="shot ${cls}"><span>${ico('cam')}${esc(label)}</span><input type="file" accept="image/jpeg,image/*" capture="environment" hidden data-shot="${esc(cap)}"></label>` : '');
const shotName = (cap) => { const f = [...SHOTS, ['pdam', 'Damage'], ['pletter', 'Approval letter']].find(([, c]) => c === cap); return f ? t(f[0]) : cap; };

function needs(j) {
  const l = linesFor(j, 'quote'), out = [], np = l.filter((x) => !Number(x.price)).length, nn = l.filter((x) => !x.name).length;
  if (!l.length) out.push(['nl', 'damage']);
  if (nn) out.push(['nn', 'damage', nn]);
  if (np) out.push(['np', 'prices', np]);
  if (!j.plate) out.push(['nplate', 'info']);
  if (!j.customer.name) out.push(['nname', 'info']);
  if (j.insured && !j.ins.company) out.push(['nco', 'info']);
  if (j.insured && !j.chassis) out.push(['nch', 'info']);
  if (j.insured && !j.photos.length) out.push(['nph', 'photos']);
  return out;
}
const pdfButton = (kind, label, cls = 'black') => `<button class="btn ${cls} wide ${ui.busy === kind ? 'busy' : ''}" data-a="pdf" data-v="${kind}" ${ui.busy ? 'disabled' : ''}>${ui.busy === kind ? ico('spin') + t('making') : ico('file') + label}</button>`;
function quoteView(j) {
  const miss = needs(j);
  return `<main class="two" style="grid-template-columns:minmax(0,1fr) 330px"><section class="desk" id="scroll-a4">${paperHtml(paper(j, 'quote'), store.photoUrl)}</section><aside class="side" id="scroll-side">
  ${miss.length ? `<h2>${t('todo')}</h2>${miss.map(([k, v, n]) => `<button class="fix" data-a="fix" data-v="${v}">${t(k, { n })}</button>`).join('')}<div style="height:12px"></div>` : `<p class="good">${t('allgood')}</p>`}
  ${field(j, 'discount', t('discount'), { mode: 'numeric' })}${pdfButton('quote', t('pdf'))}
  <button class="btn red wide" data-a="sent" ${linesFor(j, 'quote').length ? '' : 'disabled'}>${j.insured ? t('given') : t('givene')}</button>${j.dates.quote ? `<p class="tell">${t('givenon', { d: showDate(j.dates.quote) })}</p>` : ''}</aside></main>`;
}

function answerRow(j, l, n) {
  return `<div class="dec ${l.ok === false ? 'cut' : ''}"><span class="n">${n}</span><div class="what"><b>${esc(lineName(l))}</b><small>${t(l.work)}, x ${esc(l.qty)}</small></div><span class="q">${rs(amount(l))}</span>${j.insured ? `<button class="a" data-a="okamt" data-id="${esc(l.id)}">${l.code ? `<i>${esc(codeName(l.code))}</i>` : ''}${l.ok ? rs(okAmount(l)) : l.code ? '' : t('code')}</button>` : '<span></span>'}<div class="yn"><button class="y" data-a="ok" data-id="${esc(l.id)}" data-v="1" aria-pressed="${l.ok === true}" aria-label="${t('passed')}">${ico('tick')}</button><button class="x" data-a="ok" data-id="${esc(l.id)}" data-v="0" aria-pressed="${l.ok === false}" aria-label="${t('cut')}">${ico('x')}</button></div></div>`;
}
function answerView(j) {
  const l = linesFor(j, 'quote'), quoted = sum(l), passed = sum(l, okAmount), letter = j.photos.find((x) => x.cap === 'Approval letter');
  return `<main class="two" style="grid-template-columns:minmax(0,1fr) 330px"><section class="book" id="scroll-ans"><div class="top"><div><h2>${j.insured ? t('s4') : t('s4e')}</h2><p>${j.insured ? t('answerhint') : t('answere')}</p></div><button class="btn" style="margin-left:auto" data-a="allok">${ico('tick')}${t('allpass')}</button></div>
  <div class="rows">${l.length ? `<div class="dec heads"><span></span><span></span><span>${t('quoted')}</span><span>${j.insured ? t('passed') : ''}</span><span></span></div>` : ''}${l.map((x, n) => answerRow(j, x, n + 1)).join('')}</div></section>
  <aside class="side" id="scroll-side"><div class="nums"><div><span>${t('quoted')}</span><b>${rs(quoted)}</b></div><div class="t"><span>${t('passed')}</span><b>${rs(passed)}</b></div>${l.some((x) => x.ok !== undefined && x.ok !== null) && quoted > passed ? `<div><span>${t('cut')}</span><b>${rs(quoted - passed)}</b></div>` : ''}</div>
  ${j.insured ? `${field(j, 'ins.assessor', t('assessor'))}<button class="signed" data-a="sign">${j.ins.sign ? inkSvg(j.ins.sign) : ico('pen') + ' '}${t('sign')}</button>${pdfButton('checked', t('checked'))}${field(j, 'ins.ref', t('ref'))}${field(j, 'ins.okDate', t('okdate'), { type: 'date' })}<div class="shots" style="padding:0;grid-template-columns:1fr;margin-bottom:14px">${letter ? `<figure class="shot"><img src="${esc(store.photoUrl(letter.id))}" alt=""><figcaption class="cap">${t('pletter')}</figcaption><button class="x" data-a="dropphoto" data-id="${esc(letter.id)}" aria-label="${t('del')}">${ico('x')}</button></figure>` : shot('Approval letter', t('letter'), 'need')}</div>` : ''}
  <button class="btn red wide" data-a="start" ${l.some((x) => x.ok) ? '' : 'disabled'}>${t('start')}</button></aside></main>`;
}

function repairView(j) {
  const main = linesFor(j, 'quote'), doing = main.filter((l) => l.ok), cut = main.filter((l) => l.ok === false), open = j.insured && answered(j) ? main.filter((l) => l.ok !== true && l.ok !== false) : [], extra = linesFor(j, 'extra'), all = [...doing, ...extra.filter((l) => l.ok)], fin = all.filter((l) => l.done).length;
  const tick = (l) => `<button class="tick" data-a="tick" data-id="${esc(l.id)}" aria-pressed="${!!l.done}"><span class="box">${ico('tick')}</span><span><b>${esc(lineName(l))}</b><small>${ui.lang === 'si' && partByName(l.name) ? partByName(l.name).si + ', ' : ''}${t(l.work)}</small></span><span class="end">x ${esc(l.qty)}</span></button>`;
  const ask = (l, act) => `<div class="row ask"><span class="n"></span><button class="what ${l.name ? '' : 'none'}" data-a="${act === 'price' ? 'edit' : act}" data-id="${esc(l.id)}"><b>${esc(lineName(l))}</b><small>${t('approvedq')}</small></button><div class="yn"><button class="y" data-a="ok" data-id="${esc(l.id)}" data-v="1" aria-pressed="false" aria-label="${t('passed')}">${ico('tick')}</button><button class="x" data-a="ok" data-id="${esc(l.id)}" data-v="0" aria-pressed="${l.ok === false}" aria-label="${t('cut')}">${ico('x')}</button></div><button class="pr ${Number(l.price) ? '' : 'no'}" data-a="${act}" data-id="${esc(l.id)}">${l.code ? esc(codeName(l.code)) + ' ' : ''}${Number(l.price) ? rs(amount(l)) : t('price')}</button></div>`;
  return `<main class="two" style="grid-template-columns:minmax(0,1fr) 330px"><section class="book" id="scroll-rep"><div class="top"><div><h2>${t('s5')}</h2><p>${t('tickhint')}</p></div></div>
  ${j.insured && !answered(j) ? `<p class="warn">${t('notyet')}</p>` : ''}
  <div class="rows">${doing.map(tick).join('')}${open.length ? `<div class="sect">${t('waitlines')}</div>${open.map((l) => ask(l, 'okamt')).join('')}` : ''}${cut.length ? `<div class="sect">${t('cutlines')}</div><p class="tell" style="padding:8px 14px 0 60px;margin:0">${j.insured ? t('cuthint') : ''}</p>${cut.map(tick).join('')}` : ''}
  <div class="sect" style="padding-top:22px">${t('more')}</div><p class="tell" style="padding:8px 14px 0 60px;margin:0">${j.insured ? t('morehint') : ''}</p>
  ${extra.map((l) => (l.ok ? `<div class="tickx">${tick(l)}<button class="ico" data-a="ok" data-id="${esc(l.id)}" data-v="1" aria-label="${t('undo')}">${ico('undo')}</button></div>` : ask(l, 'price'))).join('')}
  <div style="padding:14px 14px 30px 60px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" data-a="extra">${ico('plus')}${t('addmore')}</button></div></div></section>
  <aside class="side" id="scroll-side"><h2>${t('ofdone', { n: all.length, m: fin })}</h2><div class="meter"><i style="width:${all.length ? (100 * fin) / all.length : 0}%"></i></div>
  ${extra.length && j.insured ? pdfButton('extra', t('morepdf'), '') : ''}
  ${j.insured ? `<label class="check"><input type="checkbox" data-f="oldKept" ${j.oldKept ? 'checked' : ''}>${t('oldkept')}</label>` : ''}
  <button class="btn red wide" data-a="ready" ${j.lines.some((l) => l.done) ? '' : 'disabled'}>${t('ready')}</button></aside></main>`;
}

function billView(j) {
  const l = linesFor(j, 'invoice');
  if (!l.length) return `<main class="empty" style="background:#fff">${bikeSvg(j.type)}<div><h2>${t('s6')}</h2><p>${t('billempty')}</p><button class="btn red" data-a="step" data-v="repair">${t('s5')}</button></div></main>`;
  const total = billSum(j), passed = Math.min(total, sum(l, okAmount));
  return `<main class="two" style="grid-template-columns:minmax(0,1fr) 330px"><section class="desk" id="scroll-a4">${paperHtml(paper(j, 'invoice'), store.photoUrl)}</section><aside class="side" id="scroll-side">
  <div class="nums"><div class="t"><span>${t('billtotal')}</span><b>${rs(total)}</b></div>${j.insured ? `<div><span>${t('inspassed')}</span><b>${rs(passed)}</b></div>${total > passed ? `<div><span>${t('ownpart')}</span><b>${rs(total - passed)}</b></div>` : ''}` : ''}</div>${j.insured ? `<p class="tell">${t('owntell')}</p>` : ''}
  ${erpBox(j, total)}${!j.bill ? `<p class="tell">${t('billfirst')}</p></aside></main>` : `
  <p class="tell" style="margin-bottom:4px">${t('payhow')}</p>${seg('payhow', j.paid.how, ['Cash', 'Card', 'Bank'].map((k) => [k, t(k)]))}
  ${j.paid.date ? `<p class="good">${t('handedon', { d: showDate(j.paid.date) })}</p>` : `<button class="btn red wide" data-a="handed" ${j.paid.how ? '' : 'disabled'}>${t('handed')}</button>`}
  ${pdfButton('invoice', t('pdf'))}</aside></main>`}`;
}
function erpBox(j, total) {
  const b = j.bill, left = noItem(j), off = b && Math.abs(b.total - total) > 0.99, button = (label, cls) => `<button class="btn ${cls} wide ${ui.busy === 'erp' ? 'busy' : ''}" data-a="toerp" ${ui.busy ? 'disabled' : ''}>${ui.busy === 'erp' ? ico('spin') : ''}${label}</button>`;
  const said = ui.erpSaid && ui.erpSaid.id === j.id && !(b && b.docstatus) ? `<p class="warn" role="alert">${esc(ui.erpSaid.text)}</p>` : '';
  return `<section class="erp"><h2>${t('erpbill')}</h2>${said}${left.length ? `<p class="tell">${t('pickfirst')}</p>${left.map((l) => `<button class="fix" data-a="pickitem" data-id="${esc(l.id)}">${esc(lineName(l))}</button>`).join('')}` : ''}
  ${b ? `<p class="no">${esc(b.name)}</p><p class="${b.docstatus ? 'good' : 'tell'}">${t(b.docstatus ? 'isdone' : 'isdraft')}</p>${off ? `<p class="warn">${t('differs', { n: rs(b.total) })}</p>` : ''}${b.docstatus ? '' : button(t('again'), 'quiet')}` : button(t('tobill'), 'red')}</section>`;
}

/* Drawing */
const VIEWS = { info: infoView, damage: damageView, quote: quoteView, answer: answerView, repair: repairView, bill: billView };
function render() {
  if (!store) return;
  const at = {}, focus = document.activeElement && document.activeElement.id;
  document.querySelectorAll('[id^=scroll-]').forEach((el) => { at[el.id] = el.scrollTop; });
  const two = $('.two'), twoTop = two ? two.scrollTop : 0, { job, step } = route();
  document.documentElement.lang = ui.lang;
  if (pad) { pad = null; }
  $('#app').innerHTML = job ? jobBar(job, step) + VIEWS[step](job) : boardView();
  if (step === ui.lastStep) { for (const id in at) { const el = document.getElementById(id); if (el) el.scrollTop = at[id]; } if ($('.two')) $('.two').scrollTop = twoTop; }
  ui.lastStep = step;
  const tab = $('.steps [aria-current]'), strip = $('.steps');
  if (tab) strip.scrollLeft = tab.offsetLeft - strip.offsetLeft - 60;
  if (job && step === 'damage') { dressBike(job); startPad(job); }
  if (focus && document.getElementById(focus) && !$('#over').firstChild) document.getElementById(focus).focus({ preventScroll: true });
}
function dressBike(j) {
  const svg = $('.bikepane .bike');
  if (!svg) return;
  const count = {};
  j.lines.forEach((l) => { const z = zoneOf(l); if (z) count[z] = (count[z] || 0) + 1; });
  const box = {};
  svg.querySelectorAll('[data-z]').forEach((g) => {
    const z = g.dataset.z, b = g.getBBox(), a = box[z];
    g.classList.toggle('on', z === ui.zone);
    box[z] = a ? [Math.min(a[0], b.x), Math.min(a[1], b.y), Math.max(a[2], b.x + b.width), Math.max(a[3], b.y + b.height)] : [b.x, b.y, b.x + b.width, b.y + b.height];
  });
  svg.classList.toggle('pick', ZONES.some((z) => z.id === ui.zone && box[z.id]));
  const spots = { rwheel: j.type === 'bike' ? [134, 380] : [128, 384], fwheel: j.type === 'bike' ? [540, 382] : [534, 384], handle: [392, 40], rear: j.type === 'bike' ? [170, 176] : [196, 186], engine: j.type === 'bike' ? [330, 300] : [222, 324], body: j.type === 'bike' ? [356, 172] : [250, 240], front: j.type === 'bike' ? [478, 146] : [500, 200] };
  for (const z in count) if (spots[z]) svg.insertAdjacentHTML('beforeend', `<g class="pin"><circle cx="${spots[z][0]}" cy="${spots[z][1]}" r="16"/><text x="${spots[z][0]}" y="${spots[z][1] + 7.5}">${count[z]}</text></g>`);
}
function startPad(j) {
  const c = $('#pad');
  if (!c) return;
  pad = new Ink(c, { rowH: ROW, strokes: ui.ink[j.id], finger: ui.finger, onChange: () => {
    keepPen(j);
    const rows = inkRows(ui.ink[j.id], ROW), have = document.querySelectorAll('.pad i').length;
    const hint = $('.pad .hint'); if (hint) hint.remove();
    $('#inkbar').innerHTML = inkBar(rows.length);
    if (rows.length && rows[rows.length - 1].row >= have - 2) render();
  } });
}
let wide = 0;
addEventListener('resize', () => { if (pad && Math.abs(wide - innerWidth) > 1) { wide = innerWidth; pad.size(); } });

/* Sheets: line editor and price keys */
const over = $('#over');
const shut = () => { over.innerHTML = ''; ui.sheet = null; };
function editSheet(j, l, isNew) {
  ui.sheet = { kind: 'edit', id: l.id };
  const draw = () => {
    const x = partByName(l.name);
    over.innerHTML = `<form class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${t('item')}</h2><button type="button" data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div>${l.ink ? inkSvg(l.ink) : ''}
    <input id="e-name" type="text" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${t('itemhint')}" aria-label="${t('printed')}" value="${esc(l.name || l.said)}"><div class="sug" id="e-sug"></div>
    ${!x || x.side ? seg('', l.side, [['', t('noside')], ['L', t('left')], ['R', t('right')]]).replace(/data-a=""/g, 'data-s="side" type="button"') : ''}
    ${seg('', l.work, ['new', 'fix', 'paint', 'labour'].map((k) => [k, t(k)])).replace(/data-a=""/g, 'data-s="work" type="button"')}
    <div class="pair" style="align-items:end"><div class="f"><span>${t('qty')}</span><div class="step"><button type="button" data-s="less" aria-label="-">−</button><b>${esc(l.qty)}</b><button type="button" data-s="plus" aria-label="+">+</button></div></div><label class="f"><span>${t('one')}</span><input id="e-price" inputmode="numeric" autocomplete="off" value="${esc(l.price)}"></label></div>
    <div class="acts">${isNew ? '' : `<button type="button" class="btn quiet" data-s="del">${t('del')}</button>`}<span class="grow"></span><button class="btn red" style="min-width:150px">${t('done')}</button></div></form>`;
    suggest();
  };
  const suggest = () => { $('#e-sug').innerHTML = findParts($('#e-name').value, j).map((x) => `<button type="button" data-s="take" data-v="${esc(x.en)}">${ui.lang === 'si' ? x.si : esc(x.en)}</button>`).join(''); };
  const was = l.name + l.side + l.work;
  const keep = () => { const v = $('#e-name').value.trim(); if (v !== (l.name || l.said)) { const x = findParts(v, j, 1)[0]; if (x && [x.en, x.si].includes(v)) l.name = x.en; else { l.name = v; l.zone ||= here(); } } l.price = $('#e-price').value.replace(/[^\d.]/g, ''); };
  draw();
  if (isNew) $('#e-name').focus();
  over.oninput = (e) => { if (e.target.id === 'e-name') suggest(); };
  over.onsubmit = (e) => { e.preventDefault(); keep(); delete l.unsure; if (was !== l.name + l.side + l.work) { delete l.item; delete l.outside; } if (!l.name && !l.said && !l.ink) j.lines = j.lines.filter((k) => k !== l); else if (isNew && !j.lines.includes(l)) j.lines.push(l); ui.fresh = l.id; shut(); save(j, true); render(); };
  over.onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const { s, v } = b.dataset;
    if (s === 'shut') return shut();
    keep();
    if (s === 'take') { const x = partByName(v); l.name = x.en; if (x.work) l.work = 'labour'; else if (l.work === 'labour') l.work = 'new'; if (!x.side) l.side = ''; }
    if (s === 'side') l.side = v;
    if (s === 'work') l.work = v;
    if (s === 'less') l.qty = Math.max(1, l.qty - 1);
    if (s === 'plus') l.qty += 1;
    if (s === 'del') { const n = j.lines.indexOf(l); j.lines.splice(n, 1); shut(); save(j, true); render(); toast(t('gone'), () => { j.lines.splice(n, 0, l); save(j, true); render(); }); return; }
    draw();
  };
}
// The Items of the ERP that this part can be: price, stock, original or after market
const itemName = (x) => x.name.replace(/^[0-9A-Z]{4,6}-[0-9A-Z]{2,5}-[0-9A-Z]+\s*-?\s*/i, '') || x.name;
const itemsHtml = (found, picked) => (!found ? `<p class="tell">${ico('spin')}</p>` : !found.length ? `<p class="tell">${t('nofound')}</p>` : found.map((x) => `<button type="button" data-s="item" data-v="${esc(x.code)}" aria-pressed="${x.code === picked}"><b>${esc(itemName(x))}</b><span>${x.sold > 4 ? `<i class="hot">${t('often')}</i> ` : ''}<i class="${x.make === 'Original' ? 'org' : ''}">${t(x.make)}</i> <em class="${x.stock > 0 ? 'in' : ''}">${x.stock > 0 ? t('stock', { n: rs(x.stock) }) : t('nostock')}</em> ${esc(x.code)}</span><strong>${x.price ? rs(x.price) : t('noprice')}</strong></button>`).join(''));
function itemFinder(j, l, onList) {
  let found = null, last = 0, timer;
  const load = async (typed = '') => { const n = ++last; try { const r = await store.items(j, l, typed); if (n === last) found = r; } catch (_) { if (n === last) found = []; } if (n === last) onList(found); };
  load();
  return { list: () => found, find: (v) => { clearTimeout(timer); timer = setTimeout(() => load(v.trim()), 450); } };
}
function priceSheet(j, l, mode = 'price') {
  ui.sheet = { kind: 'price', id: l.id };
  const shop = mode === 'price' && l.work === 'new' && !!l.name;
  let typed = '';
  const items = shop && itemFinder(j, l, () => { const el = $('#k-items'); if (el && ui.sheet && ui.sheet.id === l.id) el.innerHTML = itemsHtml(items.list(), (l.item || {}).code); });
  let v = '', fresh = true;
  const near = (k) => (k.model === j.model ? 2 : 0) + (k.color && k.color === j.color ? 1 : 0);
  const now = mode === 'okAmt' ? (l.ok === false ? 0 : l.okAmt || amount(l)) : l.price, same = mode === 'okAmt' ? [] : [...jobs].filter((k) => k !== j).sort((a, b) => near(b) - near(a) || (b.changed || 0) - (a.changed || 0)).flatMap((k) => k.lines.filter((x) => x.name && x.name === l.name && x.work === l.work && Number(x.price)).map((x) => [Number(x.price), [k.model, (partByName(l.name) || {}).c ? k.color : ''].filter(Boolean).join(' ')]));
  const seen = new Set(), offers = same.filter(([p]) => !seen.has(p) && seen.add(p)).slice(0, 3);
  const main = linesFor(j, 'quote');
  let code = mode === 'okAmt' ? l.code || '' : '';
  const nextOne = () => (mode === 'okAmt' ? main[main.indexOf(l) + 1] : j.lines.filter((x) => !!x.extra === !!l.extra).find((x) => x !== l && !Number(x.price)));
  v = now ? String(now) : '';
  const draw = () => {
    over.innerHTML = `<div class="sheet key ${shop ? 'shop' : ''}" role="dialog" aria-modal="true">${shop ? `<div class="stock"><h3>${t('stockof')}</h3><input id="k-find" type="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${t('search')}" aria-label="${t('search')}" value="${esc(typed)}"><div id="k-items" class="items">${itemsHtml(items.list(), (l.item || {}).code)}</div></div>` : ''}<div class="keys"><div class="h"><h2>${esc(lineName(l))}${l.qty > 1 ? ` x ${esc(l.qty)}` : ''}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div>
    ${mode === 'okAmt' ? `<div class="codes-pick">${Object.entries(CODES).map(([k, c]) => `<button data-s="code" data-v="${k}" aria-pressed="${code === k}">${codeName(k)}<small>${c.en}</small></button>`).join('')}</div>` : ''}<output>${v ? Number(v).toLocaleString('en-LK') : '0'}</output><div class="sug" style="margin-bottom:0;min-height:0">${offers.map(([p, m]) => `<button data-s="set" data-v="${p}">${rs(p)} <small>${esc(m || t('before'))}</small></button>`).join('')}</div>
    <div class="grid">${['1', '2', '3', 'del', '4', '5', '6', 'go', '7', '8', '9', '00', '0', '000'].map((k) => (k === 'del' ? `<button data-s="back" aria-label="${t('undo')}">⌫</button>` : k === 'go' ? `<button class="go ${nextOne() ? '' : 'all'}" data-s="ok">${nextOne() ? t('next') : t('done')}</button>` : `<button data-s="k" data-v="${k}">${k}</button>`)).join('')}${nextOne() ? `<button class="go k" style="grid-row:auto" data-s="end">${t('done')}</button>` : ''}</div></div></div>`;
  };
  const put = () => {
    const c = CODES[code];
    if (mode === 'okAmt') { l.code = code; l.ok = c && c.cut ? false : c && c.wait ? null : v !== ''; if (l.ok === false || v === '' || Number(v) === amount(l)) delete l.okAmt; else l.okAmt = Number(v); if (!l.ok) l.done = false; } else l.price = v === '' ? '' : Number(v);
    save(j, true);
  };
  draw();
  over.oninput = (e) => { if (e.target.id === 'k-find') { typed = e.target.value; items.find(typed); } };
  over.onsubmit = null;
  over.onclick = (e) => {
    if (e.target === over) return shut();
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const { s, v: x } = b.dataset;
    if (s === 'shut') return shut();
    if (s === 'item') { const it = items.list().find((k) => k.code === x), at = $('#k-items').scrollTop; if ((l.item || {}).code === x) delete l.item; else { l.item = { code: it.code, name: it.name, make: it.make }; delete l.outside; if (it.price) { v = String(it.price); fresh = true; } } save(j); draw(); $('#k-items').scrollTop = at; return; }
    if (s === 'k') { v = ((fresh ? '' : v) + x).replace(/^0+(?=\d)/, '').slice(0, 8); if (/^0*$/.test(v)) v = ''; fresh = false; }
    if (s === 'back') { v = v.slice(0, -1); fresh = false; }
    if (s === 'code') { code = code === x ? '' : x; const c = CODES[code]; if (c && c.cut) v = ''; else if (!v) v = String(amount(l) || ''); fresh = true; }
    if (s === 'set') { v = x; fresh = false; }
    if (s === 'ok' || s === 'end') { put(); const n = s === 'ok' && nextOne(); shut(); render(); if (n) { const row = document.getElementById('l-' + n.id); if (row) row.scrollIntoView({ block: 'center' }); priceSheet(j, n, mode); } return; }
    draw();
  };
}
function itemSheet(j, l) {
  ui.sheet = { kind: 'item', id: l.id };
  over.innerHTML = `<div class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${esc(lineName(l))}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div><p class="tell">${t('whichitem')}</p><div class="stock"><input id="k-find" type="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${t('search')}" aria-label="${t('search')}"><div id="k-items" class="items">${itemsHtml(null)}</div></div><div class="acts"><button class="btn" data-s="outside">${t('outside')}</button></div></div>`;
  const items = itemFinder(j, l, (list) => { const el = $('#k-items'); if (el) el.innerHTML = itemsHtml(list, (l.item || {}).code); });
  over.oninput = (e) => { if (e.target.id === 'k-find') items.find(e.target.value); };
  over.onsubmit = null;
  over.onclick = (e) => {
    if (e.target === over) return shut();
    const b = e.target.closest('[data-s]'), s = b && b.dataset.s;
    if (!s) return;
    if (s === 'item') { const it = items.list().find((k) => k.code === b.dataset.v); l.item = { code: it.code, name: it.name, make: it.make }; delete l.outside; }
    if (s === 'outside') { l.outside = true; delete l.item; }
    shut(); save(j, true); render();
    const next = s !== 'shut' && noItem(j)[0];
    if (next) itemSheet(j, next);
  };
}
const noItem = (j) => linesFor(j, 'invoice').filter((l) => l.work === 'new' && !(l.item && l.item.code) && !l.outside);

/* The final bill goes to the ERP as a draft. What the ERP answers stays beside the button: a message that goes away is missed. */
const erpSaid = (j, e) => { ui.erpSaid = { id: j.id, text: e.offline ? t('offline') : t('nobill', { n: e.message }) }; };
async function toErp(j) {
  if (ui.busy) return;
  if (noItem(j).length) return itemSheet(j, noItem(j)[0]);
  ui.busy = 'erp'; ui.erpSaid = null; render();
  let r = null;
  try { r = await store.billReady(j); } catch (e) { erpSaid(j, e); }
  ui.busy = ''; render();
  if (!r) return;
  const same = r.customers.filter((c) => c.same);
  if (same.length === 1) return sendBill(j, same[0].name);
  if (!r.customers.length && r.mobile) return sendBill(j, 'new');
  over.innerHTML = `<div class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${t('whose')}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div>${r.customers.length ? `${r.customers.map((c) => `<button class="fix who" data-s="pick" data-v="${esc(c.name)}">${esc(c.customer_name)}<small>${[c.phone && t('thephone'), c.listed && t('thebike')].filter(Boolean).join(', ')}</small></button>`).join('')}${r.mobile || r.walkIn ? `<button class="fix who" data-s="pick" data-v="new">${r.mobile ? t('newcust', { n: esc(j.customer.name) }) : t('walkin', { n: esc(r.walkIn) })}</button>` : `<p class="tell">${t('nophone')}</p>`}` : `<p class="tell">${t('nomobile', { n: esc(r.walkIn) })}</p><div class="acts"><span class="grow"></span><button class="btn red" data-s="pick" data-v="">${t('go')}</button></div>`}</div>`;
  ui.sheet = { kind: 'who' }; over.oninput = over.onsubmit = null;
  over.onclick = (e) => { const b = e.target.closest('[data-s]'); if (e.target === over) return shut(); if (!b) return; shut(); if (b.dataset.s === 'pick') sendBill(j, b.dataset.v); };
}
async function sendBill(j, customer) {
  ui.busy = 'erp'; ui.erpSaid = null; render();
  try { j.bill = await store.makeBill(j, customer); if (j.bill.open) ui.erpSaid = { id: j.id, text: t('officefills', { n: j.bill.open.join(', ') }) }; } catch (e) { erpSaid(j, e); }
  ui.busy = ''; render();
}
/** A finished PDF. Safari shares a file only right after a tap, so the tap comes when the file is there. */
function fileSheet(name, blob) {
  const file = new File([blob], name, { type: 'application/pdf' }), can = navigator.canShare && navigator.canShare({ files: [file] });
  ui.sheet = { kind: 'file' };
  over.innerHTML = `<div class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${t('pdfready')}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div><p class="tell">${esc(name)}</p><div class="acts">${can ? `<button class="btn red grow" data-s="share">${t('share')}</button>` : ''}<button class="btn ${can ? '' : 'red'} grow" data-s="keep">${t('download')}</button></div></div>`;
  over.oninput = over.onsubmit = null;
  over.onclick = async (e) => {
    const b = e.target.closest('[data-s]');
    if (e.target === over || (b && b.dataset.s === 'shut')) return shut();
    if (!b) return;
    if (b.dataset.s === 'share') { try { await navigator.share({ files: [file], title: name }); shut(); } catch (x) { if (x.name !== 'AbortError') toast(t('nopdf')); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); shut();
  };
}
function signSheet(j) {
  ui.sheet = { kind: 'sign' };
  over.innerHTML = `<div class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${t('sign')}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div><p class="tell">${t('signhere')}</p><canvas class="signpad"></canvas><div class="acts"><button class="btn quiet" data-s="wipe">${t('wipe')}</button><span class="grow"></span><button class="btn red" data-s="ok" style="min-width:150px">${t('done')}</button></div></div>`;
  const strokes = [], ink = new Ink($('canvas', over), { rowH: 9999, strokes, finger: true, onChange: () => {} });
  over.oninput = over.onsubmit = null;
  over.onclick = (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    if (b.dataset.s === 'wipe') { strokes.length = 0; delete j.ins.sign; ink.redraw(); return; }
    if (b.dataset.s === 'ok' && strokes.length) { j.ins.sign = inkThumb({ row: 0, strokes }, 9999, ink.w); j.dates.checked = today(); }
    shut(); save(j, true); render();
  };
}
/** Asks first, with the bike's number. A quotation with a bill in the ERP stays, and the ERP refuses it too. */
function deleteSheet(j) {
  if (!j) return;
  const bill = j.bill && j.bill.name, who = [[j.brand, j.model].filter(Boolean).join(' '), j.customer.name].filter(Boolean).join(', ');
  ui.sheet = { kind: 'delete', id: j.id };
  over.innerHTML = `<div class="sheet edit" role="dialog" aria-modal="true"><div class="h"><h2>${t('remove')}</h2><button data-s="shut" aria-label="${t('close')}">${ico('x')}</button></div><p><span class="plate">${esc(j.plate || '?')}</span> ${esc(who)}</p><p class="tell">${bill ? t('hasbill', { b: esc(bill) }) : t('sure')}</p><div class="acts"><button class="btn quiet grow" data-s="shut">${bill ? t('close') : t('no')}</button>${bill ? '' : `<button class="btn red grow" data-s="yes">${ico('bin')}${t('yes')}</button>`}</div></div>`;
  over.oninput = over.onsubmit = null;
  over.onclick = (e) => { const b = e.target.closest('[data-s]'); if (e.target === over) return shut(); if (!b) return; shut(); if (b.dataset.s === 'yes') removeJob(j); };
}
function removeJob(j) {
  clearTimeout(waiting.get(j.id)); waiting.delete(j.id);
  jobs = jobs.filter((x) => x.id !== j.id);
  store.remove(j.id).then(() => toast(`${j.plate} ${t('gone')}`.trim()), (e) => { toast(e.message || t('notsaved')); if (!jobs.some((x) => x.id === j.id)) jobs.push(j); render(); });
  if (location.hash.startsWith('#job-')) go(); else render();
}
let tt;
function toast(text, undo) {
  const el = $('#toast'); clearTimeout(tt);
  el.innerHTML = `<span>${esc(text)}</span>${undo ? `<button>${t('undo')}</button>` : ''}`;
  if (undo) $('button', el).onclick = () => { el.classList.remove('on'); undo(); };
  el.classList.add('on'); tt = setTimeout(() => el.classList.remove('on'), undo ? 7000 : 4500);
}

/* What the pen wrote becomes lines */
async function readInk(j) {
  const strokes = ui.ink[j.id], rows = inkRows(strokes, ROW), width = pad.w;
  if (!rows.length || ui.busy) return;
  const thumbs = rows.map((r) => inkThumb(r, ROW, width));
  let got = null;
  if (store.canRead) {
    ui.busy = 'read'; $('#inkbar').innerHTML = inkBar(rows.length);
    try { const r = await store.readInk(await inkPicture(rows, ROW, width), j); got = Array.isArray(r) ? r : r.lines; } catch (_) { got = null; }
    ui.busy = '';
  }
  const lines = [];
  rows.forEach((_, i) => {
    const mine = (Array.isArray(got) ? got : []).filter((x) => x && Number(x.row) === i + 1);
    if (!mine.length) lines.push(newLine({ ink: thumbs[i], zone: '' }));
    for (const x of mine) {
      const part = partByName(x.name) || findParts(x.name, j, 1).find((p) => p.en.toLowerCase() === String(x.name).toLowerCase());
      const work = ['new', 'fix', 'paint', 'labour'].includes(x.work) ? x.work : 'new', price = Number(x.price);
      lines.push(newLine({ ink: thumbs[i], said: String(x.said || '').slice(0, 120), name: part ? part.en : String(x.name || '').slice(0, 80), side: ['L', 'R'].includes(x.side) ? x.side : '', work: part && part.work ? 'labour' : work, qty: Math.min(99, Math.max(1, Math.round(Number(x.qty)) || 1)), price: price > 0 ? price : '', ...(x.sure === false ? { unsure: true } : {}) }));
    }
  });
  strokes.length = 0; j.pen = '';
  j.lines.push(...lines); save(j, true); render();
  toast(got ? t('readok', { n: lines.length }) : t('noread'));
}

async function addPhoto(j, file, cap) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file)), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.8));
    c.width = c.height = 0;
    j.photos.push({ id: await store.addPhoto(blob, j), cap }); save(j, true); render();
  } catch (_) { toast(t('nophoto')); }
}
async function makePdf(j, kind) {
  if (ui.busy) return;
  if (!j.dates[kind]) { j.dates[kind] = today(); save(j); }
  ui.busy = kind; render();
  try {
    if (!j.no) { await store.put(j); if (!j.no) { ui.busy = ''; render(); return toast(t('offline')); } }
    await document.fonts.ready; const blob = await paperPdf(paper(j, kind), store.photoUrl), made = await store.savePdf(`${docNo(j, kind).replace('/', '-')}${kind === 'checked' ? ' assessor' : ''} ${j.plate || 'bike'}.pdf`, blob);
    if (made && made.blob) fileSheet(made.filename, made.blob);
  } catch (e) { if (!/declin|cancel|denied/i.test((e && (e.code || e.message)) || '')) toast(t('nopdf')); }
  ui.busy = ''; render();
}

/* Taps */
const ACT = {
  open: (_, d) => { const j = jobs.find((x) => x.id === d.id); go(j.id, { draft: 'damage', sent: 'answer', repair: 'repair', ready: 'bill', done: 'bill' }[j.status]); },
  add: () => { const j = blank(); jobs.push(j); save(j, true); ui.zone = 'usual'; ui.pane = 'parts'; go(j.id, 'info'); setTimeout(() => $('#f-plate') && $('#f-plate').focus(), 60); },
  board: () => go(), showdone: () => { ui.showDone = !ui.showDone; render(); },
  fill: (j) => { const k = ui.known.found; k.was = fillFrom(j, k) || {}; ui.known.what = what(typedNumbers(j, k.was)); save(j, true); render(); },
  notowner: (j) => { const k = ui.known.found; unfill(j, k.was, OWNER); ui.known.refused = k.customer.name; k.customer = { name: '', phone: '', address: '' }; save(j, true); render(); $('#f-customer-name').focus(); },
  lang: (_, d) => { ui.lang = d.v; try { localStorage.setItem('repair-book-lang', d.v); } catch (_) { /* only not remembered */ } render(); },
  step: (j, d) => go(j.id, d.v),
  type: (j, d) => { if (d.v) { j.type = d.v; save(j); render(); } else editSheet(j, newLine({ zone: here() }), true); },
  brand: (j, d) => { if (j.brand !== d.v) { j.brand = d.v; j.model = ''; } save(j); render(); },
  model: (j, d) => { j.model = d.v; j.type = SCOOTERS.test(d.v) ? 'scooter' : 'bike'; save(j); render(); },
  colour: (j, d) => { j.color = j.color === d.v ? '' : d.v; save(j); render(); },
  insured: (j, d) => { j.insured = d.v === 'true'; save(j); render(); },
  askdel: (_, d) => deleteSheet(jobs.find((x) => x.id === d.id)),
  pane: (_, d) => { ui.pane = d.v; render(); }, zone: (_, d) => { ui.zone = d.v; ui.pane = 'parts'; render(); },
  part: (j, d) => {
    const x = partByName(d.v), side = d.side || '', have = j.lines.find((l) => !l.extra && l.name === x.en && l.side === side);
    if (have) { ui.fresh = have.id; } else { const l = newLine({ name: x.en, side, zone: x.zone, work: x.work ? (x.en === 'Painting' ? 'paint' : 'labour') : 'new' }); j.lines.push(l); ui.fresh = l.id; save(j); }
    render(); const row = document.getElementById('l-' + ui.fresh); if (row && innerWidth > 940) row.scrollIntoView({ block: 'nearest' }); ui.fresh = '';
  },
  finger: () => { ui.finger = !ui.finger; try { localStorage.setItem('repair-book-finger', ui.finger ? '1' : ''); } catch (_) { /* only not remembered */ } render(); },
  edit: (j, d) => editSheet(j, j.lines.find((l) => l.id === d.id)),
  price: (j, d) => priceSheet(j, j.lines.find((l) => l.id === d.id)),
  extra: (j) => editSheet(j, newLine({ extra: true }), true),
  inkundo: (j) => { ui.ink[j.id].pop(); keepPen(j); pad.redraw(); $('#inkbar').innerHTML = inkBar(inkRows(ui.ink[j.id], ROW).length); },
  read: (j) => readInk(j),
  dropphoto: (j, d) => { const n = j.photos.findIndex((x) => x.id === d.id), [x] = j.photos.splice(n, 1); save(j, true); render(); toast(t('gone'), () => { j.photos.splice(n, 0, x); save(j, true); render(); }); },
  fix: (j, d) => { if (d.v === 'photos') ui.pane = 'photos'; go(j.id, d.v === 'info' ? 'info' : 'damage'); if (d.v === 'prices') setTimeout(() => { const l = linesFor(j, 'quote').find((x) => !Number(x.price)); if (l) priceSheet(j, l); }, 80); },
  pdf: (j, d) => makePdf(j, d.v),
  sent: (j) => { j.dates.quote ||= today(); if (j.status === 'draft') j.status = 'sent'; save(j, true); go(); },
  ok: (j, d) => { const l = j.lines.find((x) => x.id === d.id), v = d.v === '1'; l.ok = l.ok === v ? null : v; if (!l.ok) { delete l.okAmt; l.code = l.ok === false && !(CODES[l.code] || {}).cut ? '' : l.code || ''; } else if ((CODES[l.code] || {}).cut) l.code = ''; if (l.ok === null) l.done = false; save(j); render(); },
  allok: (j) => { linesFor(j, 'quote').forEach((l) => { l.ok = true; }); save(j); render(); },
  okamt: (j, d) => priceSheet(j, j.lines.find((l) => l.id === d.id), 'okAmt'),
  sign: (j) => signSheet(j),
  start: (j) => { j.ins.okDate ||= today(); j.dates.repair ||= today(); if (['draft', 'sent'].includes(j.status)) j.status = 'repair'; save(j, true); go(j.id, 'repair'); },
  tick: (j, d) => { const l = j.lines.find((x) => x.id === d.id); l.done = !l.done; save(j); render(); },
  ready: (j) => { j.dates.ready ||= today(); j.dates.invoice ||= today(); if (j.status !== 'done') j.status = 'ready'; save(j, true); go(j.id, 'bill'); },
  toerp: (j) => toErp(j), pickitem: (j, d) => itemSheet(j, j.lines.find((l) => l.id === d.id)),
  payhow: (j, d) => { j.paid.how = d.v; save(j); render(); },
  handed: (j) => { j.paid.date ||= today(); j.dates.done ||= today(); j.status = 'done'; save(j, true); render(); },
};
$('#app').addEventListener('click', (e) => {
  const z = e.target.closest('.bikepane [data-z]');
  if (z) { ui.zone = z.dataset.z; return render(); }
  const b = e.target.closest('[data-a]');
  if (b && !b.disabled && ACT[b.dataset.a]) ACT[b.dataset.a](route().job, b.dataset);
});
$('#app').addEventListener('input', (e) => {
  if (e.target.id === 'find') { ui.find = e.target.value; const p = e.target.selectionStart; render(); $('#find').focus(); try { $('#find').setSelectionRange(p, p); } catch (_) { /* search boxes may refuse */ } return; }
  const f = e.target.dataset.f, { job } = route();
  if (!f || !job) return;
  const path = f.split('.'), last = path.pop(), o = path.reduce((x, k) => x[k], job);
  o[last] = e.target.type === 'checkbox' ? e.target.checked : f === 'plate' ? e.target.value.toUpperCase() : f === 'discount' ? e.target.value.replace(/[^\d.]/g, '') : e.target.value;
  if (['plate', 'chassis'].includes(f)) { otherNumber(job, f); lookSoon(job); }
  save(job);
});
$('#app').addEventListener('change', (e) => {
  const { job } = route();
  if (!job) return;   // Back with a number just typed: the field is taken away, what was typed is saved already
  if (e.target.dataset.shot && e.target.files[0]) { const file = e.target.files[0], cap = e.target.dataset.shot; e.target.value = ''; addPhoto(job, file, cap); return; }
  if (e.target.dataset.f === 'model' && job.model) { job.type = SCOOTERS.test(job.model) ? 'scooter' : 'bike'; save(job); }
  if (['plate', 'chassis'].includes(e.target.dataset.f)) lookKnown(job.id);
  if (['discount', 'plate', 'model', 'customer.name'].includes(e.target.dataset.f)) setTimeout(() => { if (!/INPUT|SELECT/.test((document.activeElement || {}).tagName)) render(); }, 0);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && ui.sheet) shut(); });
// /repair-book#new: the button "New quotation" on the dashboards starts a bike at once; #board takes its place, so Back does not start another
const asked = () => { if (location.hash !== '#new') return false; history.replaceState(null, '', '#board'); ACT.add(); return true; };
addEventListener('hashchange', () => { shut(); if (!asked()) render(); });

const boot = openErp(globalThis.REPAIR_BOOK, HOOKS);
boot.then((s) => { store = s; wide = innerWidth; if (!asked()) render(); }, () => { $('#app').innerHTML = `<p class="wait">${t('notsaved')}</p>`; setTimeout(() => location.reload(), 8000); });
