// Good news that holds a fault word inside another word, or names a part in praise. None may be listed as a fault. Invented. The first block is
// from the independent review of 27 Dec 2026; the rest is ours.
const L = s => s.trim().split("\n").map(x => x.trim());
export const GOODNEWS = L(`
Automatic transmission shifts smoothly through all gears
Engine pulls strongly through the gears
Engine runs smoothly throughout the test
Brakes tested thoroughly
Stainless steel exhaust
Wipers sweep evenly
Anti-corrosion treatment
Rust proofing applied
Split fold rear seats
Drives through all gears
Engine checked thoroughly
Clutch take up is smooth throughout
Gearbox tested throughout the drive
Interior cleaned thoroughly
Suspension inspected thoroughly
Engine brought up to temperature
Engine brought to temperature with no issues
Transmission fluid brought up to level
Trusted mechanic checked the engine
Trusted workshop serviced the brakes
Oil changed at trusted dealer
Ignition coil tested ok
Coil packs ok
Boiled water flask included
Transmission smooth
Transmission selects every gear
Steering light and direct
Steering wheel leather clean
Non slip floor mats
Non-smoker car
Scratch resistant glass
Dent free doors
Scratch free paint
Leak free engine
Noise free suspension
Trouble free motoring
Faultless gearbox
Flawless paint
Spotless interior
Spotless engine bay
Crack resistant dash
Anti-lock brakes
Anti-roll bars fitted
Anti-theft alarm
Alarm works
Rust protection applied
Paint protection applied
Water resistant seats
Very light on fuel
Light on tyres
Dash cam included
Crash tested to five stars
Whole car clean
Whole body straight
Wholesale price
Absent minded owner lost nothing
Bentley owner upgrading
Remarkable condition
Remarkably clean engine bay
Trim marked with part numbers
Engine sticker present
Tickets and parking stickers removed
Ticks all the boxes
Never misses a beat
Never lets you down
No issues whatsoever
Wide range of gears
Trimmed seats
Engine idles as it should
Engine idles evenly
Engine starts easily
Engine starts first time
Engine responsive
Gearbox changes cleanly
Gearbox engages all gears
Clutch firm
Clutch operates correctly
Brakes firm
Brakes effective
Brakes work as they should
Handbrake holds well
Tyres evenly worn
Tyres have plenty of tread
Tread wear is even
Air con blows cold
Ice cold air con
Air conditioning blows cold
Heater works well
Radio works
Stereo works well
Bluetooth works well
Horn works
Indicators work
Wipers work
Central locking works
All windows work
All locks work
All electrics work
All lights work
Headlights bright
Headlights work well
Suspension quiet over bumps
Suspension firm
Differential quiet
Exhaust quiet
Exhaust secure
Exhaust note healthy
Battery holds charge
Battery tested good
Alternator charges correctly
Oil level correct
Coolant level correct
Coolant clean
Oil pressure normal
Oil pressure good
Compression good on all cylinders
Cooling system holds pressure
Radiator clean
Hoses in good condition
Belts in good condition
Timing correct
Windscreen clear
Mirrors work
Seats comfortable
Seat belts work correctly
Carpets clean
Roof lining clean
Dash clean
Doors close properly
Doors open and close easily
Panels straight
Paint shines
Alloy wheels clean
Wheels true
Underbody clean and dry
Chassis straight
Sunroof operates freely
Reverse camera works
Cruise control works
Turbo boosts strongly
Turbo works well
Hybrid battery healthy
Hybrid system works normally
Towbar fitted
Goes well, stops well
Drives beautifully
Drives like new
Economical diesel engine
Strong engine
Smooth gearbox
Tidy inside and out
Keyless entry works
Spare tyre in good condition
Well maintained engine
Warranty on gearbox
هذا الموديل مختلف عن غيره
التجربة تستغرق ساعة
السيارة مستعملة ونظيفة
محادثة مع المالك
المحرك يعمل بنعومة
الفتيس ناعم
التكييف يبرد جيدا
الفرامل قوية`);
// written after the fixes, to look for what they missed
export const LATE_GOOD = ["Engine sounds sweet and pulls hard", "Gearbox shifts nicely up and down", "Brakes bite well", "Tyres nearly new", "Interior is spotless throughout", "Paint gleams", "Engine bay thoroughly detailed", "Suspension rides smoothly over rough roads", "Drove through rough country with ease", "Steering wheel wrapped in leather", "Coil springs good", "Boot liner included", "Trusty old diesel", "Dented? No", "Cracking little car", "Smashing condition", "Hail netting stored over car", "Garaged away from hail", "Engine whispers quietly", "Transmission recently inspected and passed", "Noise levels low inside", "Low noise tyres", "Leak test passed", "Pressure tested, passed", "Crack test passed", "Smoke test passed", "Wear items all good", "Damage waiver form signed", "No concerns with brakes", "Free of faults", "Never smoked in", "Flat towed never", "Worn less than expected", "Ticket for wash included", "Not a mark on it", "Paint has no marks at all", "Brake wear minimal", "Tyre wear minimal and even"];
export const LATE_BAD = ["Heater blows cold", "Heater blows cold air", "Engine low power", "Brake pedal low", "Brake pedal goes to floor", "Radio display out", "Steering pulls", "Gear change hard", "Oil level low", "Tread low", "Compression low on cylinder 2", "Battery charge low", "Coolant low", "Seats out", "Doors open while driving", "Alarm goes off", "Engine stops", "Engine stops at lights", "Locks open by themselves", "Clutch engages high", "Starts then stops", "Gearbox goes in and out", "Lights out", "Bonnet open", "Radio cold", "Engine runs on three cylinders", "Engine runs hot", "Brakes hot", "Steering light at speed, wanders", "Wipers stop midway", "Window goes down but not up", "Air con cold on one side only", "Oil in coolant", "Coolant in oil", "Water in fuel", "Fuel in oil", "Oil on floor", "Oil under engine", "Coolant under car", "Engine out", "Gearbox out", "Battery out", "Good engine, gearbox out", "Tyres different sizes", "Gearbox takes time to engage", "Drives in first", "Engine revs high at idle", "Clean car, oil under engine", "Runs well, oil under engine", "Runs well, engine hot", "No rust, oil on floor", "Smooth engine, wipers off", "Works on and off", "Bumper off", "Paint thin", "Brakes light", "Turbo quiet", "Horn quiet", "Engine even without oil runs", "Strong smell of fuel", "Bright light on dash", "Firm brake pedal needed", "Dry gearbox", "Coolant dry", "Dry engine oil", "Dirty oil", "Even the horn is dead"];
// from the re-check of round 4 (28 Dec 2026) and ours: colour names, equipment names and Arabic "quiet" that hold a fault word
export const CLASS_GOOD = ["Smoke grey metallic paint", "Smokey grey paint", "Colour: smoke grey", "Paint colour smoky silver", "Rust red paint", "Paint: burnt orange", "Gunmetal grey, no marks", "Crash red metallic", "Storm grey pearl paint", "Blaze orange paint in good condition", "Limited slip diff", "Limited slip differential fitted", "LSD rear end", "Alarm and immobiliser", "Immobiliser fitted", "Engine immobiliser works", "Failsafe brakes", "Fail-safe cooling mode never triggered", "Fault codes cleared, none returned", "Kerb weight 1500 kg", "Kerbside collection available", "Collision avoidance system", "Forward collision warning fitted", "Lane departure warning system", "Blind spot warning", "Rear cross traffic alert", "Tyre pressure monitoring system", "Driver attention alert", "Parking sensors front and rear", "Crash sensors replaced with airbags", "Anti-rust treatment", "Anti-roll bar", "Rust inhibitor applied underneath", "Leak tested ok", "Smoke test passed", "Wear indicators not reached", "Pads above wear limit", "Flood lights fitted", "Hail cover included", "Dent-resistant panels", "Scratch-resistant coating", "Stone guard fitted", "Mud flaps fitted", "Bull bar fitted", "Noise cancelling stereo", "Knock sensor ok", "Engine sound normal", "Engine sounds sweet", "Exhaust sound deep and smooth", "Brake dust only on wheels", "Oil cooler fitted", "Coolant overflow tank clean", "Cracked pepper leather seats", "Weathershields fitted", "Tinted windows, no peeling", "صوت المحرك هادئ", "صوت المحرك طبيعي", "المحرك صوته هادئ", "الفتيس صوته ناعم", "مضاد للصدأ", "عازل صدأ تحت السيارة", "حماية من الصدأ", "طلاء ضد الخدش", "لون رمادي دخاني", "فرامل ABS"];
// written after the round 5 fixes, to look for what they missed
export const CLASS_LATE = ["Charcoal grey paint", "Paint: smoke silver metallic", "Ash grey interior", "Sport mode with launch control", "Hill descent control fitted", "Traction control system works", "Stability control fitted", "Electronic brake force distribution", "Rain sensing wipers", "Auto dimming mirror", "Self levelling headlights", "Fog lights fitted", "Roof rails fitted", "Rear spoiler", "Alloy wheels 17 inch", "Run flat tyres fitted", "Spare is a space saver", "Tow pack fitted", "Cargo barrier", "Window tint", "Heated seats work", "Leather is soft", "Burnt orange paint, no marks", "Brake assist fitted", "Crash avoidance braking", "Fatigue warning system", "Speed sign recognition", "Reversing camera clear picture", "المحرك صوته طبيعي", "الكلتش صوته هادئ", "لون دخاني", "طلاء مقاوم للخدش", "Limited slip rear diff, no noise"];
// smoke as a tint, from the re-check of round 5 and ours
export const TINT = ["Smoke tinted headlights", "Tinted smoke windows", "Smoked tail lights", "Smoke lens tail lights", "Smoked indicators fitted", "Smoke tint on rear glass", "Smokey tinted windows", "Light smoke tint all round", "Smoked headlight covers", "Tint: smoke", "خبطة حظ", "ضربة حظ"];
// real trouble in words the reader cannot price: always marked, never set aside with others
export const TROUBLED = ["Wipers smear", "Aerial snapped", "Blue haze on start", "Uneven ride height", "Wipers streak", "Antenna snapped off", "Ride height uneven", "Car leans to the left", "Sits lopsided", "Mirror sheared off", "White haze from exhaust", "Rear window shattered", "Codes cleared, light came back", "Tyres legal: No", "Fail safe mode on", "Pedal pulsates", "Rear sits low", "Towed in", "Brake pedal spongy", "Engine stalls at idle", "Hesitates then surges", "Gear lever notchy", "Steering wanders", "Front end shakes at 100", "Clicking when turning", "Carpet damp", "Smells of mould", "Headlights dim", "Engine cuts out", "Backfires on overrun", "Clutch grabs", "Seat belt sticks", "Window binds", "Exhaust pops", "Lumpy idle", "Sluggish when cold", "Wipers judder", "Engine dies when hot", "Starter clicks", "Brakes pulling left", "Steering heavy", "Suspension creaks", "المحرك بيسخن", "العربية بتطفي"];
// papers, keys and counts that cost money: never in the folded group, never no fault
export const COST_LINES = ["Keys (1)", "Key (1)", "Keys: 0", "Keys: 1", "Key x1", "One key only", "Spare wheel gone", "Spare wheel missing", "Finance owing", "Money owing", "Encumbered", "Unregistered", "Rego expired", "No RWC", "Smokers car", "Smoker's car, smells", "Three windows working", "One window works", "Two doors open", "No leaks (oil)"];
// a limit: real trouble behind a word of praise. Never "no fault".
export const LIMITS = L(`
Gearbox works in 1st and 2nd only
Air con works only when cold
Works when cold
Runs well when cold
Engine good when cold
Transmission: 1st and 2nd only
Tyres good on front only
Two of four windows working
Heater works sometimes
Radio works at times
Brakes work after pumping
Starts only with jump leads
Gearbox fine until hot
Gearbox ok until warm
Air con cold at first
Engine runs well until warm
Windows work except rear left
Central locking works on front doors only
Engine idles well once warm
Steering ok when moving
Clutch good if driven gently
Lights work intermittently
Air con: works sometimes
Gearbox: ok when cold
Brakes: good on front only
Battery good only when charged
Runs well apart from third gear
Half of the windows work
Some lights work
Not all windows work
No knocks when cold
No smoke until hot
No noise at first
No leaks when cold
Selects gears when cold
التكييف يعمل احيانا
المحرك جيد فقط وهو بارد`);
// [word with a fault word inside, the word inside]
export const HIDDEN = [["through", "rough"], ["thorough", "rough"], ["throughout", "rough"], ["brought", "rough"], ["trough", "rough"], ["sweep", "weep"], ["sweeping", "weeping"], ["sustain", "stain"], ["trust", "rust"], ["trusted", "rust"], ["crust", "rust"], ["absent", "bent"], ["bentley", "bent"], ["whole", "hole"], ["wholesale", "hole"], ["incident", "dent"], ["identical", "dent"], ["president", "dent"], ["resident", "dent"], ["student", "dent"], ["accidentally", "accident"], ["coil", "oil"], ["boiled", "oil"], ["foil", "oil"], ["toilet", "oil"], ["transmission", "miss"], ["dismissed", "miss"], ["steering", "tear"], ["yearly", "ear"], ["sworn", "worn"], ["sticker", "tick"], ["ticket", "tick"], ["sticky", "tick"], ["remarkable", "mark"], ["market", "mark"], ["trim", "rim"], ["prime", "rim"], ["trash", "rash"], ["afraid", "fray"], ["scarcely", "scar"], ["replayed", "play"], ["display", "play"], ["grip", "rip"], ["trip", "rip"], ["stripe", "rip"], ["script", "rip"], ["wedding", "ding"], ["loading", "ding"], ["holding", "ding"], ["including", "ding"], ["island", "land"], ["unfailing", "fail"], ["default", "fault"], ["tissue", "issue"], ["inflated", "flat"], ["plate", "flat"], ["bubblegum", "bubble"], ["below-average fuel use", "below"], ["disappear", "ear"], ["spear", "ear"], ["alarm", "arm"], ["warm", "arm"], ["harmony", "arm"], ["block", "lock"], ["clock", "lock"], ["handled", "handle"], ["monkey", "key"], ["turkey", "key"], ["keyless", "key"], ["skilled", "kill"], ["smashing", "smash"], ["مختلف", "تلف"], ["يستغرق", "غرق"], ["عطلة", "عطل"], ["محادثة", "حادث"]];
