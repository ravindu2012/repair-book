/* The shop's own words for the parts of a damaged bike.
   en = printed on the quotation, si = on the staff's screen, also = other ways staff write it (for typing and for
   reading handwriting). side: has a left and a right one. only: 's' scooter, 'b' motorbike. work: a job, not a part. */
export const ZONES = [
  { id: 'usual', en: 'Most used', si: 'නිතර ඕන' },
  { id: 'front', en: 'Front', si: 'ඉස්සරහ' },
  { id: 'handle', en: 'Handle', si: 'හැන්ඩල් එක' },
  { id: 'fwheel', en: 'Front wheel', si: 'ඉස්සරහ රෝදය' },
  { id: 'body', en: 'Body', si: 'බොඩි එක' },
  { id: 'rear', en: 'Back', si: 'පිටිපස්ස' },
  { id: 'rwheel', en: 'Back wheel', si: 'පිටිපස්සේ රෝදය' },
  { id: 'engine', en: 'Engine and under', si: 'එන්ජිම, යට' },
  { id: 'work', en: 'Labour and paint', si: 'වැඩ කූලි, පේන්ට්' },
];
/* top = place in "Most used", from real repair bills of a motorbike shop. fuel: not on an electric bike. el: only there.
   c = comes in the colour of the bike, so the colour is printed after the name ("Lower panel - Red").
   f = how the ERP's Items call it: one name or another, a word with - must not be there. Without f: the English name. */
