// Whole condition reports, all invented, in ten styles. Each line carries what it really says:
//   +  nothing wrong     -  a real fault     =  work already done     i  not about the condition of the car (keys, papers, seller's notes)
const R = (name, s) => ({ name, lines: s.trim().split("\n").map(x => [x.trim()[0], x.trim().slice(2)]) });
export const REPORTS10 = [
R("form", `
i Vehicle: 2014 Toyota Corolla
i Odometer: 148,220 km
i Colour: silver
+ Transmission: Automatic
i Keys: 2
i Service book: yes
+ Structural damage: no
+ Flood damage: none
+ Hail damage: none
- Rust: surface rust on rear sills
+ Engine: starts first time, idles evenly
+ Oil level: correct
- Oil leaks: slight, from rocker cover
+ Coolant level: ok
+ Gearbox: selects all gears
+ Clutch: n/a
- Brakes: front pads worn
+ Steering: straight and true
+ Suspension: no knocks
- Tyres: two bald
+ Windscreen: no chips
+ Lights: all working
- Air conditioning: not cold
+ Interior: clean and tidy
i Spare wheel: yes`),
R("mechanic's letter", `
+ The engine started easily and idled smoothly.
+ Oil and coolant were clean and at the correct level.
- We found an oil leak at the rear main seal.
+ The automatic transmission shifts smoothly through all gears.
- There is a clunk from the front left suspension arm.
+ The steering is light and direct with no play.
- The front discs are below minimum thickness.
+ Brake fluid is clean.
+ Rear brakes are in good condition.
+ Tyres have even wear and plenty of tread.
- The battery failed a load test.
+ The alternator is charging correctly.
+ No fault codes were stored.
+ The exhaust is secure and quiet.
- One engine mount is torn.
+ Air conditioning blows cold on all settings.
+ The car drove well on the road test.
- The rear wiper does not work.
+ All other electrics work.
= The timing belt was replaced at 110,000 km.
+ Overall a sound car for its age.
i Receipts were not supplied.`),
R("short auction notes", `
i Finance repossession
- LF door dented
- RR guard scratched
+ Runs and drives
- Engine light on
- Hail
- One key
+ Tidy interior
- W/screen cracked
- 2 tyres worn
+ A/C cold
- Smokey on start
i Ex lease
+ Body straight
- Clutch slips
- Rear bumper scuffed
i No books
+ No warning lights
- Driver's seat torn
i Unregistered
- Bonnet stone chips
+ 4 good tyres on alloys
- Gearbox noisy in 3rd`),
R("yes/no table", `
+ Engine starts: yes
+ Engine noise: no
+ Exhaust smoke: no
- Oil leaks: yes
+ Coolant leaks: no
+ Warning lights on: no
+ Transmission operates: yes
+ 4WD operates: yes
- Air con working: no
+ Heater working: yes
+ Power windows working: yes
- Central locking working: no
+ Radio working: yes
+ Seat belts ok: yes
+ Horn working: yes
+ Wipers working: yes
- Windscreen damage: yes
+ Hail damage: no
- Rust: yes
+ Accident damage: no
i Spare wheel: yes
i Jack and tools: yes
i Books: no
i Spare key: yes`),
R("seller's advert", `
i Selling my much loved 2012 Mazda 3
i Only selling as we are moving overseas
i One owner from new
i Full service history with receipts
i Always garaged
i Registered until March 2027
i No money owing
i Will come with a safety certificate
+ Drives beautifully
+ Very light on fuel
+ Ice cold air con
+ Bluetooth works well
+ Never been in an accident
+ Interior like new
+ Paint in great condition for its age
- Small dent on the passenger door
- Few scratches on rear bumper
= New tyres fitted last month
= New battery this year
- Aircon compressor a bit noisy
i Price slightly negotiable
i Inspections welcome on weekends
i Non smoker, no pets
i No time wasters please`),
R("roadworthy list", `
+ Headlights: pass
+ Indicators: pass
- Brake lights: fail, left bulb out
+ Horn: pass
+ Seat belts: pass
- Windscreen: fail, crack in driver's view
+ Wipers and washers: pass
- Front tyres: fail, below legal tread
+ Rear tyres: pass
+ Wheels and nuts: pass
- Ball joint, front right: fail, excess play
+ Wheel bearings: pass
+ Shock absorbers: pass
- Handbrake: fail, needs adjustment
+ Service brake: pass
+ Steering rack: pass
- Exhaust: fail, blowing at flange
+ Fuel system: pass
- Engine oil leak: fail
+ Body and chassis: pass
+ Doors and locks: pass
i Vehicle number matches papers
i Inspector signed and dated`),
R("panel list", `
- Bonnet: stone chips
- LF guard: dent and scratch
+ LF door: ok
- LR door: scratch 10 cm
+ LR quarter: ok
+ Boot lid: ok
- Rear bumper: scuffed left corner
+ RR quarter: ok
- RR door: dent 5 cm
+ RF door: ok
- RF guard: previous repair, paint mismatch
- Front bumper: cracked
+ Roof: ok
- LF wheel: gutter rash
+ LR wheel: ok
+ RR wheel: ok
- RF wheel: gutter rash
- Windscreen: chip
+ Other glass: ok
- Left mirror: cover missing
+ Right mirror: ok
- Left headlight: hazy
+ Tail lights: ok`),
R("clean inspection", `
+ Engine runs smoothly throughout the test.
+ No leaks seen under the car.
+ No smoke at start up or under load.
+ Cooling system holds pressure.
+ Engine oil clean and full.
+ Transmission fluid clean.
+ Gear changes are smooth and prompt.
+ Brakes pull up straight and firmly.
+ Brake pads have plenty of life left.
+ Steering tracks straight.
+ Suspension is quiet over bumps.
+ Tyres evenly worn with good tread.
+ Air con and heater both work well.
+ All windows and locks operate freely.
+ All lights, wipers and the horn work.
+ No warning lights on the dash.
+ Paint and panels in very good condition.
+ No sign of rust or crash repair.
+ Interior clean with no tears or marks.
+ A very good example.`),
R("wreck", `
- Engine seized
- No compression on two cylinders
- Head gasket blown
- Radiator smashed
- Front end damage
- Airbags deployed
- Bonnet bent
- Both headlights broken
- Gearbox will not select reverse
- Clutch burnt out
- Battery missing
- All tyres flat
- Windscreen smashed
- Water in the oil
- Rust holes in floor
- Interior water damaged
- No keys
- Wiring cut
- Does not start
- Exhaust missing
i Sold as is
- Repairable write-off
+ Rear doors undamaged
+ Back seats ok`),
R("Arabic", `
i السيارة: تويوتا كورولا 2014
i العداد: 150000
+ المحرك يعمل بشكل جيد
- يوجد تسريب زيت بسيط
+ لا يوجد دخان
+ الفتيس سليم
- الفرامل الأمامية ضعيفة
- صوت في العفشة
+ التكييف يبرد جيدا
- الإطارات الخلفية ممسوحة
+ لا يوجد صدأ
- خدش في الباب الأيمن
+ الزجاج سليم
+ جميع اللمبات تعمل
- لمبة المحرك مضاءة
= تم تغيير البطارية
i مفتاحين
i دفتر الصيانة موجود
+ الداخلية نظيفة
- الدركسيون يحدف يمين`)
];
// Written before the word lists were made longer and not looked at while doing so: the honest measure of the by-hand share.
export const LATER = [
R("fleet return report", `
i Fleet unit 14, station wagon
i Kilometres at return: 96,400
i Two keys returned
+ Vehicle started without hesitation
+ No abnormal noises at idle
+ Gearbox changes up and down cleanly
+ Cruise control operating correctly
- Slight vibration through the steering wheel above 90
+ Brakes effective, pedal firm
- Rear pads at 2 mm, replace soon
+ Cooling fan cuts in as it should
+ No fluid leaks visible on hoist
- Kerb rash on both left wheels
+ Remaining tyre tread 6 mm all round
- Drivers window slow to close
+ Upholstery clean, minor wear only
- Cigarette burn on rear seat
+ Boot carpet and tools present
- Paint chipped on bonnet edge
+ Roof and glass undamaged
= Serviced on schedule, last at 90,000
i Fuel card not included
i Logbook in glovebox`),
R("pre-purchase inspection, long form", `
+ General presentation is above average for the age.
+ Panels line up well and gaps are even.
- Overspray found around the right rear door.
+ Underbody dry, no corrosion found.
- Sway bar link rubbers cracked.
+ CV boots intact.
- Left front strut weeping oil.
+ Engine compression even on all cylinders.
- Slight tapping noise on cold start.
+ Coolant tested to correct strength.
- Power steering hose damp.
+ Transmission took up drive promptly in D and R.
+ Differential quiet.
- Pulls slightly left under brakes.
+ Park brake holds on a hill.
+ Instruments and gauges read normally.
- Reverse camera image flickers.
+ Seats, belts and airbags in order.
+ Climate control reached 6 degrees.
i Recall status to be checked with the maker.
i Report valid on day of inspection only.
= Recent new front rotors noted.`),
R("quick notes in capitals", `
i WHITE UTE 4X4 DIESEL
i 213000KM
+ GOES WELL
+ STOPS WELL
- TRAY RUSTY
- L/H MIRROR CRACKED
+ STRONG ENGINE
- NO REAR SEATS
- CLUTCH HEAVY
+ AIR ICE COLD
- UHF RADIO DEAD
+ GOOD TREAD ALL ROUND
- DASH LIGHTS UP LIKE A CHRISTMAS TREE
= INJECTORS DONE 2024
i TOW BAR, BULL BAR, SNORKEL
- OIL WEEP SUMP
+ BODY NEAT FOR YEAR
i WORK CAR ALL ITS LIFE`)];