const p = (zone, en, si, also = '', x = {}) => ({ zone, en, si, also, ...x });
const LR = { side: 1 }, S = { only: 's' }, B = { only: 'b' }, W = { work: 1 }, FUEL = { fuel: 1 }, EL = { only: 's', el: 1 };
export const PARTS = [
  p('front', 'Headlight cowling', 'හෙඩ් ලයිට් කවුලින් එක', 'headlight cowling, head light cowling, headlight couling, cowling, kaulin, front cowl, nose cowl, visor cowl', { top: 1, c: 1, was: 'Front cowl', f: 'head light cowling -nut -washer -stopper -sticker, head coul -nut -sticker, cover set fr -handle -illus -stripe, cover fr top -handle -stripe, cover headlight, set illus front cover -handle -body, front wall cover, front cover yadea' }),
  p('front', 'Headlight unit', 'හෙඩ් ලයිට් එක', 'head light, hed light, headlamp, head light unit', { top: 16, was: 'Head light', f: 'head light unit, light assy head, lens head light, genelamp' }),
  p('front', 'Lower panel', 'ලෝවර් පැනල් එක', 'lower panal, front panel, front cover lower, issaraha panel', { ...S, top: 7, c: 1, was: 'Front panel', f: 'lower panel, cover fr lower, lower cover, cover front lower, wind board, wall side bar' }),
  p('front', 'Inner panel', 'ඉනර් පැනල් එක', 'inner panal, inner cover, leg shield, leg cover', { ...S, top: 15, was: 'Leg shield', f: 'inner panel, inner cover, inner cowling, cover inner' }),
  p('front', 'Visor', 'වයිසර් එක', 'wind shield, windscreen, waisar', { f: 'head light visor, visor -helmet, wind shield, screen wind' }),
  p('front', 'Front signal light', 'ඉස්සරහ සිග්නල් ලයිට් එක', 'winker, indicator, signal light issaraha', { ...LR, top: 23, f: 'winker assy fr, signal light front -bulb, signal light unit -bulb, winker fr -cord -sub, indicator assy -button -relay, indicator set -button -relay, turning light front, turn signal front' }),
  p('front', 'Signal light lens', 'සිග්නල් ලෙන්ස් එක', 'signal lens, winker lens, lens', { ...LR, top: 24, f: 'signal lens, lens comp -meter -head -tail -stop, lens winker' }),
  p('front', 'Speedometer', 'මීටරය', 'meter, meeter eka, speedo', { f: 'meter comp -lens -cable -gear, speedometer assy -sensor -cable -gear, meter assy -sensor -cable -gear, speedometer -sensor -cable -gear -cover -lens -screw -bolt' }),
  p('front', 'Meter cover', 'මීටර් කවර් එක', 'speedometer cover', { f: 'meter cover, meter lens, lens comp meter, cover set meter' }),
  p('front', 'Horn', 'හෝන් එක', 'hon eka', { f: 'horn comp, horn -cover -button -switch -relay' }),
  p('front', 'Lock set', 'ලොක් සෙට් එක', 'agula, ignition switch, key set', { f: 'key set, lock set, switch assy comb, ignition switch, key switch set, key screw set, power lock' }),
  p('front', 'Emblem', 'එම්බ්ලම් එක', 'badge, mark eka', { f: 'emblem' }),
  p('front', 'Bulb', 'බල්බ් එක', 'bulb, headlight bulb, signal bulb, tail light bulb', { f: 'bulb head light, bulb signal light, bulb tail light, bulb -holder' }),

  p('handle', 'Side mirror', 'කණ්ණාඩිය', 'mirror, side mirror, kannadiya', { ...LR, top: 2, f: 'side mirror -nut, mirror comp, mirror assy, mirror set, rear view mirror' }),
  p('handle', 'Handle bar', 'හැන්ඩල් එක', 'handle, handle pipe', { top: 28, f: 'handle comp strg, handle bar -weight -cover, pipe strg handle, handle pipe, handlebar' }),
  p('handle', 'Brake lever', 'බ්‍රේක් ලීවරය', 'brake liver, brek lever, lever', { ...LR, top: 8, f: 'brake lever -brkt -bracket -spring -cover -yoke, lever strg han, lever comp handle, lever set -bracket, clutch lever -brkt -bracket -cover -yoke' }),
  p('handle', 'Brake yoke', 'බ්‍රේක් යෝක් එක', 'brake yoke, yoke, yok, lever bracket, brake lever bracket', { ...LR, top: 9, f: 'bracket brake lever, brake yoke, brkt lever -cover, bracket lever, lever yoke, band handle bracket, band handle brkt' }),
  p('handle', 'Clutch lever', 'ක්ලච් ලීවරය', 'clutch liver', { ...B, top: 8, f: 'clutch lever -bracket -brkt -cover -yoke, lever strg han' }),
  p('handle', 'Handle grip', 'ග්‍රිප් එක', 'grip, handle rubber', { ...LR, top: 17, f: 'handle grip, grip handle, grip comp, handle drip' }),
  p('handle', 'Handle cover', 'හැන්ඩල් කවර් එක', 'handle cowl, handle cowling, handle cover front', { ...S, top: 6, c: 1, f: 'handle cowling -clip, cover set fr handle, handle cover, cover handle, set illus handle' }),
  p('handle', 'Handle switch', 'ස්විච් එක', 'switch assy, signal switch, light switch', { ...LR, top: 19, f: 'switch set -key, handle switch -key, switch unit -key, housing switch, sw unit, combination switch, signal switch, major switch' }),
  p('handle', 'Handle bar end weight', 'හැන්ඩල් වේට් එක', 'bar end, handle weight', { ...LR, f: 'handle weight, weight handle, bar end' }),
  p('handle', 'Master cylinder', 'මාස්ටර් සිලින්ඩරය', 'master pump, brake pump', { f: 'master cylinder -cap -cover -seal -diaphragm -kit -bolt -holder' }),
  p('handle', 'Throttle cable', 'ඇක්සලරේටර් කේබල් එක', 'race cable, accelerator cable', { ...FUEL, f: 'cable throttle, accelerator cable, cable comp throttle, cable set throttle' }),
  p('handle', 'Throttle grip', 'ඇක්සලරේටර් එක', 'throttle, accelerator, race eka', { ...EL, top: 17, f: 'throttle -cable -body, accelarate grip, accelerator grip' }),
  p('handle', 'Brake cable', 'බ්‍රේක් කේබල් එක', 'brake wire', { top: 22, f: 'brake cable -clamper -spring -adjuster -nut, cable brake -clamper -spring -adjuster -nut, cable comp brk' }),
  p('handle', 'Clutch cable', 'ක්ලච් කේබල් එක', 'clutch wire', { ...B, f: 'clutch cable, cable clutch' }),

  p('fwheel', 'Front mudguard', 'ඉස්සරහ මඩ්ගාඩ් එක', 'majjad, front majjad, majjat, madgad, mudgard, front fender, fender', { top: 3, c: 1, f: 'fender front -bolt -stay, fender set fr, fender fr, majjad -rear -back' }),
  p('fwheel', 'Fork assembly', 'ෆෝක් ඇසෙම්බ්ලි එක', 'fork assy, fork, t column, column, steering column', { top: 11, was: 'Steering column', f: 'fork assy, stem sub assy strg, fork comp, t column, steering stem, fork sub assy, fork set front, direction stand' }),
  p('fwheel', 'Front shock absorber', 'ඉස්සරහ ෂොක් එක', 'front shocket, shocket, shoket, front shock, front cushion', { ...LR, ...S, top: 13, f: 'front shocket, cushion assy fr, fork assy fr, shock front, shock absorber fr, absorber front' }),
  p('fwheel', 'Front fork', 'ෆෝක් බටය', 'fork pipe, fork leg, front shock', { ...LR, ...B, top: 13, f: 'fork assy, pipe comp fr fork, fork pipe' }),
  p('fwheel', 'Fork cover', 'ෆෝක් කවර් එක', 'fork cover, shock cover', { ...LR, top: 18, f: 'fork cover -screw -bolt, cover fork -screw -bolt' }),
  p('fwheel', 'Fork pivot cover', 'ෆෝක් පිවට් කවර් එක', 'pivot cover, link cover', { ...LR, ...S, f: 'cover pivot, pivot cover' }),
  p('fwheel', 'Handle cup set', 'කප් සෙට් එක', 'cupset, handle cupset, cup set, cone set, ball race set', { top: 12, was: 'Ball race set', f: 'handle cupset, cup set, cone set, ball race, race cone, race strg, race bottom' }),
  p('fwheel', 'Front bush kit', 'ෆෝක් බුෂ් කිට් එක', 'bush kit, link bush kit, green bush kit', { ...S, top: 14, f: 'bush kit front, link bush kit, green bush kit, bush kit -engine' }),
  p('fwheel', 'Front rim', 'ඉස්සරහ රිම් එක', 'alloy wheel front, front wheel, buffer', { f: 'rim comp fr, wheel assy fr, wheel sub assy fr, front rim, wheel rim front, rim set, wheel hub front' }),
  p('fwheel', 'Front tyre', 'ඉස්සරහ ටයර් එක', 'tyre issaraha', { f: 'tyre -rr -tube, tire -rr -tube' }),
  p('fwheel', 'Front tube', 'ඉස්සරහ ටියුබ් එක', 'tube', { f: 'tube tyre -fork, tyre tube -fork, inner tube -fork' }),
  p('fwheel', 'Front brake disc', 'ඩිස්ක් ප්ලේට් එක', 'disc plate, disk', { f: 'disk fr brake -stem -bolt, disc plate, disc brake -pad -stem, disk comp' }),
  p('fwheel', 'Brake caliper', 'කැලිපර් එක', 'calliper', { f: 'caliper assy -bracket -holder, caliper comp, caliper -holder -bracket -pin -bolt -seal -piston' }),
  p('fwheel', 'Front axle', 'ඉස්සරහ ඇක්සලය', 'front axel, wheel axle', { f: 'axle fr -nut -collar -washer, front axle -nut -collar -washer' }),
  p('fwheel', 'Speedometer cable', 'මීටර් කේබල් එක', 'meter cable, speedo cable', { f: 'cable comp speedometer, speedometer cable, meter cable' }),
  p('fwheel', 'Speedometer gear', 'මීටර් ගියර් එක', 'meter gear, speedo gear, gear box', { f: 'gear set speedometer, gear box speedometer, speedometer gear, meter gear' }),

  p('body', 'Body panel', 'බොඩි පැනල් එක', 'body panal, body cover, side panel, side cowl, back cowl', { ...LR, ...S, top: 20, c: 1, f: 'cover set body -stripe -sticker -illus, cover body -stripe -sticker -illus, body cover -stripe -sticker -illus, body panel -sticker -lock, cover body side, cover rr side -floor, set illus body, decorative board' }),
  p('body', 'Floor side panel', 'ෆ්ලෝර් සයිඩ් එක', 'floor side, floorside, floorside patty, floor side patti, floor side cover', { ...LR, ...S, top: 4, c: 1, f: 'cover set floor side -stripe -sticker, floor side cover -stripe -sticker, cover floor side -stripe -sticker, floor side panel -sticker, side bar -wall -decorative, floor side -stripe -sticker -clip' }),
  p('body', 'Floor board', 'ෆ්ලෝර් බෝඩ් එක', 'floor panel, foot board, floor panal', { ...S, top: 10, was: 'Floor panel', f: 'floor panel -side, panel floor -side, floor board -side, cover floor -side, step floor, foot plate -plug -footrest, footplate -plug, bottom board -decorative' }),
  p('body', 'Under cowling', 'යට කවුලින් එක', 'under cowl, under cover, belly cover', { ...S, top: 21, was: 'Under cowl', f: 'under cowling, cover under -mud, under cover -mud' }),
  p('body', 'Side cover', 'සයිඩ් කවර් එක', 'side panel, side cowl', { ...LR, ...B, top: 20, c: 1, f: 'side cover -floor, cover side -floor' }),
  p('body', 'Centre cover', 'මැද කවර් එක', 'center cover, battery cover', { ...S, f: 'cover center, center cover, cover centre' }),
  p('body', 'Battery box', 'බැටරි බොක්ස් එක', 'battery case, battery tray', { f: 'tray battery, case battery, box battery, battery box' }),
  p('body', 'Fuel tank', 'පෙට්‍රල් ටැංකිය', 'petrol tank, tank eka', { ...B, c: 1, f: 'tank fuel -cap, fuel tank -cap' }),
  p('body', 'Tank shroud', 'ටැංකි කවර් එක', 'tank cover, tank cowl, shroud', { ...LR, ...B, c: 1, f: 'shroud, tank cover' }),
  p('body', 'Crash guard', 'ක්‍රෑෂ් ගාඩ් එක', 'leg guard, crash bar', { ...B, f: 'crash guard, leg guard' }),
  p('body', 'Saree guard', 'සාරි ගාඩ් එක', 'sari guard', { ...B, f: 'saree guard, sari guard' }),
  p('body', 'Sticker set', 'ස්ටිකර් සෙට් එක', 'graphics, patama, stripe', { f: 'sticker set, stripe set, set illus -cover, sticker -helmet -cap' }),
  p('body', 'Bolts and clips', 'බෝල්ට්, ක්ලිප්', 'bolts, bolt, nut, screw, clips', { top: 29, f: 'screw tapping, bolt pack, clip head light, plastic nob, coul nut, cowling nut, clip trim, clip panel' }),
  p('body', 'Fuel tank cap', 'ටැංකි මූඩිය', 'petrol cap, thel moodiya, tank cap', { ...FUEL, f: 'tank cap, fuel cap, cap fuel' }),
  p('body', 'Floor mat', 'ෆ්ලෝර් මැට් එක', 'floor rubber, mat', { ...S, f: 'floor mat -side -stripe, floor rubber -side, floor carpet, rubber carpet' }),
  p('body', 'Radiator', 'රේඩියේටරය', 'radiator', FUEL),
  p('body', 'Bracket', 'බ්‍රැකට් එක', 'bracket, clamp'),
  p('body', 'Frame', 'චැසිය', 'chassis, chassy, chasis, frame body', { f: 'frame body, body comp frame' }),
  p('body', 'Wiring harness', 'වයරින් සෙට් එක', 'wiring, wire set', { f: 'harness wire, wire harness, wiring harness' }),

  p('rear', 'Seat', 'සීට් එක', 'seat assy', { f: 'seat assy -switch -opener -lock -catch -cover -cable -luggage, seat comp double -catch -cable, seat comp -catch -cable -lock' }),
  p('rear', 'Seat cover', 'සීට් කවර් එක', 'seat rexin', { f: 'seat cover -lock -cable' }),
  p('rear', 'Seat lock', 'සීට් ලොක් එක', 'seat key, seat catch', { f: 'key seat lock, seat lock -cable, seat catch -cable' }),
  p('rear', 'Tail light', 'ටේල් ලයිට් එක', 'back light, tail lamp, brake light', { f: 'tail light -bulb, light unit tail, rr combination, light comp tail' }),
  p('rear', 'Rear signal light', 'පිටිපස්සේ සිග්නල් ලයිට් එක', 'signal light pitipassa, back signal', { ...LR, f: 'winker assy rr, signal light rear -bulb, signal light unit -bulb, indicator assy -button -relay, indicator set -button -relay, turning light rear, turn signal rear' }),
  p('rear', 'Rear cowl', 'පිටිපස්සේ කවුලින් එක', 'tail cowl, back cowl', { ...LR, ...B, c: 1, f: 'cowl rear -stripe, rr cowl -stripe, cover rr cowl -stripe' }),
  p('rear', 'Grab rail', 'ග්‍රැබ් රේල් එක', 'back handle, pillion handle, back rest', { f: 'rail rr grab, grab rail, rail grab, grip rr -cover -handle' }),
  p('rear', 'Luggage box', 'ඩිකිය', 'dicky, seat box, helmet box', { ...S, f: 'box luggage, luggage box, seat luggage' }),
  p('rear', 'Rear mudguard', 'පිටිපස්සේ මඩ්ගාඩ් එක', 'rear fender, back mudguard, back majjad, rear majjad', { f: 'fender rear, fender rr, splash guard' }),
  p('rear', 'Number plate', 'නම්බර් ප්ලේට් එක', 'number plate, number board', { f: 'number plate -stay -holder -bracket -brkt -nail -screw -bolt' }),
  p('rear', 'Number plate holder', 'නම්බර් ප්ලේට් බ්‍රැකට් එක', 'plate bracket', { top: 25, f: 'no plate stay, number plate stay, number plate holder' }),

  p('rwheel', 'Rear rim', 'පිටිපස්සේ රිම් එක', 'alloy wheel rear, back wheel', { f: 'rim comp rr, wheel assy rr, rear rim, wheel sub assy rr, rim set, wheel hub rear' }),
  p('rwheel', 'Rear tyre', 'පිටිපස්සේ ටයර් එක', 'back tyre', { f: 'tyre -fr -tube, tire -fr -tube' }),
  p('rwheel', 'Rear shock absorber', 'පිටිපස්සේ ෂොක් එක', 'back shocket, rear shocket, back shock, shok eka', { ...LR, f: 'rear shocket, cushion assy rr, shock rear, cushion assy -front, absorber rear' }),
  p('rwheel', 'Swing arm', 'ස්වින් ආම් එක', 'back fork, rear fork', { f: 'swing arm -bush -bolt -pin, arm rear fork' }),
  p('rwheel', 'Chain cover', 'චේන් කවර් එක', 'chain case', { ...B, f: 'chain case, chain cover, case chain' }),
  p('rwheel', 'Chain and sprocket set', 'චේන් සෙට් එක', 'chain set, chain kit', { ...B, f: 'chain sprocket -timing -guard, chain kit -timing -guard, chain set -timing -guard' }),
  p('rwheel', 'Rear axle', 'පිටිපස්සේ ඇක්සලය', 'rear axel', { f: 'axle rr -nut -collar -washer, rear axle -nut -collar -washer' }),
  p('rwheel', 'Rear fork cover', 'පිටිපස්සේ ෆෝක් කවර් එක', 'rear fork protector', { ...LR, ...EL, top: 26, f: 'fork protective board -buckle -buckl' }),

  p('engine', 'Silencer', 'සයිලන්සරය', 'muffler, exhaust, silansaraya', { ...FUEL, f: 'muffler comp -guard, silencer -guard -gurd -nut -packing -bolt -bracket, muffler assy' }),
  p('engine', 'Silencer guard', 'සයිලන්සර් ගාඩ් එක', 'muffler cover, silencer cover', { ...FUEL, top: 5, f: 'protector ex pipe, silencer guard -nut -bolt, protector muffler, muffler protector, muffler guard, silencer gurd' }),
  p('engine', 'Foot rest', 'ෆුට් රෙස්ට් එක', 'footrest, foot peg, step', { ...LR, f: 'foot rest -bar -rubber, step assy -sari -saree, bar step, foot rest plate' }),
  p('engine', 'Foot rest bar', 'ෆුට් රෙස්ට් බාර් එක', 'step bar', { ...B, f: 'bar step, foot rest bar, bar comp step' }),
  p('engine', 'Pillion foot rest', 'පිටිපස්සේ ෆුට් රෙස්ට් එක', 'back footrest, pillion step', { ...LR, f: 'pillion step, foot rest rear, step pillion' }),
  p('engine', 'Gear lever', 'ගියර් ලීවරය', 'gear pedal, gear liver', { ...B, f: 'gear lever, pedal gear, gear pedal' }),
  p('engine', 'Brake pedal', 'බ්‍රේක් පැඩලය', 'foot brake, brake pedal', { ...B, f: 'pedal brake, brake pedal' }),
  p('engine', 'Kick lever', 'කික් එක', 'kick starter, kicker', { ...FUEL, f: 'kick lever, arm assy kick, kicker, pedal kick' }),
  p('engine', 'Side stand', 'සයිඩ් ස්ටෑන්ඩ් එක', 'side stand', { top: 27, f: 'side stand -spring -spg -bracket' }),
  p('engine', 'Main stand', 'ඩබල් ස්ටෑන්ඩ් එක', 'double stand, center stand', { f: 'main stand -bolt -spg -spring, stand comp main, double stand' }),
  p('engine', 'Engine cover', 'එන්ජින් කවර් එක', 'crank case cover, clutch cover, magnet cover', { ...LR, ...FUEL, f: 'cover crank case -gasket, clutch cover -cable -plate, kick cover, cover comp l -handle -fan -cam -rr -meter -head' }),
  p('engine', 'Fan cover', 'ෆෑන් කවර් එක', 'engine fan cover', { ...S, ...FUEL, f: 'cover comp fan, fan cover' }),
  p('engine', 'Battery', 'බැටරිය', 'battery', { f: 'battery -box -cover -terminal -band -tray -case -tester -charger -holder -bracket -water -cable -strap' }),
  p('engine', 'Motor', 'මෝටර් එක', 'hub motor, motor', { ...EL, f: 'motor dc, motor -motorc -starter -pump -cover -cap' }),
  p('engine', 'Controller', 'කන්ට්‍රෝලර් එක', 'controller', { ...EL, f: 'controller' }),
  p('engine', 'Charger', 'චාජර් එක', 'charger, battery charger', { ...EL, f: 'charger -phone -usb -mobile -socket' }),

  p('work', 'Labour charges', 'වැඩ කූලිය', 'labour, fitting, wada kuliya, labor', { ...W, top: 31 }),
  p('work', 'Chassis repair', 'චැසිය හදනවා', 'chassy repair, chassis alignment, chassis bend, frame alignment, frame repair', { ...W, top: 30, was: 'Frame alignment' }),
  p('work', 'Removing and fitting', 'ගලවා සවි කිරීම', 'galawala hawi karanna, fitting charge', W),
  p('work', 'Painting', 'පේන්ට් කිරීම', 'paint, spray paint', W),
  p('work', 'Tinkering', 'ටින්කරින්', 'tinkering, panel beating, dent', W),
  p('work', 'Welding', 'වෙල්ඩින්', 'welding, plastic welding', W),
  p('work', 'Fork alignment', 'ෆෝක් කෙළින් කිරීම', 'fork bend, fork kelin karanna', W),
  p('work', 'Wheel alignment', 'රිම් කෙළින් කිරීම', 'rim bend, buckle, alignment', W),
  p('work', 'Wiring repair', 'වයරින් වැඩ', 'wiring repair, electrical', W),
  p('work', 'Sticker fixing', 'ස්ටිකර් ඇලවීම', 'sticker gahanna', W),
  p('work', 'Transport', 'ප්‍රවාහනය', 'transport, lorry, towing', W),
];
/** The parts to offer for one place on the bike. */
export const electric = (job) => job.brand === 'Yadea';
const isOn = (x, job) => (!x.only || x.only === (job.type === 'bike' ? 'b' : 's')) && !(electric(job) ? x.fuel : x.el);
export const partsAt = (zone, job) => {
  const list = PARTS.filter((x) => isOn(x, job));
  return zone === 'usual' ? list.filter((x) => x.top).sort((a, b) => a.top - b.top) : list.filter((x) => x.zone === zone);
};
/* What an assessor writes beside a line. cut = the insurance does not pay for it. */
export const CODES = {
  OA: { en: 'Owner account', cut: 1 }, PAD: { en: 'Pre accident damage', cut: 1 }, ND: { en: 'Not damaged', cut: 1 }, US: { en: 'Use same', cut: 1 }, NC: { en: 'Not consistent', cut: 1 },
  AP: { en: 'Agent price' }, MR: { en: 'Market rate' }, RC: { en: 'Reconditioned' }, SH: { en: 'Second hand' },
  DR: { en: 'Dismantle and report', wait: 1 }, TR: { en: 'Test and report', wait: 1 },
};
export const COLOURS = ['Red', 'Black', 'Matt black', 'Blue', 'Grey', 'Yellow', 'Green', 'Orange', 'White'];
export const BRANDS = {
  Honda: ['Dio BS-3', 'Dio BS-4', 'Dio BS-6', 'Dio DX', 'Dio 125', 'Dio', 'Navi', 'Activa', 'Shine 125', 'SP 125', 'Hornet', 'CB Unicorn', 'CD 125'],
  Bajaj: ['CT 100', 'Discover 100', 'Discover 125', 'Platina 100', 'Pulsar 135', 'Pulsar 150', 'Pulsar NS200'],
  TVS: ['Ntorq 125', 'Wego', 'Jupiter', 'Scooty Pep+', 'Apache RTR 160', 'Metro', 'XL 100'],
  Yamaha: ['Ray ZR', 'Fascino', 'FZ', 'FZ-S', 'MT 15', 'R15'],
  Hero: ['Pleasure', 'Dash', 'Maestro', 'Splendor', 'Passion', 'Glamour', 'Hunk'],
  Suzuki: ['Gixxer', 'Access 125', 'Burgman', 'Let\'s'],
  Yadea: ['T5', 'T9', 'E8S Pro', 'M6', 'Ruibin', 'Ezeego'],
  Other: [],
};
export const SCOOTERS = /dio|navi|activa|ntorq|wego|jupiter|scooty|pep|ray|fascino|pleasure|dash|maestro|access|burgman|let'?s|zest|gixxer sc|vespa|aprilia sr|^(?:yadea )?(?:t[59]|e8s?|m6|g5|ruibin|ezeego)\b/i;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0d80-\u0dff]+/g, ' ').replace(/\b(eka|eke|ekak)\b|එකේ?|එකක්/g, ' ').replace(/\s+/g, ' ').trim();
const INDEX = PARTS.map((x) => ({ x, keys: [x.en, x.si, ...x.also.split(',')].map(norm).filter(Boolean) }));

/** Parts whose names fit what was typed, best first. */
export function findParts(text, job, max = 6) {
  const q = norm(text);
  if (!q) return [];
  const words = q.split(' ');
  return INDEX.map(({ x, keys }) => {
    if (job && !isOn(x, job)) return null;
    let best = 0;
    for (const k of keys) {
      if (k === q) best = Math.max(best, 100);
      else if (k.startsWith(q)) best = Math.max(best, 80 - k.length / 10);
      else {
        const hit = words.filter((w) => k.split(' ').some((z) => z.startsWith(w))).length;
        if (hit === words.length) best = Math.max(best, 60 - k.length / 10);
        else if (hit && words.length > 1) best = Math.max(best, (30 * hit) / words.length);
      }
    }
    return best > 12 ? { x, best } : null;
  }).filter(Boolean).sort((a, b) => b.best - a.best).slice(0, max).map((r) => r.x);
}
const same = (a, b) => String(a || '').toLowerCase() === b;
export const partByName = (en) => { const k = String(en || '').toLowerCase(); return k ? PARTS.find((x) => same(x.en, k)) || PARTS.find((x) => same(x.was, k)) : undefined; };
