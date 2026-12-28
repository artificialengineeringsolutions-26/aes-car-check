/* Belya repair calculator: the parts that need no page. repair-ui.js draws them. Tests: tests/repair.test.mjs.

   WHERE EACH FIGURE COMES FROM
   - guide prices: prices.js (parts and labour together, public price pages read on 24 December 2026) and, for body work, the
     prices in Manheim's own condition guide that the Auctions section already uses (index.html, text auN6).
   - part lists and hours: BELYA'S OWN ROUGH GUIDES. They have no published source and no mechanic has checked them.
     They are starting points that the user changes.
   - part prices, wrecker prices, mechanic's rate, mechanic's quote: typed by the user. Nothing is fetched from any site. */
window.BelyaRepair=(()=>{
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const DIG=s=>String(s).replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x660).replace(/[\u06f0-\u06f9]/g,d=>d.charCodeAt(0)-0x6f0).replace(/\u066b/g,'.').replace(/\u066c/g,'');
/* a typed number: null when empty, or not a number that can be read in only one way ("1.200,50" and "12,5" are refused). Never negative. */
const num=(v,max=1e6)=>{const s=DIG(String(v??'').replace(/\u066c/g,',')).trim().replace(/^\$\s*/,'');if(!/^(\d+|\d{1,3}([, ]\d{3})+)(\.\d*)?$|^\.\d+$/.test(s))return null;const n=+s.replace(/[, ]/g,'');return n<=max?n:null};
/* one spelling for text to be searched: small letters, plain apostrophes, one form for each Arabic letter */
const plain=s=>DIG(String(s)).toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u064b-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0649/g,'\u064a').replace(/\u0629/g,'\u0647').replace(/\s+/g,' ').trim();

/* ---------- the faults Belya knows ----------
   id, English, Arabic, parts [English, Arabic, how many], hours [least, most], guide, marks, words in English, words in Arabic, hidden by
   guide: ids = names in prices.js (lowest to highest of all of them), x = times the highest, fix = a price for one, open = no upper price known
   marks: v = vague (the cause is not known), p = counted one by one, n = the words may start with "no", b = a part: the words must also say that something is wrong */
/* WHOLE WORDS ONLY. "through" holds "rough", "sweep" holds "weep", "absent" holds "bent". So every pattern starts at the start of a word: the whole
   pattern, and each list that follows ".*". Endings are open ("leak" is also "leaking") unless the pattern closes them. The test "no word hides
   inside another" runs every pattern over a list of such pairs. */
const whole=x=>'\\b(?:'+x.replace(/\.\*(?=[(\[a-z])/g,'.*\\b')+')';
/* Arabic: a word may carry و ف ب ل ك and ال in front */
const AR0='(?:^|[^\u0621-\u064a])[وفبلك]?(?:ال|لل)?',wholeAr=x=>new RegExp(AR0+'(?:'+x+')');
const F=[
['serv','Logbook service','صيانة دورية',[['Engine oil','زيت محرك',1],['Oil filter','فلتر زيت',1],['Air filter','فلتر هواء',1]],[1,3],{ids:['serv']},'n',/servic\w* (is |history )?(overdue|due|required|needed|light|unknown)|overdue (for )?(a )?servic|(no|missing|incomplete|unknown|partial) (service|log ?book)|needs? (an? )?(\w+ )?(servic|oil change)|(engine )?oil (is )?(dirty|black|low)|low (engine )?oil/,/صيانه (متاخره|دوريه|مطلوبه)|(لا يوجد|بدون) (سجل|دفتر) ?صيانه|تغيير (ال)?زيت/],
['brakep','Front brake pads and discs','فحمات وأقراص الفرامل الأمامية',[['Brake pads (set)','فحمات فرامل (طقم)',1],['Brake discs (pair)','أقراص فرامل (زوج)',1]],[1,2.5],{ids:['brake']},'',/brake (pad|disc|rotor)|\b(pads|rotors) (are )?(worn|low|thin)/,/فحمات|تيل (ال)?فرامل|اقراص (ال)?فرامل/],
['brakev','Brake fault, cause not known','عطل في الفرامل، السبب غير معروف',[['Brake pads (set)','فحمات فرامل (طقم)',1],['Brake discs (pair)','أقراص فرامل (زوج)',1],['Brake calliper','كاليبر فرامل',1]],[1,6],{ids:['brake'],x:2,open:1},'vb',/\bbrak(e|es|ing)\b(?! ?(light|lamp))/,/فرامل/,['brakep','abs']],
['tyre','Tyres to replace','إطارات تحتاج إلى تغيير',[['Tyre','إطار',1]],[.25,.5],{ids:['tyres'],each:4},'pb',/\b(tyres?|tires?)\b(?! pressure)/,/اطار|كفر|كاوتش/],
['glass','Windscreen','الزجاج الأمامي',[['Windscreen','زجاج أمامي',1]],[1,3],{ids:['glass']},'',/wind ?(screen|shield)(?! wip)/,/زجاج (ال)?امامي/],
['hyb','Hybrid system fault, cause not known','عطل في نظام الهايبرد، السبب غير معروف',[['Hybrid battery','بطارية هايبرد',1]],[1,8],{open:1},'vb',/hybrid|(traction|high voltage|hv) battery/,/هايبرد|هجين/],
['bat','Battery','بطارية',[['Battery','بطارية',1]],[.25,.75],{ids:['bat']},'b',/\bbattery\b(?! (light|warning))/,/بطاريه/,['hyb']],
['start','Starter motor','مارش (سلف)',[['Starter motor','مارش (سلف)',1]],[1,4],{ids:['start']},'',/\bstarter\b/,/مارش|سلف/],
['alt','Alternator','دينامو',[['Alternator','دينامو',1]],[1,3],{ids:['alt']},'n',/alternator|not charging|charging (fault|system|issue)|battery (light|warning)/,/دينامو/],
['chain','Timing belt or chain','سير أو جنزير التايمنج',[['Timing belt or chain kit','طقم سير أو جنزير التايمنج',1]],[4,12],{ids:['chain']},'',/timing (belt|chain)/,/(سير|جنزير|سلسله) (ال)?(تايمنج|توقيت|كاتينه)/],
['belt','Drive belt','سير المحرك الخارجي',[['Drive belt','سير خارجي',1]],[.5,1.5],{ids:['belt']},'',/(drive|fan|serpentine|accessory|aux\w*)[ -]?belt|belts? (is |are )?(squeal|nois|worn|crack)/,/سير (ال)?(دينامو|خارجي|مروحه)/],
['hg','Head gasket','وجه رأس المحرك',[['Head gasket set','طقم وجه رأس',1],['Head bolts','مسامير الرأس',1],['Coolant and oil','سائل تبريد وزيت',1]],[8,20],{ids:['hg']},'',/head ?gasket|milky|(oil in|mixed with) (the )?coolant|coolant in (the )?oil|blown head/,/وجه (ال)?راس|جوان (ال)?راس/],
['wp','Water pump','طلمبة المياه',[['Water pump','طلمبة مياه',1],['Coolant','سائل تبريد',1]],[1.5,5],{ids:['wp']},'',/water ?pump/,/(طلمبه|مضخه) (ال)?(مياه|ماء)/],
['rad','Radiator','رادياتير',[['Radiator','رادياتير',1],['Coolant','سائل تبريد',1]],[1,4],{ids:['rad']},'b',/radiator(?! support)/,/ردياتير|رادياتير|راديتر/],
['therm','Thermostat','ثرموستات',[['Thermostat','ثرموستات',1],['Coolant','سائل تبريد',1]],[.5,2.5],{ids:['therm']},'',/thermostat/,/ثرموستات|بلف حراره/],
['heat','Overheating, cause not known','ارتفاع الحرارة، السبب غير معروف',[['Thermostat','ثرموستات',1],['Water pump','طلمبة مياه',1],['Radiator','رادياتير',1]],[1,20],{ids:['therm','wp','rad','hg']},'v',/over ?heat|running hot|runs hot|temp\w* (gauge |light |warning )?(is )?(high|hot|on)\b/,/سخونه|ارتفاع (ال|في ال)?حراره|بيسخن|يسخن/,['hg']],
['cool','Coolant leak, source not known','تسريب سائل التبريد، المصدر غير معروف',[['Radiator','رادياتير',1],['Water pump','طلمبة مياه',1],['Coolant hose','خرطوم تبريد',1]],[1,5],{ids:['therm','rad','wp'],open:1},'v',/coolant|water leak/,/(تسريب|تسرب|نقص) (في )?(ال)?(مياه|ماء|سائل (ال)?تبريد)/,['hg','wp','rad','therm','heat']],
['oil','Oil leak, source not known','تسريب زيت، المصدر غير معروف',[['Cover gasket','جوان غطاء',1],['Rear main seal','أويل سيل خلفي',1]],[1,8],{ids:['oil'],open:1},'v',/oil (leak|seep|weep|residue|drip|loss)|leak\w* (engine )?oil|rocker cover|rear main|oily/,/(تسريب|تسرب|تهريب) (في )?(ال)?زيت/,['hg']],
['spark','Spark plugs or ignition coil','بوجيهات أو كويل إشعال',[['Spark plugs (set)','بوجيهات (طقم)',1],['Ignition coil','كويل إشعال',1]],[.5,2.5],{ids:['spark']},'',/spark ?plug|ignition coil|coil pack|misfir/,/بوجيه|شمعات|كويل/],
['turbo','Turbocharger','تيربو',[['Turbocharger','تيربو',1]],[3,8],{open:1},'vb',/turbo/,/تيربو|توربو/],
['fuel','Fuel pump or injectors','طلمبة الوقود أو الرشاشات',[['Fuel pump','طلمبة وقود',1],['Fuel injector','رشاش وقود',1]],[1,6],{open:1},'v',/fuel (pump|inject|leak|system|line)|injectors?\b/,/طلمبه (ال)?(وقود|بنزين)|رشاشات|بخاخات/],
['dpf','Diesel exhaust filter (DPF)','فلتر عادم الديزل (DPF)',[['DPF filter or clean','فلتر DPF أو تنظيفه',1]],[1,6],{open:1},'v',/\bdpf\b|particulate/,/فلتر (ال)?(ديزل|عادم)/],
['engrep','Engine replacement','تغيير المحرك',[['Engine','محرك',1],['Oil, coolant and seals','زيت وسائل تبريد وجوانات',1]],[10,25],{ids:['engine']},'',/engine (is )?(seized|blown|replace\b|replacement|to be replaced|(needs?|requires?) (to be )?replac)|(replace|blown|seized|new) (engine|motor)|needs? (a )?(new |replacement )?engine\b/,/تغيير (ال)?(محرك|موتور|مكينه)/],
['cel','Engine warning light, cause not known','لمبة المحرك مضاءة، السبب غير معروف',[['Oxygen sensor','حساس أكسجين',1],['Spark plugs (set)','بوجيهات (طقم)',1]],[.5,4],{ids:['spark','o2','cat'],open:1},'v',/engine( management| warning)? (light|lamp)|check engine|\b(cel|eml)\b|engine (&|and) [\w ]{2,12} lights?|fault codes?|limp mode/,/لمبه (ال)?(محرك|مكينه|موتور)|لمبه تشيك|تشيك انجن/],
['enoise','Engine noise, cause not known','صوت في المحرك، السبب غير معروف',[['Drive belt','سير خارجي',1],['Engine mounts','كراسي محرك',1]],[1,25],{ids:['belt','engine']},'v',/(engine|motor)\b.*(nois|knock|tick(s|ing)?\b|tapp|rattl|rough\b|vibrat|whin)|(nois|knock|tick(s|ing)?\b|tapp|rattl|whin)\w*.*\b(engine|motor)|rough idle|idl\w+ rough/,/صوت .*(محرك|موتور|مكينه)|(محرك|موتور|مكينه).*(صوت|خبط|تكتكه|طقطقه)/,['engrep']],
['smoke','Smoke from the exhaust, cause not known','دخان من العادم، السبب غير معروف',[['Oxygen sensor','حساس أكسجين',1],['Head gasket set','طقم وجه رأس',1]],[1,25],{ids:['o2','hg','engine']},'v',/\bsmok(e|ey|y|ing|es)\b(?! (smell|odou?r))|(blue|white|black|grey|gray|oily) (haze|cloud|fumes|vapou?r)|haze (from|out of|at|on) (the )?(exhaust|tail ?pipe|start|startup|idle)|exhaust (haze|fumes)/,/دخان|دخنه|شبوره من الشكمان/],
['engfault','Engine fault, cause not known','عطل في المحرك، السبب غير معروف',[['Spark plugs (set)','بوجيهات (طقم)',1],['Engine','محرك',1]],[1,25],{ids:['spark','engine']},'vn',/\b(engine|motor)\b.*(attention|attn|fault|issue|problem|defect|repair|poor|mechanical)|(loss|lack) of power|\b(no|low) (power|compression)\b(?! (steer|window))|down on power/,/(عطل|مشكله|عيب|ضعف).*(محرك|موتور|مكينه)|(محرك|موتور|مكينه).*(عطل|مشكله|عيب|ضعيف|ضعف|يحتاج)/,['engrep','cel','enoise','smoke']],
['clutch','Clutch','كلتش (دبرياج)',[['Clutch kit','طقم كلتش',1]],[4,9],{ids:['clutch']},'b',/\bclutch\b/,/كلتش|دبرياج/],
['gearrep','Gearbox replacement','تغيير ناقل الحركة',[['Gearbox','ناقل حركة',1],['Gearbox oil','زيت ناقل الحركة',1]],[6,14],{ids:['gear']},'',/(gearbox|transmission) (is )?(replace|rebuild|failed|seized|gone)|(replace|new|rebuil\w+) (gearbox|transmission)/,/تغيير (ال)?(فتيس|جير|ناقل|قير)/],
['gbx','Gearbox or driveline fault, cause not known','عطل في ناقل الحركة، السبب غير معروف',[['Gearbox oil and filter','زيت وفلتر ناقل الحركة',1],['Gearbox','ناقل حركة',1]],[1,14],{ids:['serv','gear']},'vb',/\b(gear ?box|transmission|trans|cvt|gears?|gear ?change|diff(erential)?)\b|drive ?(line|train)|transfer case|(into|selects?|find) (gear|reverse|drive)\b|\bno (reverse|drive)\b/,/فتيس|(^|\s)(ال)?جير(\s|$)|ناقل (ال)?حركه|جيربوكس|قير/,['gearrep','clutch']],
['bear','Wheel bearing','رولمان بلي العجل',[['Wheel bearing','رولمان بلي',1]],[1,3],{ids:['bear']},'p',/(wheel|hub) bearing|bearing nois/,/رولمان|رمان بلي|بيليه/],
['cv','CV joint or driveshaft','كوبلن أو عمود الإدارة',[['CV shaft','عمود كوبلن',1]],[1,3],{ids:['cv']},'',/\bcv[ -]?(joint|shaft|axle|boot)|drive ?shaft|half ?shaft/,/كوبلن|عكوس|كبالن/],
['strut','Shock absorbers or struts','مساعدين',[['Struts (pair)','مساعدين (زوج)',1]],[2,4],{ids:['strut']},'b',/shocks?( absorber| ?ies)?\b|struts?\b/,/مساعد|دبل/],
['arm','Suspension arm, bush or ball joint','مقص أو جلب أو بيضة',[['Suspension arm','مقص',1],['Bushes','جلب',1]],[1,3],{ids:['arm']},'',/(control|suspension|lower|trailing) arm|ball ?joint|\bbush(es|ing|ings)?\b|sway ?bar|link pin/,/مقص|مقصات|جلب|بيضه/],
['susp','Suspension noise or fault, cause not known','صوت أو عطل في العفشة، السبب غير معروف',[['Suspension arm','مقص',1],['Struts (pair)','مساعدين (زوج)',1]],[1,6],{ids:['arm','strut','rack']},'v',/suspension|clunk|knock\w* (over|under|from (the )?(front|rear|under|back|left|right))|(front|rear) end nois/,/عفشه|تعليق/,['strut','arm','bear']],
['rack','Steering rack','علبة الدركسيون',[['Steering rack','علبة دركسيون',1]],[3,6],{ids:['rack']},'',/steering rack|rack end|tie rod/,/علبه (ال)?(دركسيون|دريكسيون|طاره)|دودة/],
['steer','Steering fault, cause not known','عطل في الدركسيون، السبب غير معروف',[['Steering rack','علبة دركسيون',1],['Power steering pump','طلمبة باور',1]],[.5,6],{ids:['align','rack'],open:1},'vb',/steering/,/دركسيون|دريكسيون|باور/,['rack']],
['align','Wheel alignment','ضبط زوايا',[],[.5,1],{ids:['align']},'',/alignment|pull(s|ing)? (to )?(the )?(left|right|one side)/,/ضبط زوايا|ميزان|تحدف|يحدف/],
['o2','Oxygen sensor','حساس أكسجين',[['Oxygen sensor','حساس أكسجين',1]],[.5,1.5],{ids:['o2']},'',/(oxygen|o2|lambda) sensor/,/حساس (ال)?(اكسجين|شكمان)/],
['cat','Catalytic converter','دبة البيئة (المحفز)',[['Catalytic converter','دبة البيئة',1]],[1,3],{ids:['cat'],open:1},'',/catalytic|cat converter/,/دبه (ال)?(بيئه|رصاص)|كتلايزر/],
['exh','Exhaust fault','عطل في الشكمان',[['Exhaust gasket','جوان شكمان',1],['Exhaust section','جزء من الشكمان',1]],[1,4],{ids:['exh','cat'],open:1},'vb',/exhaust|muffler/,/شكمان|عادم/,['smoke','cat','dpf']],
['abs','ABS or stability light, cause not known','لمبة ABS أو الثبات، السبب غير معروف',[['ABS wheel sensor','حساس ABS',1]],[.5,4],{ids:['abs'],open:1},'v',/\babs\b|traction control|\b(vsc|esc|esp|dsc)\b|stability control/,/\babs\b|مانع (ال)?انغلاق|حساس (ال)?فرامل/],
['srs','Airbag light, cause not known','لمبة الوسائد الهوائية، السبب غير معروف',[['Airbag part','قطعة وسادة هوائية',1]],[1,6],{open:1},'v',/air ?bags?|\bsrs\b/,/(وساده|وسائد|ايرباج) ?(ال)?(هوائيه)?/],
['ac','Air conditioning not cooling','التكييف لا يبرد',[['Re-gas','شحن فريون',1],['Compressor','كمبروسر',1]],[1,5],{ids:['air']},'vb',/air[ -]?con\w*|\ba\/?c\b|climate control|re-?gas/,/تكييف|مكيف|فريون/],
['win','Power window','شباك كهربائي',[['Window motor or regulator','موتور أو رافعة شباك',1]],[1,3],{open:1},'pb',/\bwindows?\b/,/شباك|نافذه/],
['lock','Lock or door handle','قفل أو مقبض باب',[['Lock or handle','قفل أو مقبض',1]],[.5,2],{open:1},'pb',/central locking|door (lock|handle)|\block(s|ing)?\b/,/قفل|مقبض|سنتر ?لوك/],
['key','Spare key','مفتاح احتياطي',[['Key, cut and coded','مفتاح مبرمج',1]],[.5,1],{open:1},'n',/\b(1|one|single|only one) (x )?key\b|no (spare )?keys?\b|(missing|spare|lost) key|keys?:? (is |are )?(missing|lost)/,/مفتاح (واحد|ناقص|احتياطي)|بدون مفتاح|لا يوجد مفتاح/],
['bulb','Light bulb','لمبة إضاءة',[['Bulb','لمبة',1]],[.25,.75],{ids:['bulb']},'p',/\b(bulb|globe)s?\b/,/لمبه (ال)?(كشاف|نور|فانوس)/],
['lamp','Headlight, tail light or lens','كشاف أو فانوس',[['Light unit','كشاف أو فانوس',1]],[.5,2],{open:1},'pb',/\b((head|tail|fog|brake|rear|front|park\w*|day\w*)[ -]?(light|lamp)s?|indicators? (light|lamp|not|broken|crack|lens)|lens(es)?)\b/,/كشاف|فانوس/,['bulb']],
['mirror','Mirror','مرآة',[['Mirror','مرآة',1]],[.5,1.5],{open:1},'pb',/mirror/,/مرايه|مراه|مرايا/],
['bumper','Bumper to repair or replace','صدام يحتاج إلى إصلاح أو تغيير',[['Bumper cover','صدام',1],['Paint','دهان',1]],[2,6],{fix:[450,850],open:1},'p',/bumper.*(crack|broken|missing|smash|split|torn|hole|replace|loose|damag)|(crack\w*|broken|missing|smashed|split|torn|loose|damaged).*(bumper|(front|rear) bar\b)/,/صدام.*(مكسور|مشروخ|تالف|ناقص|مفكوك)/],
['hail','Hail over the whole car','آثار برد على كامل السيارة',[],[4,30],{open:1},'v',/\bhail\b/,/(حبات|اثار|ضرر) (ال)?برد/],
['pdrq','Large dent, panel needs a quote','صدمة كبيرة، تحتاج إلى عرض سعر',[],[1,5],{fix:[250,250],open:1},'p',/(large|big|deep|heavy|major|severe)\w* (dent|crease)|creas(e|ed)\b/,/(خبطه|صدمه|طعجه) (كبيره|قويه|عميقه)/],
['pdr','Small dent','خبطة صغيرة',[],[.5,2],{fix:[95,300]},'p',/\bdent(s|ed|ing)?\b|\bdings?\b/,/خبطه|خبطات|طعجه|طعجات|بعجه/,['pdrq','hail']],
['bodyq','Body damage that needs a quote','ضرر في الهيكل يحتاج إلى عرض سعر',[['Panel or body part','قطعة هيكل',1]],[2,10],{fix:[550,550],open:1},'pv',/(panel|body|door|guard|fender|bonnet|boot|tailgate|quarter|roof|sill)\b.*(damag|broken|bent|smash|crack|hole|missing)|(damaged|bent|smashed|broken) (left |right |front |rear |lh |rh )*(panel|body|door|guard|fender|bonnet|boot|tailgate|quarter|roof|sill)|front end damage|rear end damage/,/ضرر .*(هيكل|باب|رفرف|كبوت|شنطه)|(هيكل|باب|رفرف|كبوت) (تالف|مكسور|مضروب)/,['bumper','lock','pdr','pdrq','hail','win']],
['sm','Small repair: scuffs, wheels','إصلاح بسيط: احتكاك أو جنوط',[],[.5,2],{fix:[95,350]},'p',/scuff|stone chip|chips (to|on|in)|kerb(ed|ing|s)?\b|curb(ed|ing|s)?\b|gutter rash|(alloy|wheel|rim|mag)s?\b.*(scratch|rash\b|damage|marks?\b|marked\b)|hub ?cap/,/احتكاك|جنط|جنوط/,['glass']],
['rp','Panel repair and paint','سمكرة ودهان',[['Paint and materials','دهان ومواد',1]],[2,6],{fix:[450,850],open:1},'p',/paint\w* .*(peel|fad|damag|crack|blister|poor|bubbl|chip)|(peel|fad|crack|blister|bubbl|chipp)\w* (paint|clear)|clear ?coat|re-?spray|repaint|panel repair|oxidi[sz]/,/(تقشير|بهتان|تلف) .*(دهان|طلاء|بويه)|(دهان|طلاء|بويه).*(مقشر|باهت|تالف|متشقق)|سمكره/],
['scratch','Scratches, depth not known','خدوش، العمق غير معروف',[],[.5,6],{fix:[95,850]},'pv',/scratch|scrape|imperfection|key(ed)? mark/,/خدش|خدوش/,['sm','rp','glass','int']],
['rust','Rust, extent not known','صدأ، المدى غير معروف',[['Metal and paint','صاج ودهان',1]],[1,20],{open:1},'v',/\brust|corro(ded|sion)/,/صدا(?!م)|صديد/],
['crash','Crash damage or write-off history','ضرر حادث أو سجل شطب',[],[2,40],{open:1},'v',/structural|chassis (damage|bent|rail)|accident|\bcrash|collision|wovr|writ(e|ten)[ -]?off|flood|water damage/,/حادث|شاصي|غرق|مشطوب/],
['int','Seat, trim or interior','مقاعد أو تجهيزات داخلية',[['Trim part','قطعة تجهيزات',1]],[.5,4],{open:1},'vb',/\b(seats?|seat ?belts?|trims?|carpets?|upholstery|roof ?lin(er|ing)|head ?lin(er|ing)|dash(board)?|interior|console|glove ?box|sun ?visor)\b(?!.*(lights?|warning))/,/مقعد|مقاعد|كرسي|فرش|تابلوه|سقف داخلي/,['alt','cel','abs','srs','warn']],
['odour','Bad smell inside','رائحة سيئة بالداخل',[],[1,4],{open:1},'v',/odou?r|\bsmells?\b/,/رائحه|ريحه/],
['nostart','Does not start, cause not known','لا تشتغل، السبب غير معروف',[['Battery','بطارية',1],['Starter motor','مارش (سلف)',1]],[.5,8],{ids:['bat','start','alt'],open:1},'vn',/(does ?n.?t|does not|won.?t|will not|not|no|non|hard to|difficult to|can.?t)[ -]*(start|crank|runn|run\b)|jump[ -]?start|non[ -]?(runner|mobile|drivable|driveable)|immobil/,/لا (تعمل السياره|تشتغل|تدور|يدور|يشتغل)|مش بتدور/,['engrep']],
['warn','Warning light or driver aid, cause not known','لمبة تحذير أو مساعد قيادة، السبب غير معروف',[['Sensor','حساس',1]],[.5,4],{open:1},'v',/warning (light|lamp|message|sign)|dash\w* (light|warning)|\baeb\b|lane (assist|keep|depart)|tpms|(tyre|tire) pressure|i-?stop|stop.?start|(radar|camera|parking|reverse) .*(fault|not|error|inop)|sensor (fault|error)/,/لمبه (ال)?(تحذير|طبلون|تابلوه)|لمبات تحذير/,['cel','abs','srs','dpf','heat']],
['elec','Electrical fault, cause not known','عطل كهربائي، السبب غير معروف',[['Electrical part','قطعة كهربائية',1]],[.5,8],{open:1},'vb',/electric(al|s)?\b|\bradio|stereo|infotainment|\bscreen\b|\bhorn\b|wipers?|sunroof|wiring|speedo/,/كهرباء|كهربائ|راديو|مساحات|كلاكس/,['win','glass','warn']],
['part','Parts to supply and fit','قطع مطلوب توريدها وتركيبها',[['Part named in the report','القطعة المذكورة في التقرير',1]],[.5,3],{open:1},'vp',null,null],
['other','Fault that needs a diagnosis','عطل يحتاج إلى فحص',[],[1,8],{open:1},'v',/mechanical|\bnois|vibrat|\bleak|rattl/,/عطل|مشكله|صوت غريب|تسريب|اهتزاز/,['*']]
].map(([id,en,ar,parts,h,g,k,re,ra,over])=>({id,en,ar,parts,h,g,v:k.includes('v'),per:k.includes('p'),neg:k.includes('n'),re:re?new RegExp(whole(re.source)):null,ra:ra?wholeAr(plain(ra.source)):null,over:over||[]}));
const BY=Object.fromEntries(F.map(f=>[f.id,f]));
/* Manheim report codes already in the auction list -> faults above */
const FROM={pdr:'pdr',pdrq:'pdrq',rp:'rp',q:'bodyq',sm:'sm',scr:'glass',tyre:'tyre',part:'part',hail:'hail',serv:'serv',eng:'engfault',gbx:'gbx',cel:'cel',abs:'abs',brk:'brakep',clu:'clutch',sta:'start',bat:'bat'};
const find=(id,own)=>BY[id]||(own||[]).find(f=>f.id===id)||null;

/* ---------- the report reader: THE RULE ----------
   Three outcomes for every line. (Finished work is a fourth heap of its own, shown and never priced: it is not a verdict on the car.)
     fault         the words name a fault this reader knows, and it is there now. Listed, with a price where there is one.
     no fault      ONLY when every word of the line is accounted for: a no-word, a known defect word, a known part, a word of praise, list words
                   and filler (known(), below). One word that is not known, and the line is not "no fault".
     place by hand everything else, and always as the whole line.
   Two kinds of thing follow "no". A DEFECT (no rust, no leaks) is good news. Something the car should HAVE or DO (no start, no reverse, no brakes,
   no spare key: NOF) is a fault. "No" and a word of neither kind: place by hand.
   A no-word reaches over the bare items of its own list and stops at the next no-word ("and no", "and not", "does not"), at "but", "except",
   "however", at a dash, a semicolon and a full stop. What follows is read by itself.
   A known fault outside that reach is a fault, whatever else the line says.
   A limit ("only", "when cold", "until", "two of four") is never "no fault": a fault when the part is known, else place by hand.
   Fault words match whole words: "through" is not "rough". A second no-word after the first ("not free of") is a word itemOf() does not accept.
   Lines about keys, papers, money or the sale (infoLine) are kept apart, folded: they are not about the condition of the car.
   In doubt: place by hand. A line too many for the user is a small cost. A fault that disappears is not.
   tests/labelled.mjs measures this: nothing priced in error, nothing vanished. Change the word lists freely; do not loosen known(). */
const MAXC=60000,MAXL=1500,MAXP=300;
const uni=(...r)=>new RegExp(r.map(x=>x.source).join('|'));
/* characters that change the direction of text, or that nobody can see */
const tidy=s=>String(s??'').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]|[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
/* signs that something is wrong now */
const SYM=new RegExp('\\b(?:'+uni(/\bfault|\bissues?\b|problem|defect|\berrors?\b|slip|jerk|harsh|shudder|flar(e|ing)|nois|whin(e|ing)|whir|leak|seep|weep|drip|clunk|hesitat|delay|warning (light|lamp|message|sign|on)|battery warning|\blights? (is |are |stays? |staying |has |came )*(on|flash\w*|illum\w*)\b|\b(abs|air ?bag|srs|engine|dpf|vsc|esp|esc|traction control|battery|oil|coolant|aeb|management|temperature) (warning )?(lights?|lamps?)\b(?! (off|ok|work))|illuminated|check engine|\b(cel|eml)\b|fault codes?|limp mode|i-?stop error/,
/\bworn\b|\bbald|illegal|damag|crack(s|ed|ing)?\b|\bchip(s|ped)?\b|\bflat\b(?! (floor|tray))|punctur|below(?![ -]average)|unroadworthy|broken|fogg|\bhaz(y|ed)|\bfad(ed|ing)|peel|blister|bubbl(e|es|ed|ing)\b|\binop|water in\b|smash(ed|es)?\b|missing|\blost\b|\bdent|\bdings?\b|scratch|scuff|scrap(e|ed|es)\b|gouge|imperfection|\brust|corro|oxidi|\btorn\b|\btears?\b|\bripp?ed\b|\brips?\b|loose\b|\bdead\b|stuck|seized|\bblown\b|\bfail(s|ed|ing|ures?)?\b|\bpoor|\bbad(ly)?\b|rough\b|knock|\btick(s|ing)?\b|\btapp|rattl|squeal|squeak|grind|crunch|vibrat|smok(e|ey|y|ing|es)\b|(blue|white|black|grey|gray|oily) (haze|cloud|fumes|vapou?r)|haze (from|out of|at|on) (the )?(exhaust|tail ?pipe|start|startup|idle)|exhaust (haze|fumes)|perish|over ?heat|(run|runs|running) hot|temp\w* (gauge )?(is )?(high|hot)|milky|misfir|\bhail\b|odou?r|\bsmells?\b|stain(s|ed|ing)?\b|\bbent\b|\bcreas|\bkerb(ed|ing|s)?\b|\bcurb(ed|ing|s)?\b|gutter rash|\bsag|\bweak\b|warp|\bpull(s|ing)? (to )?(the )?(left|right|one)|accidents?\b|\bcrash|collision|flood|\bwovr\b|writ(e|ten)[ -]?offs?|structural|deployed|immobil|jump[ -]?start|non[ -]?(runner|mobile|start)|loss of|lack of|low (engine )?(oil|coolant|tread|power|compression|fluid)|(oil|coolant|fluid|tread|battery|pads?)( level)?( is| are)? (low|dirty|black)|down on power|split\b|\bholes?\b|\b(1|one|single) (x )?keys?\b(?! (issue|problem))|\bburn(s|t)?\b|hard to|difficult to|\bmechanical$/).source+')|'+AR0+'(?:'+/مفتاح واحد|(م)?عطل(ان|انه|ه)?(?![\u0621-\u064a])|اعطال|عيب|عيوب|مشكل|مشاكل|تالف|تلف|مكسور|مشروخ|شرخ|تسرب|تسريب|تهريب|دخان|دخنه|صدا(?!م)|خدش|خدوش|خبط|طعج|بعج|صدمه|صوت|اصوات|ضعيف|ضعف|ممسوح|متاكل|مقشر|تقشير|بهتان|باهت|سخون|ارتفاع|اهتزاز|رائحه|ريحه|ناقص|مفكوك|مضروب|حادث|حوادث|غرق|مشطوب|ضرر|متضرر|اضرار|(اثار|حبات) (ال)?برد|لمب(ه|ات) (ال)?(تحذير|محرك|موتور|مكينه|طبلون|تابلوه)|لمبه تشيك|تكتكه|طقطقه|زحلق|بيسحب|تحدف|يحدف|متشقق|متاخر/.source+')');
/* "no" that IS the fault: no key, does not start, not working */
const NOF=uni(/\bno (idle|clutch pedal|oil in|coolant in|battery|windscreen|rego|spare)\b(?! (issue|problem|fault|damage|leak|nois|wear|concern|light|smell|warning|needed|required))/,/\bno (spare |second |other )?keys?\b(?! (issue|problem|fault|damage))/,/\bno (service|log ?book)( history| records?| books?)?(?! (due|req|need|issue|light))/,/\bno (power|compression|drive|reverse|spark|crank|start|charge|heat|heater|cooling|cold air|air ?con\w*|a\/c|oil pressure|brakes|response|power steering|(\w+ )?gears?|gear selection|warm air|lights(?! (from|for|on|in|with|at|around))|headlights?|fuel pressure|turbo boost|boost|suction|acceleration|horn|handbrake|heating)\b(?! (steering|issue|problem|fault|loss|leak|nois|damage|wear|window|warning|light|smell|concern|movement|play|defect|repair|work|slip|vibrat|knock))/,/\bno (\w+ ){0,3}(work(s|ing)?|function\w*|operat\w*)\b(?! (needed|required|done))/,
/(\bnot|\b(?:ca|wo|do|does|did|is|are|was|were|has|have|had|could)n.?t\b|\bcannot|\bcan not|unable to|fails? to)[ -]+((be|being|been|currently|even|always|quite|very|\w+ly) )?(work\w*|start\w*|run(s|ning)?\b(?! hot)|crank\w*|drive|drivable|driveable|function\w*|operat\w*|hold\w*|charg\w*|engag\w*|cool(s|ing)?|cold|clos\w*|open\w*|lock\w*|shift\w*|select\w*|turn\w*|mobile|good|ok|okay|right|great|straight|connect\w*|roadworthy|heat(s|ing)?|stop|respond\w*|idl\w*|go|move\w*|rev\w*|accelerat\w*|fire\w*|turn over|lock\w*|wind\w*|pump\w*)\b(?! (issue|problem|fault|noise)s?)/,
/لا (ي|ت)(عمل|شتغل|دور|برد|شحن|فتح|غلق|قفل|عشق|ستجيب)|مش (شغال|بيشتغل|بتشتغل|بتدور|بيدور|بيبرد)|(بدون|لا يوجد|لا توجد|مفيش) (ال)?(مفتاح|سجل|دفتر|فرامل)/);
const NEG=/\b(no|nothing|nil|none|nill|without|never|neither|nor|not|zero|cannot|free (of|from)|clear of)\b|n't\b|(^|\s)و?(لا|لم|ليس|ليست|بدون|بلا|خاليه?|غير|ما|مفيش|مافي|لايوجد)(?=\s|$)/;
/* work that is still to be done, and work that was done */
const NEED=uni(/\bneed(s|ing|ed)?\b|\brequir\w*|\bmust\b|\bshould\b|\bto be \w+(ed|t|ne)\b|\brecommend\w*|\boverdue\b|\bdue\b|\bwants? \w+ing\b|\b(replace|renew)\b|^(please )?(repair|fix|change|rectify|supply|fit)\b|attention|\battn\b/,/يحتاج|تحتاج|يلزم|يجب|مطلوب|بحاجه|لازم/);
const DONE=uni(/\b(replaced|renewed|re-?built|reconditioned|repaired|fixed|rectified|overhauled|re-?sealed|refurbished|re-?sprayed|repainted|treated|serviced|installed|fitted|machined|swapped|changed|upgraded|completed|done|sorted|resolved|re-?gassed)\b|\bprevious repairs?\b|\b(replacement|repairs?|service|rebuild|re-?spray)\b.*(\b(19|20)\d\d\b|\bcarried out\b|\bago\b|\blast (year|month|week)\b|\brecent)|\blast service\b(?!.*overdue)|\brecent(ly)? (service|repair|replacement|rebuild)/,
/(^|\s)و?(تم|تمت|اجري|اجريت|جري|سبق)\s+(ال)?(تغيير|تبديل|استبدال|اصلاح|تصليح|تجديد|تركيب|عمل|صيانه|توضيب|معالجه|دهان|رش|سمكره)|اتغير|اتصلح|متجدد|(^|\s)مجدد|(تغيير|تبديل|استبدال|اصلاح|تجديد|تركيب|صيانه|توضيب).*(\b\d{4}\b|مؤخر|موخر|حديث|الماضي|اخر صيانه)|(تغير|تغيرت|استبدل|استبدلت) /);
const NEWP=/\b(brand )?new\b|\b(recon|reco)\b|(^|\s)(ال)?جديد(ه)?(\s|$)|(^|\s)جدد(\s|$)/;
/* done, but in a way that settles nothing */
const HALF=/\b(partly|partial\w*|temporar\w*|poor\w*|bad(ly)?|incorrect\w*|attempt\w*|tried|being|will|would|can|cannot|(as|when|where|if) (required|needed|necessary)|almost|half)\b|جزئي|مؤقت|موقت|سيتم/;
const MAYBE=/\b(may|might|maybe|perhaps|possibl\w*|suspect\w*|could|unsure|unclear|unknown if|not sure|whether|if|appears?|seems?|next service|not (tested|checked|inspected|known|confirmed))\b|\?|ربما|احتمال|محتمل|ممكن|(^|\s)قد\s|غير مؤكد|لم يفحص/;
const GOOD=/\b(ok|okay|good|fine|excellent|works|working|normal|pass(ed|es)?|clean|as new|like new|tidy|serviceable|roadworthy|satisfactory|undamaged|intact|operational|all clear|healthy|great|perfect|(all|very|runs?) quiet)\b|\blights? (is |are )?off\b|^(engine |car |vehicle |it )?((starts?|runs?|drives?)[ ,&]*(and )?)+(well|good|great|fine|ok|smooth(ly)?|nicely|perfect(ly)?|as it should)?$|سليم|جيد|ممتاز|تمام|طبيعي|نظيف|(^|\s)(ي|ت)عمل|شغال/;
/* praise or a "no" with a limit is never "no fault": "works in 1st and 2nd only", "good when cold", "two of four windows working" */
const LIMIT=/\b(only|just|except\w*|apart from|other than|sometimes|intermittent\w*|occasional\w*|at times|at first|initially|mostly|partly|partially|when\b|whenever|while|until|till|unless|once|after|before|if|in (1st|2nd|3rd|4th|5th|first|second|third|fourth|fifth|low|high|some|most|one)\b|(one|two|three|four|five|1|2|3|4|5|half|some|most|few|part) (out )?of( the)? (two|three|four|five|six|2|3|4|5|6|\w+s)\b|not all|some|^(only )?(one|two|three|1|2|3) (\w+ )?\w+ (work|works|working|operat\w*|opens?|function\w*|closes?)|\d(st|nd|rd|th)( gear)?( and| &|,) \d(st|nd|rd|th))\b|فقط|احيانا|بعد|قبل|حتي|(^|\s)(عندما|لما|بعض)(\s|$)/;
/* words that say a thing works, for a line with a limit: then the part itself is in doubt */
const WORKS=/\b(works?|working|good|ok|okay|fine|cold|operates?|operational|functions?|functional|shifts?|selects?|engages?|holds?|starts?|cools?|heats?|charges?|opens?)\b|(^|\s)(ي|ت)عمل|شغال|جيد/,AGE=/\b\d+ ?(months?|years?|weeks?|days?|k|km|kms|kilomet\w+|mm|%)\b|\b(old|new|owner|used|driven|serviced)\b/;
/* good, but not quite: the user looks at it */
const ODD=/\b(horn|turbo|radio|stereo)\b.*\bquiet|funny|\bodd|strange|\bbit\b|intermittent|sometimes|occasional|mostly|slightly|barely|except|unusual|احيانا|غريب/;
const HEAD=/^(vin|rego|registration|odometer|kilomet\w+|kms?|colou?r|make|model|year|build( date)?|engine( no| number| size| type| capacity)?|stock( no)?|lot( no)?|date|time|inspect\w+|location|sale|grade|transmission|gearbox|body( type)?|fuel( type)?|drive( type)?|doors|seats|compliance|condition report|vehicle|report|page \d+|exterior|interior|mechanical|comments?|notes?|general|summary|keys?( supplied)?|air ?bags|تقرير( الحاله)?|رقم.*|اللون|العداد|الموديل|الماركه|السنه|التاريخ|الناقل|الوقود)$/;
/* a heading with words after it says nothing by itself, unless they are plain details such as "2.0L diesel" */
const WIDE=/^(engine|transmission|gearbox|body|drive|exterior|interior|mechanical|comments?|notes?|general|summary|vehicle|report|condition report|air ?bags|الناقل|تقرير)$/,SPEC=/\d|auto|manual|\bcvt\b|petrol|diesel|hybrid|electric|\bcyl|sedan|hatch|wagon|\bsuv\b|\bute\b|\bvan\b|\b(fwd|awd|rwd)\b|driver|passenger|curtain|بنزين|ديزل|يدوي|عادي/;
const INFO=/repossession|(lease|fleet|council|government|rental|company) (vehicle|car)|\bqfleet|has rwc|with rwc|norwc|sold as is|donated|statutory|\bmy\d\d\b|unregistered|auction|buyer|bidd|disclaimer|walk.?around|not (been )?(mechanically )?(tested|inspected|driven)|^(please )?(see|refer)( to)?( the)? (notes?|photos?|pictures?|images?|below|above|comments?)$/;
/* answers on a form */
const TAILN='(?: (?:any|visible|observed|noted|found|sighted|seen|detected|reported|evident|known|present|apparent|recorded|listed|at all|on inspection|at (?:the )?time of inspection|issues?|faults?|problems?|damage|defects?|concerns?|ظاهر|ظاهره|معروف|معروفه))*';
const NOW='(?:no|n(?!\\S)|nope|nil|nill|none|n\\.?\\/?a\\.?|not applicable|never|negative|false|0+(?:\\.0+)?%?|zero|[-\\u2013\\u2014]+|not (?:present|found|evident|visible|detected|observed|noted|sighted|seen|reported|apparent|recorded|listed)|لا|لا يوجد|لا توجد|لايوجد|بدون|كلا|غير موجوده?|لا ينطبق|صفر|ابدا|مفيش|سلبي)';
const NOV=new RegExp('^'+NOW+TAILN+'$'),NOEND=new RegExp('^(.{2,80}?)\\s+('+NOW+TAILN+')$');
const OKV=/^(in |all |very |still )*(ok|okay|good|fine|pass|passed|passes|clear|quiet|clean|excellent|normal|satisfactory|serviceable|as new|like new|new|tidy|intact|functional|working|works|operational|great|perfect|straight|undamaged|healthy|roadworthy|(ال)?(سليم|جيد|ممتاز|نظيف|طبيعي|شغال|جديد)ه?|(ي|ت)عمل|تمام)( (condition|order|overall|all round|working order|جدا))*$/;
const YESV=/^(yes|y|yep|true|present|evident|visible|noted|found|نعم|يوجد|توجد|موجوده?|ايوه)(\s|$)/,SEV=/^(very )?(minor|light|slight|moderate|medium|major|severe|heavy|some|small|extensive|a few|few|several|surface|بسيطه?|خفيفه?|متوسطه?|كبيره?|شديده?|قليله?)(\s|$)/;
/* a form label where "no" is the bad answer: "Air con working: no" */
const POS=/work|operat|function|\blegal\b|\bstarts?\b|\bruns\b|\bdriv(es|eable|able)\b|\bok\b|\bgood\b|\bpass|\bcold\b|history|log ?book|\bbooks?\b|\bkeys?\b|\bclear\b|\bfree\b|complete|serviceable|roadworth|certif|\brwc\b|charg|\bholds\b|intact|smooth|straight|مفتاح|سجل|دفتر|(ي|ت)عمل|سليم/;
const LISTDONE=/^((work|repairs?|items?|parts?|jobs?)( already)? (done|completed|carried out|replaced|fitted)|replaced|repaired|renewed|new parts?( fitted)?|recent (work|repairs?|maintenance)|maintenance( done)?|(ال)?(اعمال|اصلاحات) (ال)?(تمت|منجزه|سابقه)|تم (تغيير|اصلاح|تبديل|استبدال))$/,
LISTFINE=/^(features?|options?|equipment|extras?|specs?|specifications?|includes?|fitted with|good|ok|working|pass(ed)?|no (faults?|issues?|problems?|signs? of|evidence of|visible)?( with| in| on)?|free (of|from)|without|(ال)?(مميزات|مواصفات|تجهيزات|سليم)|لا يوجد|بدون)$/,
LISTBAD=/^((\w+ )?(faults?|issues?|problems?|defects?|damage|repairs?|work)( found| noted| needed| required| to do| list)*|needs?|requires?|to do|attention( needed| required)?|(ال)?(اعطال|عيوب|مشاكل|اضرار)|يحتاج|تحتاج)$/,LISTLAMP=/^((dash(board)? )?(warning )?lights?( on)?|لمبات (ال)?تحذير)$/;
/* these name a fault by themselves. Every other entry is a part, and a part alone is not a fault. */
const SELF=new Set('serv,engrep,gearrep,heat,cool,oil,cel,enoise,smoke,key,hail,pdrq,pdr,bodyq,sm,rp,scratch,rust,crash,odour,nostart,warn,other'.split(','));
const DUAL=/(اطار|كشاف|فانوس|شباك|خبطت|خبط|خدش|باب|قفل|مرات|مرايت)(ين|ان)(\s|$)/;
function count(t,f){if(!f.per)return 1;const m=/\bx ?(\d{1,2})\b/.exec(t)||/\b(\d{1,2}) ?x\b/.exec(t)||/(?:^|\s)(\d{1,2}) (?:\w+ ){0,2}?(?:bald|tyres?|tires?|dents?|dings?|panels?|scratch\w*|scuffs?|wheels?|rims?|windows?|bulbs?|mirrors?|chips?|اطار|خبط|خدوش)/.exec(t)||/^[^\d:]{3,40}: ?(\d{1,2})$/.exec(t);if(m){const n=+m[1];if(n>=1&&n<=30)return n}if(/\ball (four|4)\b/.test(t)&&f.id==='tyre')return 4;if(/\b(both|two|pair)\b/.test(t)||DUAL.test(t))return 2;return 1}
/* words of praise, equipment and treatment that hold a fault word */
/* the same words come back many times while one line is read, so the last answers are kept for a moment */
const keep=f=>{const M=new Map();return x=>{x=String(x??'');let v=M.get(x);if(v===undefined){v=f(x);if(M.size>4000)M.clear();M.set(x,v)}return v}};
const calm=keep(s=>plain(tidy(s)).replace(/\b(rust|scratch|leak|water|crack|smash|dent|stain|corrosion|heat|shatter)[ -]?(proof\w*|resist\w*|repell\w*|protect\w*|treatment|prevent\w*|inhibitor)\b/g,'protected').replace(/\banti[ -]?(corrosi\w*|rust|lock\w*|roll|sway|theft|slip|skid|glare|fog)\b/g,'protected').replace(/\bstainless( steel)?\b/g,'steel').replace(/\b(faultless|flawless|spotless|blemish ?free)(ly)?\b/g,'perfect').replace(/\bnoiseless(ly)?\b/g,'quiet').replace(/\bsplit[ -]?(fold\w*|system|rims?|seat\w*|rear)\b/g,'folding').replace(/\bnon[ -]?(slip|skid)\b/g,'protected').replace(/\bnon[ -]?smok(er|ers|ing)( (car|owner|vehicle))?\b/g,'smokefree').replace(/\b(light|easy) on (fuel|petrol|diesel|juice|tyres|the pocket)\b/g,'economical').replace(/\bdash ?cam\w*/g,'camera').replace(/\b(knock|rain|light) sensors?\b/g,'sensor').replace(/\bcrash (test\w*|rat\w*)\b/g,'safety').replace(/\b(warning triangle|hail (cover|blanket|net\w*|shelter)|drip tray|flat (tow\w*|floor|load\w*|bed|tray))\b/g,'equipment').replace(/\b(problem|trouble|hassle)[ -]?free\b/g,'no problems').replace(/\bticks? (all |every )?(the |of the )?box(es)?\b/g,'good').replace(/\bas (it|they) should\b/g,'well').replace(/(^|\s)(ال)?عطله(?=\s|$)/g,'$1اجازه')/* harmless names that hold a fault word, by class. A name followed by a fault word ("lane departure warning light on") is left as it is. */
.replace(/\b(smoke|smokey|smoky|crash|flame|burnt|burned|blaze|storm|gunmetal|ash|cracked pepper)[ -](grey|gray|silver|blue|black|white|red|orange|brown|bronze|pearl|metallic|mica|green|gold|leather)\b/g,'colour').replace(/\b(smoke|smoked|smokey|smoky)[ -]?(tint(ed)?|lens(es)?|(head|tail|fog|rear|brake)? ?lights?|lamps?|windows?|glass|visors?|covers?|indicators?|screens?)\b|\btint(ed|s)?:? (smoke|smoked|smokey|smoky)\b/g,'tinted').replace(/\brust[ -](red|orange|brown|bronze)( (metallic|pearl|mica|paint|colou?r))\b|\b(colou?r|paint)( colou?r)?:? rust[ -](red|orange|brown)\b/g,'colour')
.replace(/\b(limited[ -]slip( diff\w*)?|lsd|immobili[sz]ers?|fail[ -]?safe( mode)?|(forward |rear )?(collision|crash) (avoidance|mitigation|warning|alert|prevention)( system| braking| assist)?|noise[ -]cancell\w*|kerb[ -]?(weight|side)|kerbside|lane (departure|keep\w*) (warning|assist|alert)( system)?|blind[ -]spot (warning|monitor\w*|alert)|cross[ -]traffic alert|driver attention (alert|warning)|tyre pressure monitor\w*( system)?|crash sensors?)\b(?! (light|lamp|fault|error|message|on\b|inop\w*|not\b|fail\w*|faulty|broken|disabled|unavailable|warning light|code|nois\w*|leak\w*|whin\w*|knock\w*|clunk\w*|worn|damaged|cracked|slipp\w*|needs?|requires?))/g,'equipment')
.replace(/\b((fault|error|trouble|engine) )?codes? (were |was |have been |has been )?(cleared|erased|reset|deleted|wiped)\b/g,'codescleared')
.replace(/(^|\s)صوت(ه)? ?((ال)?\S+ )?(هادئ|هادي|هادئه|طبيعي|ناعم|منتظم|سليم|عادي|حلو)(?=\s|$)/g,'$1هادئ').replace(/(^|\s)(مضاد|ضد|عازل|حمايه من|مانع|طارد|مقاوم|واقي من) (لل|ال)?(صدا|خدش|خدوش|تسريب|تسرب)/g,'$1محمي').replace(/(رمادي|ازرق|اسود|فضي|بني|لون)( \S+)? دخاني/g,'$1').replace(/(^|\s)(خبطه|ضربه|صدمه) (حظ|موفقه|العمر)(?=\s|$)/g,'$1حظ')
.replace(/\brough (road|country|terrain|track|surface)s?\b/g,'roads').replace(/\baway from (the )?hail\b/g,'undercover').replace(/\blow[ -]noise\b|\bnoise( levels?)? (is |are )?(very )?(low|minimal)\b/g,'quiet').replace(/\bno rwc\b/g,'norwc').replace(/\bwear (and|&|n) tear\b/g,'wear').replace(/\b(even(ly)?) (wear|worn)\b|\b(wear|worn|wearing) (even(ly)?)\b/g,'even').replace(/\bfine (scratch|crack|line)/g,'light $1').replace(/\b(wear|worn (down )?to( the)?|to( the)?) indicators?\b/g,'worn').replace(/\b(starter|window|wiper|mirror|seat|blower|electric) motor/g,'$1').replace(/\b(accident|rust|smoke|dent|fault|leak|noise|damage|scratch|crack|chip|hail|stain|odou?r|smell|squeak|rattle|error|defect)[- ]free\b/g,'no $1').trim());
/* the faults a text names. Nothing here decides whether they are there now: judge() does that. */
function match(raw,own){
  let t=calm(raw);if(!t)return[];const out=(own||[]).filter(f=>(f.words||[]).some(w=>w&&t.includes(plain(w))));
  if(/smell|odou?r|cigar|tobacco|smoker/.test(t))t=t.replace(/\b(cigar\w*|tobacco|smok\w*)\b/g,' ')+' odour';
  const bt=t.replace(/\b(rust\w*|corro\w*|oxid\w*|scratch\w*|hail)\b/g,' '),wrong=SYM.test(bt)||NEED.test(bt)||NOF.test(bt)||/\bx ?\d|\byes\b/.test(bt);
  let hit=F.filter(f=>((f.re&&f.re.test(t))||(f.ra&&f.ra.test(t)))&&(SELF.has(f.id)||wrong));
  const ids=hit.map(f=>f.id);hit=hit.filter(f=>!f.over.some(o=>o==='*'?ids.length>1||out.length:ids.includes(o)));return out.concat(hit)}
const named=(t,own)=>match(t+' needs attention',own).filter(f=>f.id!=='other');
const res=(k,hits)=>({k,hits:hits||[]}),fault=h=>h.length?res('fault',h):res('left');
const at=(re,t)=>{const m=re.exec(t);return m?m.index:-1};
/* one statement, without a form answer */
function judge(raw,own){
  const t=calm(raw);if(!t||t.length>MAXP)return res('left');if(/^(\[.?\]|[\u2610-\u2612\u2713\u2714\u2717\u2718\u25a0\u25a1])/.test(t))return res('left');
  if(/\b(dents?|scratch\w*|scuffs?|rust|hail|marks?|dings?|chips?|stains?|odou?r|smell)\b.*\b(removed|polished out|pulled out|buffed out|cut out|filled|touched up)\b/.test(t)&&!NEG.test(t)&&!NEED.test(t)&&!MAYBE.test(t)&&!HALF.test(t))return res('done');
  const nof=NOF.test(t),bare=t.replace(new RegExp(NOF.source,'g'),' '),sym=SYM.test(t),need=NEED.test(t),dn=at(DONE,t),nd=at(NEED,t),ng=at(NEG,bare);
  if(INFO.test(t)){const o=t.replace(new RegExp(INFO.source,'g'),' ').replace(/\s+/g,' ').trim();if(o&&o!==t&&(SYM.test(o)||NEED.test(o)||NOF.test(o)))return judge(o,own);if(!nof&&!sym&&!need)return dn>=0&&named(t,own).length?res('done'):res('fine')}
  /* "smoke" as a maybe, "if", "not tested": the user decides */
  if(MAYBE.test(t)&&!nof)return res('left');
  if(dn>=0&&(nd<0||dn<nd)){
    const b4=ng>=0?t.slice(0,at(NEG,t)):'';if(b4&&at(NEG,t)<dn&&SYM.test(b4))return fault(match(b4,own));
    if(need||HALF.test(t)||nof||(ng>=0&&at(NEG,t)<dn))return res('left');
    const rest=t.slice(dn).replace(DONE,' '),lead=t.slice(0,dn).trim()==='';
    /* "Replaced cracked windscreen" is done. "Engine rebuilt smoking badly" is not clear. */
    return SYM.test(rest)&&!(lead&&at(SYM,rest.trim())<6)?res('left'):res('done')}
  if(NEWP.test(t)&&!need&&!sym&&!nof&&ng<0)return named(t,own).length?res('done'):res('left');
  if(ng>=0||/\bno /.test(t)&&nof){const u=noUnit([t],own),f=u.out.filter(x=>x[1].k==='fault').flatMap(x=>x[1].hits);return f.length?res('fault',f):u.ask||!u.out.length?res('left'):u.out[0][1]}
  if(!sym&&!need&&!nof&&LIMIT.test(t))return WORKS.test(t)&&!AGE.test(t)?fault(match(t+' needs attention',own).filter(f=>f.id!=='other').map(f=>f)):res('left');
  if(sym||need||nof){if(GOOD.test(bare)&&!/^good (deep|big)/.test(t))return res('left');return fault(match(t,own))}
  const mine=match(t,own).filter(f=>(own||[]).includes(f));if(mine.length&&!GOOD.test(t))return fault(mine);
  if(ODD.test(t))return res('left');if(GOOD.test(t)||WELL.test(t)||HEAD.test(t.replace(/[:\s#-]+$/,'')))return res('fine');return res('left')}
/* one line of a form: label and answer */
function form(label,value,own){
  const l=calm(label),v=calm(value),pos=POS.test(l),bad=SYM.test(l)||LISTBAD.test(l)||/^(ال)?برد$/.test(l),was=DONE.test(l)&&!NEED.test(l);
  if(!v||v.length>MAXP||l.length>MAXP)return res('left');
  /* "Tint: smoke", "Colour: rust red": a colour given on a form is read with its label */
  if(/^(tint\w*|colou?r|paint( colou?r)?|finish|lens\w*|lights?)$/.test(l)&&/\b(smoke|smoked|smokey|smoky|rust|crash)\b/.test(v)&&!NEED.test(v))return judge(v+' '+l,own);
  /* "Accident free: yes" */
  if(NEG.test(l)&&!NOF.test(l)&&!LISTFINE.test(l)&&(NOV.test(v)||YESV.test(v)))return res(YESV.test(v)?'fine':'left');
  if(LISTFINE.test(l)||LISTDONE.test(l)){const j=judge(value,own);if(j.k==='done'||j.k==='fine')return j;if(SYM.test(v)||NEED.test(v)||NOF.test(v))return res('left');return NOV.test(v)?res('fine'):LISTDONE.test(l)?res('done'):res('fine')}
  if(NOV.test(v)){
    if(was)return/n\/?a|applic/.test(v)?res('fine'):res('left');
    /* only a defect word makes "no" good news. "Brakes: no", "A/C: no", "Spare wheel: no": the user decides. */
    if(!pos&&!bad)return/applic|^n\.?\/a/.test(v)&&!TOPIC.test(l)?res('fine'):res('left');if(!pos)return NEG.test(l)?res('left'):res('fine');
    if(bad)return/\b(clear|free|ok|good|works?|working)\b/.test(l)?res('left'):res('fine');
    const s=/\bstarts?\b/.test(l)?'does not start':/work|operat|function|(ي|ت)عمل/.test(l)?l.replace(/\b(in )?(work\w*|operat\w*|function\w*)\b|(ي|ت)عمل/g,' ')+' not working':'';
    return s?fault(match(s.replace(/\s+/g,' '),own)):res('left')}
  if(OKV.test(v)||/^(very )?good\b/.test(v)&&!SYM.test(v)&&!NEED.test(v)&&!ODD.test(v))return res('fine');
  if(was&&(YESV.test(v)||/\d/.test(v)||DONE.test(v))&&!SYM.test(v)&&!NEED.test(v))return res('done');
  if(/\b(lights?|lamps?)$/.test(l)&&/^(on|stays on|illuminated|flashing)$/.test(v))return fault(match(l+' on',own));
  const yes=YESV.test(v),sev=SEV.test(v),n=/^[1-9]\d?$/.test(v);
  if((yes||sev||n)&&!NEG.test(v)&&!DONE.test(v)&&!MAYBE.test(v)){
    if(pos&&!bad)return yes?res('fine'):/\bkeys?\b/.test(l)&&v==='1'?fault(match('one key',own)):/\bkeys?\b/.test(l)?res('fine'):res('left');
    if(/\b(clear|free)\b/.test(l))return yes?res('fine'):res('left');
    const h=match(l+(sev?' '+v:''),own);if(bad&&h.length&&!was)return fault(h);return HEAD.test(l)&&!yes&&!sev?res('fine'):res('left')}
  if(LISTLAMP.test(l))return SYM.test(v)||NEG.test(v)?judge(value,own):fault(match(v+' warning light on',own).filter(f=>f.id!=='warn'||/warn|dash/.test(l)));
  if(/^(see|refer)\b/.test(v))return res('fine');
  if(LISTBAD.test(l)&&!/^(\w+ )?damage$/.test(l)){const j=judge(value,own);return(j.k==='left'||HEAD.test(v))&&!SYM.test(v)&&!MAYBE.test(v)&&!GOOD.test(v)?fault(named(value,own)):j}
  if(/^wovr\b/.test(l))return NEG.test(v)||MAYBE.test(v)?res('left'):fault(match(l,own));
  if(/^(see|refer)\b/.test(v))return res('fine');
  if(LIMIT.test(v)&&!SYM.test(v)&&!NEED.test(v)&&!NOF.test(v)&&!DONE.test(v)&&!INFO.test(v)){const k=judge(l+' '+v,own);return k.k==='fault'?k:res('left')}
  const j=judge(value,own);if(j.k==='done'||j.k==='fine'&&!bad)return j;if(bad&&j.k==='fine')return res('left');
  if(SYM.test(v)||NEED.test(v)||NOF.test(v)){const k=judge(l+' '+v,own);if(k.k==='fault')return k;return j.k==='fault'?j:res('left')}
  return HEAD.test(l)&&!ODD.test(v)&&!MAYBE.test(v)&&(!WIDE.test(l)||SPEC.test(v))?res('fine'):res('left')}
/* ---------- the words this reader knows ---------- */
const W1=(...a)=>new RegExp('^('+a.join('|')+')$');
const DEF=W1("rust\\w*|corro\\w*|oxidi\\w*|leak\\w*|nois\\w*|damag\\w*|dent\\w*|dings?|hail|faults?|faulty|defect\\w*|issues?|problems?|concerns?|troubles?|crack\\w*|chip\\w*|scratch\\w*|scuff\\w*|scrap(e|es|ed)|smok(e|es|ed|ing|ey|y)|knock\\w*|rattl\\w*|vibrat\\w*|shudder\\w*|overheat\\w*|slip\\w*|whin(e|es|ing)|squeal\\w*|squeak\\w*|clunk\\w*|grind\\w*|tick(s|ing)?|tapp\\w*|odou?rs?|smells?|stain\\w*|tears?|torn|rips?|ripped|holes?|burns?|wear|worn|loose|broken|fad(e|ed|ing)|peel\\w*|blister\\w*|bubbl\\w*|flood\\w*|accidents?|crash\\w*|collisions?|misfir\\w*|hesitat\\w*|errors?|codes?|warnings?|drip\\w*|seep\\w*|weep\\w*|play|movement|creas\\w*|bent|split|perished|jerk\\w*|harsh\\w*|failures?|wovr|writeoff|chippings?|abnormalities|imperfections?|marks?|pull(s|ing)?|wrong","صدا|صديد|تسريب|تسرب|تهريب|ضرر|اضرار|خدوش|خدش|خبط|خبطه|خبطات|طعج|طعجات|عطل|اعطال|مشكله|مشاكل|عيب|عيوب|صوت|اصوات|دخان|حادث|حوادث|برد|اهتزاز|تكتكه|طقطقه|رائحه|ريحه|شروخ|شرخ|اثار|حبات|كسر|كسور|تلف|غرق");
const PART=W1("engine|motor|gearbox|transmission|gears?|diffs?|differential|axles?|clutch|brakes?|pads?|discs?|rotors?|callipers?|oil|coolant|water|fuel|petrol|diesel|airbags?|srs|abs|esp|esc|vsc|tpms|aeb|suspension|shocks?|struts?|springs?|steering|rack|turbo|exhaust|muffler|battery|alternator|starter|belts?|chain|timing|radiator|hoses?|pumps?|thermostat|windscreen|windshield|glass|windows?|doors?|bonnet|boot|tailgate|roof|guards?|fenders?|bumpers?|bars?|panels?|paint|paintwork|body|bodywork|chassis|frame|underbody|undercarriage|floor|sills?|arch|arches|wheels?|rims?|alloys?|tyres?|tires?|mirrors?|seats?|trim|carpets?|dash|dashboard|interior|exterior|cabin|console|headlining|aircon|conditioning|ac|electrics?|electricals?|electronics|wiring|sensors?|cv|joints?|shafts?|driveshafts?|bearings?|bush|bushes|mounts?|gaskets?|head|cylinders?|valves?|keys?|injectors?|catalytic|converter|dpf|cooling system|drivetrain|driveline|system|mechanicals?|handbrake|spare|headlights?|taillights?|management|structure|aerial|antenna|wipers?|washers?|horn|indicators?|ride|height","(ال)?(محرك|موتور|مكينه|فتيس|جير|قير|ناقل|حركه|فرامل|كلتش|دبرياج|عفشه|دركسيون|دريكسيون|زيت|ماء|مياه|وقود|بنزين|بطاريه|شكمان|عادم|اطارات|اطار|كفرات|كاوتش|زجاج|باب|ابواب|كبوت|شنطه|رفرف|سقف|صدام|هيكل|شاصي|شاسيه|بويه|دهان|طلاء|مقاعد|فرش|تابلوه|تكييف|مكيف|كهرباء|دفرنس|تبريد|سائل|امامي|اماميه|خلفي|خلفيه|داخليه|خارجيه|سياره|طبلون|جنوط)");
const PRAISE=W1("ok|okay|good|fine|excellent|colour|equipment|works?|working|normal(ly)?|pass|passed|passes|clean|tidy|new|serviceable|roadworthy|satisfactory|undamaged|intact|operational|clear|healthy|great|perfect(ly)?|quiet|smooth(ly)?|strong(ly)?|well|nice(ly)?|straight|sound|solid|tight|even|functional|correct(ly)?|true|original|free|cold|runs?|running|drives?|driving|driven|starts?|started|shifts?|idles?|genuine","(ال)?(سليم|جيد|ممتاز|نظيف|طبيعي|شغال|جديد|اصلي|هادئ|هادي|ناعم|منتظم|محمي)ه?|تمام|جدا|(ي|ت)عمل");
const NOW1=W1("no|nil|nill|none|not|without|zero|never|neither|nor|nothing|n|na|n/a|not|applicable|negative|false|free|absence|doesn't|does|don't|do|isn't|hasn't|haven't|0+%?|-+","لا|لم|ليس|ليست|بدون|بلا|خالي|خاليه|من|غير|ما|مفيش|لايوجد|يوجد|توجد|موجود|موجوده|كلا|صفر|ينطبق|ابدا|اي");
const FILL=W1("and|or|with|&|the|a|an|any|of|on|in|at|from|to|for|by|under|inside|outside|around|near|over|through|between|during|when|while|as|is|are|was|were|be|been|being|has|have|had|having|there|it|its|this|that|these|all|both|either|each|other|usual|visible|obvious|apparent|known|noticeable|evident|sign|signs|evidence|stored|logged|load|major|minor|significant|serious|previous|prior|existing|current|currently|recent|old|external|internal|front|rear|left|right|lh|rh|lf|rf|lr|rr|lhf|rhf|driver'?s?|passenger|side|upper|lower|top|centre|center|found|noted|noticed|seen|sighted|detected|reported|observed|present|recorded|listed|identified|we|i|could|can|see|inspection|inspected|time|test|road|drive|start-?up|speed|highway|idle|hot|car|vehicle|unit|condition|order|overall|very|round|still|now|so|far|status|check|checked|y|yes|please|refer|notes?|photos?|report|needed|required|necessary|due|attention|work|repairs?|surface|structural|history|type|fitted|full|half|mm|km|kms|percent|\\d[\\d.,/%]*(mm|km|kms|k|l|x|th|nd|rd|st)?|x\\d+|vin|and/or|general|[a-z]*\\d[a-z0-9-]*|light(s)?|lamps?|dash|deployed|total|only|one|two|both|three|four|five|six|gone|level","(ال)?(سياره|حاله|كامل|كله|كلها|ظاهر|ظاهره|واضح|واضحه|معروف|سابق|سابقه|حالي|حاليا|يمين|يسار|قدام|ورا)|في|على|عند|او|و|ولا|مع|كل|اي|فيها|بها|هل");
/* details of a car that a form gives: not a verdict, and known words all the same */
const FACT=W1("odometer|kilomet\\w+|colou?r|make|model|year|build|date|stock|lot|location|sale|grade|doors|keys?|supplied|compliance|engine|number|size|capacity|series|variant|trim|automatic|auto|manual|cvt|petrol|diesel|hybrid|electric|sedan|hatch\\w*|wagon|suv|ute|van|coupe|cab|fwd|awd|rwd|4wd|2wd|4x4|cyl\\w*|turbo|litres?|white|black|silver|grey|gray|blue|red|green|gold|yellow|orange|brown|maroon|purple|beige|bronze|pearl|metallic|seats?|curtain|cruise|control|features?|options?|equipment|extras?|bluetooth|camera|reverse|sunroof|leather|gps|navigation|alloys?|finance|repossession|lease|fleet|council|government|rental|company|qfleet|qld|nsw|vic|police|rwc|norwc|sold|donated|statutory|stat|warranty|months?|my\\d\\d|unregistered|registered|registration|rego|auction|buyer|seller|owner|owned|service|serviced|books?|logbook|log|complete|available|certificate|roadworthy|safety|inspector|location|summary|comments?|mechanical|exterior|interior|jan\\w*|feb\\w*|mar\\w*|apr\\w*|may|june?|july?|aug\\w*|sep\\w*|oct\\w*|nov\\w*|dec\\w*|brisbane|sydney|melbourne|health|battery|completed|page|toyota|mazda|honda|nissan|subaru|mitsubishi|suzuki|hyundai|kia|ford|holden|lexus|isuzu|corolla|camry","(ال)?(لون|عداد|موديل|ماركه|سنه|تاريخ|رقم|تقرير|ابيض|اسود|فضي|رمادي|ازرق|احمر|اوتوماتيك|عادي|بنزين|ديزل|مفتاح|مفاتيح|مواصفات)");
/* what a car does well, and the things and places such lines speak of. They count as known, but they never stand under a "no" (itemOf does not know them). */
const WELL=/\b(smooth(ly)?|even(ly)?|easily|cleanly|correct(ly)?|proper(ly)?|prompt(ly)?|firm(ly)?|freely|secure(ly|d)?|effective(ly)?|sound|true|direct|plenty|strong(ly)?|beautiful(ly)?|economical|bright|responsive|comfortabl[ey]|acceptable|legal|neat(ly)?|clean and dry|(underbody|underneath|floors?|carpets?|boot) (is |are )?dry|reliabl[ey]|perfect(ly)?|quiet(ly)?|remarkable|well maintained|holds? (a )?charge|as (it )?(should|expected)|like new|without (hesitation|fault|trouble)|first (time|turn)|up well|(selects?|engages?|through) (all|every|each) gears?|(holds?|held) pressure|above average|normal(ly)?|undamaged|straight)\b|\b(all|both|\w+s) (\w+ )?(work|operate|function)$|\b(works?|operates?|drives?|drove|runs?|goes|stops|starts?|started|idles?|idled) (very |really )?(well|fine|good|nicely|great)\b|\b(works|clean|clear|ok)$|\b(air ?con\w*|a\/?c|air|aircon)\b.*\bcold\b|\bcold air ?con\w*|(^|\s)(يبرد|تعمل|يعمل|سليم|نظيف|جيد)/;
const CTX=W1("heater|heating|radio|stereo|horn|wipers?|washers?|indicators?|nuts?|power|fluids?|life|bumps?|hills?|loads?|settings?|throughout|tests?|tested|gaps?|line|lines|tread|remaining|plenty|gauges?|instruments?|pressure|pressures|compression|changes?|change|controls?|presentation|average|above|first|every|time|protected|equipment|steel|folding|smokefree|economical|smooth(ly)?|even(ly)?|easily|cleanly|proper(ly)?|prompt(ly)?|firm(ly)?|freely|secure(ly|d)?|effective(ly)?|direct|beautiful(ly)?|bright|responsive|comfortabl[ey]|acceptable|legal|neat(ly)?|dry|reliabl[ey]|should|expected|like|hesitation|fault|trouble|turn|turns|selects?|engages?|operates?|operate|function|functions|functioning|holds?|held|pulls?|tracks?|sits?|goes|stops|drove|idled|blows|cuts|took|take|takes|reached|charging|charges|stored|example|age|quarters?|lid|tail|back|absorbers?|locks?|electrics|other|every|really|most|big|service|windows?|room|sizes?|matching|matches|numbers?|excess|legal|limits?|within|spec|specs|specification|specifications|image|picture|display|screen|gear|crisp|crisply|ice|icy|juice|petrol|highway|town|city|minimal|little|low|light|lightly|general|rear|bar|belts?|pedal|cooling|fan|drive|start-?up|thorough(ly)?|temperature|trusted|coils?|packs?|mats|bay|entry|keyless|alarms?|central|locking|charge|lining|closes?|opens?|shines?|out|remarkabl[ey]|maintained|range|warm-?up|own|over|under|up|down|together|again|also|both|there|condition|conditions","(ال)?(لمبات|انوار|كشافات|يبرد|جيدا|جميع|بشكل|بارد|قويه?|ناعمه?|نعومه|سلاسه|ممتاز|مقاعد|داخليه|شبابيك|مساحات)");
/* lines that are not about the condition of the car: keys, papers, registration, money owing, the sale, what it is fitted with. Shown folded. */
const TOPIC=/\b(sell(ing|er)?|sale|sold|owners?|history|receipts?|invoices?|records?|books?|log ?books?|manuals?|garaged?|regist\w+|rego|money|owing|owed|finance|encumb\w+|ppsr|title|certificate|negotiable|price|asking|wasters|pets?|smokefree|smokers?|keys?|remotes?|papers|inspector|report|recall|lease|leased|fleet|repossess\w*|council|government|rental|stock|lot|vin|odometer|kilomet\w+|kms?|colou?r|jack|tools|tow ?bar|bull ?bar|snorkel|roof ?racks?|bluetooth|gps|navigation|camera|leather|sunroof|cruise|inspections? (welcome|by)|donated|statutory|warranty|unregistered|my\d\d|qfleet|norwc|rwc|spare|vehicle|car|ute|wagon|sedan|hatch\w*)\b|(^|\s)(ال)?(سياره|عداد|مفتاح|مفتاحين|مفاتيح|دفتر|فواتير|تسجيل|سعر|مالك|لون|موديل)/;
const INFOW=W1("sell\\w*|sale|sold|owners?|owned|owner's|receipts?|invoices?|records?|recorded|books?|logbooks?|manuals?|garaged?|always|kept|regist\\w+|expires?|expiry|until|plates?|money|owing|owed|encumb\\w+|ppsr|title|negotiable|price|asking|firm|ono|slightly|time|wasters|pets?|smokefree|smokers?|keys?|remotes?|papers?|matches|signed|dated|inspector|report|valid|day|days|recall|maker|manufacturer|lease\\w*|ex|fleet|repossess\\w*|council|stock|station|return(ed)?|jack|tools|tow|towbar|bull|bullbar|snorkel|racks?|we|as|my|our|much|loved|moving|overseas|interstate|relocating|upgrading|upgraded|upgrade|family|lady|reason|come|comes|will|only|inspections?|welcome|weekends?|weekdays?|available|call|text|contact|email|phone|pickup|collect|delivery|transfer|supplied|included|provided|present|carry|card|glovebox|genuine|low|highway|city|town|month|months|weeks?|years?|last|next|first|second|third|two|three|spare|wheel|not|no|any|some|be|to|checked|every|its|life|work|been|very|great|serviced|dealer|new|statement|summit|kids|undercover|police","تويوتا|مازدا|هوندا|كورولا|مفتاحين|مفتاح|مفاتيح|دفتر|(ال)?صيانه|موجود|موجوده|فواتير|تسجيل|سعر|مالك|اول|(ال)?(سياره|عداد)|احتياطي");
/* papers and keys that cost money or a risk: they stay in the by-hand list */
const COSTS=/\bkeys?[\s:(\[-]*(x ?)?(0|1|one|single|only|none|no|missing|lost)\b|\b(only one|one|1|single|x ?1)( x)? (spare )?keys?\b|\bno (spare |second )?keys?\b(?! (issues?|problems?|faults?|damage))|\b(gone|missing|lost|stolen|owing|owed|encumb\w*|expired|unregistered|deregistered|norwc|smokers?(?! free)|smoked in)\b|(^|\s)(مفقود|ناقص|منتهي|مسروق)/;
const infoLine=t=>{const c=calm(t);if(COSTS.test(c)&&!(NEG.test(c)&&/\b(owing|owed|encumb\w*)\b/.test(c))||c.length>MAXP||SYM.test(c)||NEED.test(c)||NOF.test(c)||DONE.test(c)||MAYBE.test(c)&&!/recall|report/.test(c)||ODD.test(c.replace(/slightly negotiable/,'negotiable'))||!TOPIC.test(c))return false;
  /* "No money owing" and "no pets" are for this group. "No books" and "second key: no" cost money to put right: the user sees them in the by-hand list. */
  if((NEG.test(c)||/:\s*(no|nil|none|n)$/.test(c))&&!/\b(money|owing|finance|pets?|wasters|smokers?|encumb\w+|norwc)\b/.test(c))return false;
  const w=wordsOf(c);if(w.some(x=>isW(DEF,x)||isW(PART,x)&&!/^(keys?|spare|wheels?|مفتاح\S*|petrol|diesel|seats|doors)$/.test(x)))return false;return w.every(x=>isW(INFOW,x)||isW(FACT,x)||isW(FILL,x)||isW(NOW1,x))};
/* may a waiting line be a fault? Then it is never set aside in bulk: it names a fault word, a part without praise, a limit, a doubt, or a fault the user taught */
/* words of trouble that are not names of a fault the reader can price: they still mark a line */
const TROUBLE=/\b(pulsat\w*|sits? (low|high|down)|towed|codescleared|came back|comes? (back|on)|returns?|returned|illegal|limp|(failsafe|fail[ -]safe|safe) mode|mode on|intermittent\w*|blow(s|ing)|hang(s|ing)|drag(s|ging)?|stick(s|ing)|sticky|bind(s|ing)|spongy|lumpy|surg(es|ing)|stall(s|ing|ed)?|dies|cuts? out|wander(s|ing)?|floats?|bottoms? out|groan\w*|creak\w*|hum(s|ming)|buzz\w*|whistl\w*|rubb(s|ing)|judder\w*|wobbl\w*|shak(es|ing|y)|weep\w*|spits?|pops?|bangs?|backfir\w*|misses|hunting|flicker\w*|dim|dull|cloudy|sluggish|lazy|slow|late|early|wet|damp|soggy|mould\w*|mold\w*|smell\w*|burning|hot|cold start|tight|stiff|heavy|notchy|vague|clicks?|clicking|grabs?|grabbing|pulls?|pulling)\b|(^|\s)(بيسخن|بتسخن|بيطفي|بتطفي|بيفصل|بتفصل|بيرج|بترج|بيزيق|بتزيق|بيصفر|بتصفر|مطفي|مطفيه|واقف|واقفه)(\s|$)/;
/* more that marks a waiting line: something gone, off or out; a no beside a part; praise turned round ("not undamaged"); an odd word */
const TROUBLE2=/\b(snapp\w*|sheared|shattered|bust(ed)?|split|smear\w*|streak\w*|uneven\w*|lean(s|ing)?|lopsided|haz(e|y)|fumes|ride height|sits? (unevenly|crooked)|crooked|out of (line|square|balance)|out|off|stops?|stopped|stopping|goes off|by (it|them)sel\w+|on and off|without|under (the )?(engine|car|gearbox|vehicle|bonnet)|no \w+ left|no record|record of|no (indicators?|lights?|horn|radio|stereo|wipers?|mirrors?|blinkers?)|(radio|stereo|horn|turbo|indicators?|speakers?)\b.*\b(cold|quiet|silent|dead)|not (a |an |very |entirely |fully )?(un\w+|clean|good|tidy|perfect|straight|sound|new|original))\b/;
const sign=(t,own)=>{const c=calm(t);const f=cutForm(t);if(f&&NOV.test(calm(f[1]))&&POS.test(calm(f[0])))return true;if(TROUBLE2.test(c)||ODD.test(c)||NEG.test(c)&&wordsOf(c).some(x=>isW(PART,x))||TROUBLE.test(c)||SYM.test(c)||NEED.test(c)||NOF.test(c)||LIMIT.test(c)||MAYBE.test(c)||COSTS.test(c)||(own||[]).some(f=>(f.words||[]).some(w=>w&&c.includes(plain(w)))))return true;const w=wordsOf(c);return w.some(x=>isW(DEF,x))||w.some(x=>isW(PART,x))&&!GOOD.test(c)&&!WELL.test(c)};
/* the report a set-aside belongs to: the same text gives the same key */
const repKey=t=>{let h=2166136261;for(const ch of tidy(t).replace(/\s+/g,' ').trim())h=Math.imul(h^ch.codePointAt(0),16777619);return(h>>>0).toString(36)};
const wordsOf=t=>calm(t).replace(/\ba\/c\b/g,'ac').replace(/\blog book/g,'logbook').replace(/\bair ?(con|bags?)\b/g,(m,x)=>x==='con'?'aircon':'airbag').replace(/\bair conditioning/g,'aircon').replace(/\btest drive\b/g,'drive').replace(/\bwrit\w+[ -]?off\b/g,'writeoff').replace(/\bover heat/g,'overheat').replace(/\bstart up\b/g,'startup').replace(/\blights? (is |are )?off\b/g,'light ok').split(/[\s:;=|()\[\]"\u060c,?!\u2013\u2014\u0004]+|(?:^|\s)-+|\/|\.(?=\s|$)|\*/).filter(w=>w&&!/^['+.\-]+$/.test(w));
const bareAr=w=>/^[\u0621-\u064a]{4,}$/.test(w)?[w,w.replace(/^و/,''),w.replace(/^[وف]?[بل]?(ال|لل)/,''),w.replace(/^[وفبلك]/,'')]:[w];
const isW=(re,w)=>bareAr(w).some(x=>re.test(x));
const knownW=keep(w=>[DEF,PART,PRAISE,NOW1,FILL,FACT,CTX].some(re=>isW(re,w)));
/* is every word of this text accounted for? */
const known=t=>wordsOf(t).every(knownW);

/* ---------- one no-word and its list ---------- */
const STATE='cracked|worn|bald|broken|damaged|dented|scratched|scuffed|torn|bent|smashed|chipped|missing|loose|seized|stuck|dead|flat|faulty|noisy|leaking|leaky|slipping|knocking|whining|grinding|rusted|rusty|corroded|faded|peeling|split|perished|illuminated|inoperative|failed|failing|blown|burnt|rough|poor|low|overdue|due|fogged|hazy|misfiring|overheating|smoking|smoky|jerking|clunking|rattling|ticking|vibrating|squealing|weak|sagging|warped|stained';
const ITSOWN=uni(/\S+ (whines|knocks|rattles|jerks|shudders|vibrates|squeals|clunks|ticks|whirs|hangs|loses)\b/,/\b(is|are|has|have|was|were|needs?|requires?|requiring|needing|slips|overheats|hesitates|pulls|fails|sticks)\b/,new RegExp('\\S+ .*\\b('+STATE+'|(lights?|lamps?) on|to be \\w+)\\b( (at|on|in|when|from|to|with|badly|again|through|off|out|all|both|and|near|under|over|after|since)\\b.*| \\w+ly)?$'),/\b(1|one|single) (x )?keys?\b/,/\S+ .*(مشروخ|تالف|مكسور|ممسوح|ضعيف|متاكل|مفكوك|مضروب|مقشر|باهت|ناقص|مسدود)ه?(\s|$)|(^|\s)(ي|ت)حتاج|\S+ (فيها?|بها?) |بيسحب|بيزحلق/);
/* a part, then what is said of it */
const SHARE=new RegExp('^(.*?\\S)\\s+((?:is|are|has|have|all|both|need|needs|require|requires|requiring|to be|very|badly|'+STATE+'|nois\\w*|leaks?|issues?|faults?|problems?|damage|defects?|attention)\\b.*)$');
const WANTED=/\b(work|repairs?|attention|service|servicing|replacement|maintenance) (is |was )?(needed|required|necessary|due)$/;
const PLAINW=/\b(any|signs?|evidence|of|the|a|an|visible|obvious|known|apparent|major|minor|significant|surface|old|new|previous|damage|hail|accident|flood|water|structural|other|deep|small|large|or|and|been|in|it|s)\b/g;
/* what an item under a "no" says: does it hold a defect word, a part, a word that is not known? "Lights" count as a defect after a warning word. */
const LAMP=/\b(warning|engine|abs|air ?bags?|srs|dash(board)?|fault|management|battery|oil|coolant|dpf|transmission|gearbox|steering|esp|esc|vsc|traction|tpms|system) (warning )?(lights?|lamps?)\b|\blights? (on|illuminated|showing)\b/;
const itemOf=t=>{const w=wordsOf(t),lamp=LAMP.test(t),work=WANTED.test(t),def=w.some(x=>isW(DEF,x))||lamp||work,part=w.some(x=>isW(PART,x)&&!isW(DEF,x));return{t,def,part,lamp,odd:w.some(x=>!isW(DEF,x)&&!isW(PART,x)&&!isW(FILL,x)&&!(isW(NOW1,x)&&/^(any|اي|من)$/.test(x))&&!/^(hot|cold|running|driving|started|start|starting|shifts?|cruise|reverse)$/.test(x))||/\b(start|starting|reverse)\b/.test(t)&&!/\b(on|at|from|when|in) (cold |hot )?(start|starting|reverse)\b/.test(t)||/\blights?|lamps?\b/.test(t)&&!lamp,
  /* a defect word that parts can share: "engine or gearbox noise", "damage to bonnet or roof" */
  end:/\b(nois\w*|issues?|leaks?|leaking|faults?|lights?|problems?|damage|defects?|concerns?|troubles?|wear|play|movement|vibrations?|warnings?|repairs?|codes?|smells?|(needed|required|due|necessary))$/.test(t),from:/(nois\w*|issues?|leaks?|leaking|faults?|problems?|damage|defects?|concerns?|wear|play|movement|vibrations?|cracks?|dents?|scratches|rust|smells?|repairs?|codes?)( (\w+ed|found|seen|visible|evident|or \w+))? (from|in|on|to|with|at|around|under|of)\b|(صوت|اصوات|تسريب|تهريب|مشاكل|مشكله|عطل|اعطال|عيوب|ضرر|اضرار|صدا|خدوش|خبطات|شروخ) ?(في|من|على)?/.test(t)}};
const blank=t=>t.replace(new RegExp(NOF.source,'g'),m=>'\u0004'.repeat(m.length));
const CONJ=/\s+(or|and|nor|&|او|ولا)\s+|\s+(و)(?=[\u0621-\u064a]{3})|\s*\/\s*/;
/* "No rust gearbox slipping", "No rust work needed on clutch": two statements with nothing between them */
const twoFaults=t=>{const w=/ with (.*)$/.exec(t);if(w&&wordsOf(w[1]).some(x=>isW(DEF,x)))return true;const W0=wordsOf(t),q=W0.findIndex((x,i)=>i&&new RegExp('^('+STATE+')$').test(x)&&W0[i+1]&&isW(PART,W0[i+1]));if(q>0&&W0.slice(0,q).some(x=>isW(DEF,x)))return true;const k=wordsOf(t).map(x=>isW(DEF,x)?'d':/^(work|repairs?|attention|needed|required|due)$/.test(x)?'w':isW(PART,x)?'p':'').join('');return/d+p+[dw]/.test(k)&&!/^d+p+d$/.test(k)||/^d+p+d$/.test(k)&&!/ (from|in|on|with|at|around|under|of|to) /.test(t)||/dw|w.*d/.test(k)||/w+p/.test(k)};
/* pieces: the parts between commas; the first one holds the no-word, the others hold none.
   Gives {out:[[text,result],...], ask:true when the line must go to the user}. */
function noUnit(pieces,own,line){
  const c0=calm(pieces[0]),out=[],glue=/[\u0621-\u064a]/.test(c0)?'، ':', ',whole=line||pieces.join(glue),ASK={out:[],ask:true};
  const b0=blank(c0),miss=NOF.test(c0)&&at(NEG,b0)<0,p=miss?at(NOF,c0):at(NEG,b0),all=/\b(neither|none of)\b/.test(c0);if(p<0)return ASK;
  if(MAYBE.test(calm(whole))&&!miss)return ASK;
  const head=c0.slice(0,p).trim();let ask=false;
  if(head&&(SYM.test(head)||NEED.test(head)||DONE.test(head))){const j=judge(head,own);if(j.k==='fault'||j.k==='done')out.push([j.k==='done'?head:whole,j]);else ask=true}
  const items=[];
  pieces.forEach((x,i)=>{let t=i?calm(x):miss?c0.slice(p):c0.slice(p).replace(NEG,' ').trim().replace(/^((يوجد|توجد|موجوده?|اي|من|any|of|have|has|been) )+/,''),join=i?',':'';if(i&&/^(or|and|nor|&|with|او|ولا) /.test(t)){join=/^(and|&|with)/.test(t)?'and':'or';t=t.replace(/^\S+ /,'')}
    if(i&&(ITSOWN.test(t.split(CONJ)[0])||GOOD.test(t)||DONE.test(t)&&!WANTED.test(t))){items.push([join,t,x,i]);return}
    let rest=t,first=join;for(;;){const m=CONJ.exec(rest);if(!m){items.push([first,rest.trim(),'',i]);break}items.push([first,rest.slice(0,m.index).trim(),'',i]);rest=rest.slice(m.index+m[0].length);const w=m[0].trim();first=/^(or|nor|او|ولا|\/)$/.test(w)?'or':'and'}});
  const list=items.filter(x=>x[1]);if(!list.length)return{out,ask:true};
  const mine=(x,i)=>i>0&&!WANTED.test(x[1])&&(ITSOWN.test(x[1])||GOOD.test(x[1])||DONE.test(x[1])||NEWP.test(x[1])&&!SYM.test(x[1]));
  let end=list.findIndex((x,i)=>mine(x,i));if(all||end<0)end=list.length;
  const cov=list.slice(0,end),free=list.slice(end),n=cov.length;
  /* "No rust or front bumper cracked", "No tyres worn, brakes worn": what the no covers is not clear */
  if(free.length&&(free[0][0]==='or'||!miss&&ITSOWN.test(cov[0][1])))return{out,ask:true};
  for(const x of free){const j=judge(x[2]||x[1],own);if(j.k==='fault'||j.k==='done')out.push([x[2]||x[1],j]);else if(j.k==='left')ask=true}
  if(cov.some(x=>DONE.test(x[1])&&!WANTED.test(x[1])))return{out,ask:true};
  if(miss){
    /* "No battery, brake or clutch noise": is the battery missing, or quiet? */
    if(cov.slice(1).some(x=>!NOF.test('no '+x[1])))return{out,ask:true};
    /* "No service history or spare key": each one is missing. Words after it that are not known ("no air con movement"): the user. */
    for(const x of cov){const t=x===cov[0]?x[1]:'no '+x[1],m=NOF.exec(t);if(!m||t.slice(m.index+m[0].length).split(/\s+/).some(w=>w&&(isW(DEF,w)||!knownW(w)||/^needed|required$/.test(w)))){ask=true;continue}
      const h=match(t,own).filter(f=>f.id!=='other');if(h.length)out.push([whole,res('fault',h)]);else ask=true}
    return{out,ask}}
  const I=cov.map(x=>itemOf(x[1]));
  if(I.some(x=>x.odd||twoFaults(x.t))||!I.some(x=>x.def))return{out,ask:true};
  /* "No rust or worn brakes" */
  if(!all)for(let i=1;i<n;i++)if(new RegExp('^('+STATE+') ').test(cov[i][1])&&!new RegExp('^('+STATE+')\\b').test(cov[0][1]))return{out,ask:true};
  /* a part without a defect of its own needs one to share: at the end of the list, or before it with "from", "in", "on" */
  const lastDef=I.reduce((a,x,i)=>x.def?i:a,-1);
  for(let i=0;i<n;i++)if(!I[i].def){const next=I.slice(i+1).find(x=>x.def),before=I.slice(0,i).reverse().find(x=>x.def);if(!(next&&next.part&&next.end||next&&/^\S+$/.test(next.t)&&false||before&&before.part&&before.from||all))return{out,ask:true}}
  if(!all)for(let i=1;i<n;i++){const or=cov.slice(i).some(x=>x[0]==='or');if(cov[i][1].split(' ').length>6)return{out,ask:true};
    /* "No rust, minor scratches on door" */
    if(!or&&(/^(an?|one|two|three|some|few|several|minor|small|slight|light|heavy|big|large|deep|\d+)\b|(^|\s)(في|على)(\s|$)|بسيط/.test(cov[i][1])||I[i].def&&/\b(on|in|at|to|under|near|around)\b/.test(cov[i][1])))return{out,ask:true};
    /* "No rust, engine noise" is not clear. "No engine noise, gearbox noise or rust" is, and so is "No engine, gearbox, diff noise". */
    if(I[i].def&&I[i].part&&!or&&I[i-1].def)return{out,ask:true}}
  if(/^\S+ .*\b(some|minor|slight|few|several)\b/.test(cov[0][1])&&!/^(visible|obvious|signs?|major|evidence) /.test(cov[0][1]))return{out,ask:true};
  const k=free.length?free[0][3]:0,said=k?pieces.slice(0,k).join(glue):free.length?'':whole;
  if(LIMIT.test(calm(said||c0)))ask=true;else if(said&&!out.some(x=>x[0]===said))out.push([said,res('fine')]);
  return{out,ask}}
const FORM=/^([^:=|]{2,80}?)\s*(?:[:=|]|\.{3,}|\s[-\u2013\u2014](?=\s|$))\s*(.*)$/;
const cutForm=s=>{const m=FORM.exec(s);if(m&&!/\d$/.test(m[1])||m&&!/^\d/.test(m[2]))return[m[1].trim(),m[2].trim()];const e=NOEND.exec(calm(s));return e&&!NEG.test(e[1])&&!NOF.test(calm(s))?[e[1],e[2]]:null};
/* text -> { hits:[{f,n,txt[]}], left:[to place by hand], done:[work already done], fine:[no fault], info:[not about the condition], cut, lines } */
function read(text,own){
  let s=tidy(text).replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ');let cut=s.length>MAXC;if(cut)s=s.slice(0,MAXC);
  /* cells of a table: "Hail | No". Two cells are a label and its answer. In a longer row a cell counts only with an answer beside it. */
  s=s.split('\n').map(row=>{if(!/\t| {3,}|\|/.test(row.trim()))return row;const c=row.split(/\t+| {3,}|\|/).map(x=>x.trim()).filter(Boolean);if(c.length<2)return row;if(c.length===2&&!/:/.test(c[0]))return c[0].length>80?c.join('. '):c[0]+': '+c[1];
    const o=[];for(let i=0;i<c.length;i++){const b=calm((c[i+1]||'').slice(0,60)),a=calm(c[i].slice(0,60)),v=x=>NOV.test(x)||OKV.test(x)||/^(yes|y|نعم)$/.test(x);if(/:/.test(c[i]))o.push(c[i]);else if(b&&v(b)&&!v(a)){o.push(c[i]+': '+c[i+1]);i++}else o.push('\u0002'+c[i])}return o.join('\n')}).join('\n')
    .replace(/[?؟]\s*(?=(yes|no|none|nil|n\/a|ok|y|n|نعم|لا)\b|(?:نعم|لا)(?:\s|$))/gi,': ')
    .replace(/([^\s.:;,\n])\.\s+(no|none|nil|n\/a)(?=\s*(?:[.;\n]|$))/gi,'$1: $2');
  /* several answers on one line: "Hail: N Rust: Y", "Rust: No / Hail: No", "Rust No Hail No" */
  s=s.replace(/(:\s*(?:yes|no|none|nil|n\/a|y|n|ok|good))(?:\s*\/\s*|[ ]+)(?=[a-z][^:.,;\n]{1,40}:)/gi,'$1. ')
    .split('\n').map(row=>{const w=row.trim().split(/\s+/),A=/^(yes|no|none|nil|n\/a)$/i;if(w.length>60||w.length<4||/[:.,;]/.test(row)||A.test(w[0])||!A.test(w[w.length-1]))return row;const o=[];let k=[];for(const x of w){if(!A.test(x)){k.push(x);continue}if(!k.length||k.length>4)return row;o.push(k.join(' ')+': '+x);k=[]}return o.length>1?o.join('. '):row}).join('\n')
    .replace(/^(\s*)(?:none|nil|no|not)(?: (?:sighted|found|seen|noted|observed|reported|present|evident|visible))?\s*:\s*(?=\S)/gim,'$1No ');
  /* a table that was pasted one cell to a line: "Hail", then "No" */
  const L0=s.split('\n');for(let i=0;i+1<L0.length;i++){const a=L0[i].trim(),b=calm(L0[i+1].slice(0,60));if(a&&b&&!/[:.;,]/.test(a)&&(NOV.test(b)||/^(yes|نعم)$/.test(b)||OKV.test(b))){L0[i]=a.split(/\s+/).length<=5?a+': '+L0[i+1].trim():'\u0002'+a;L0[i+1]=''}}
  const hits=new Map(),left=[],fine=[],done=[],info=[],seen=new Set();let lines=0,sect='';
  const once=x=>{const k=plain(x);if(seen.has(k))return false;seen.add(k);return true};
  const put=(f,txt)=>{const n=count(calm(txt),f),h=hits.get(f.id);if(h){if(f.per)h.n=Math.min(99,h.n+n);if(h.txt.length<12)h.txt.push(txt)}else hits.set(f.id,{f:f.id,n,txt:[txt]})};
  const file=(x,r)=>{x=x.slice(0,MAXP);if(!once(x))return;if(r.k==='fault')r.hits.forEach(f=>put(f,x));else(r.k==='done'?done:r.k==='fine'?fine:left).push(x)};
  scan:for(const row of L0){
    if(!row.trim()){if(!row)sect=sect==='keep'?sect:'';continue}
    const unsure=row[0]==='\u0002';
    for(const part of row.replace('\u0002','').split(/[;•▪●|؛]|[.](?=\s|$)|[!?؟]/)){
      const whole=part.replace(/\s+/g,' ').replace(/^[\s\-\u2013\u2014*·,]+/,'').replace(/[\s,]+$/,'').trim();if(!/[a-z\u0621-\u064a]{2}/i.test(whole))continue;
      if(++lines>MAXL){cut=true;break scan}
      if(whole.length>4000){cut=true;file(whole,res('left'));continue}
      if(unsure){file(whole,res('left'));continue}
      if(!sect&&infoLine(whole)){if(once(whole))info.push(whole);continue}
      /* a heading: it says what the lines under it are */
      if(/:$/.test(whole)){const h=calm(whole.slice(0,-1));if(LISTDONE.test(h))sect='done';else if(LISTFINE.test(h))sect='fine';else if(LISTBAD.test(h)||LISTLAMP.test(h))sect='bad';else sect='';file(whole,(sect||HEAD.test(h))&&known(whole)?res('fine'):res('left'));continue}
      const parts=[],seps=[];let rest=whole;const SP=/(?:\s*[,،])?\s+(?:and |yet )?(?:but|except(?: for)?|apart from|other than|excluding|however|although|though|now|still|لكن|ولكن|ما عدا|إلا|الا|باستثناء|الان|الآن)[,\s]+|,(?!\d{3}\b)\s*|،\s*/i,
        /* a dash ends a statement: "No rust or hail - worn brakes". A dash before an answer ("Rust - none") belongs to a form. */
        DASH=/\s+[-\u2013\u2014]+\s+|\u2014/,answer=y=>{const c=calm(y);return NOV.test(c)||OKV.test(c)||YESV.test(c)||/^(on|n\/a)$/.test(c)},says=y=>{const c=calm(y);return NEG.test(c)||SYM.test(c)||GOOD.test(c)||DONE.test(c)};
      for(;;){let m=SP.exec(rest);const d=DASH.exec(rest);if(d&&(!m||d.index<m.index)&&says(rest.slice(0,d.index))&&!answer(rest.slice(d.index+d[0].length).split(/[,،]/)[0]))m=d;if(!m){parts.push(rest);break}parts.push(rest.slice(0,m.index));seps.push(m[0]);rest=rest.slice(m.index+m[0].length)}
      let p=[],brk=[],exc=[];/* "nor" goes on with a list, it does not begin one */
      const hasNo=y=>at(NEG,blank(calm(y)).replace(/\bnor\b|(^|\s)ولا(?=\s)/g,' or '))>=0;
      parts.forEach((x,i)=>{const add=(y,b,e)=>{y=y.trim();if(y.length>1||/^\d$/.test(y)){p.push(y);brk.push(b);exc.push(e)}};const c=calm(x),b=i>0&&!/[,،]/.test(seps[i-1]),e=b&&/except|apart|other|exclud|ما عدا|إلا|الا(?!ن)|باستثناء/i.test(seps[i-1]);
        /* "Previous hail damage, repaired" */
        if(i&&!b&&p.length&&!hasNo(p[p.length-1])&&!cutForm(p[p.length-1])&&DONE.test(c)&&!c.replace(DONE,' ').replace(/\b(now|since|all|recently|fully|professionally|\d+|in|at|km|last|year)\b/g,' ').trim()){p[p.length-1]+=', '+x.trim();return}
        /* "tyres good and brakes worn", "good condition with a small dent" */
        const two=/\s+(?:and|with|و(?=[\u0621-\u064a]))\s*/i;if(GOOD.test(c.replace(new RegExp(NOF.source,'g'),' '))&&SYM.test(c)&&two.test(x)&&!cutForm(x)&&!hasNo(x))x.split(two).forEach((y,j)=>add(y,b||j>0,e));else{
          /* a second no-word starts a statement of its own: "No oil leaks and no reverse gear", "No engine noise and does not start" */
          let y=x,b1=b,e1=e;for(;;){let at0=-1,len=0,from=0;for(;;){const m=/\s*(?:[,،]\s*)?\s(?:and|or|nor|with|&)\s+|\s*\/\s*|\s(?=ولا (?:ي|ت)\S)|\sو(?=(?:لا|لم|ليس|بدون|غير|مفيش)\s)|\s(?:او|أو)\s+/i.exec(y.slice(from));if(!m)break;const i0=from+m.index,rest=y.slice(i0+m[0].length),nx=rest.split(/\s(?:and|or|nor|with|&|أو|او)\s|\s*\/\s*/i)[0],c1=calm(nx);if(i0>1&&(hasNo(nx)||NOF.test(c1))&&!/\b(neither|none of)\b/i.test(y.slice(0,i0))){at0=i0;len=m[0].length;break}from=i0+Math.max(1,m[0].length)}
            if(at0<0){add(y,b1,e1);break}add(y.slice(0,at0),b1,e1);y=y.slice(at0+len);b1=false;e1=false}}});
      if(!p.length)continue;
      /* the user always gets the whole line, never a piece that has lost its "no" */
      const ask=()=>{if(once('\u0003'+whole))left.push(whole.slice(0,MAXP))};
      const first=cutForm(p[0]),lab=first?calm(first[0]):'',listLab=first&&(LISTDONE.test(lab)||LISTFINE.test(lab)||LISTBAD.test(lab)||LISTLAMP.test(lab));
      const last=p.length-1,out=[],set=[];
      if(!(listLab&&!NOV.test(calm(first[1]))&&!hasNo(first[0]))){
        for(let i=0;i<=last;i++){
          const f=cutForm(p[i]),pure=f&&(NOV.test(calm(f[1]))||calm(f[1])===''),c=calm(p[i]);
          /* "No damage noted: mirror, air con" */
          const lead=f&&!pure&&hasNo(f[0]),no=!pure&&(hasNo(p[i])||/\bno /.test(c)&&NOF.test(c));let e=i+1;
          if(no||pure&&NOV.test(calm(f[1])))while(e<=last&&!brk[e]&&!cutForm(p[e])&&!hasNo(p[e])&&!NOF.test(calm(p[e])))e++;
          const bad=!!exc[e]&&e<=last&&(no||pure)&&!ITSOWN.test(calm(p[e]));
          if(pure&&e>i+1){ /* "Rust: no, hail" */
            for(let j=i+1;j<e;j++){const q=calm(p[j]);if(!/^(see|refer)\b/.test(q)&&!ITSOWN.test(q)&&!GOOD.test(q)&&!DONE.test(q)&&(SYM.test(q)||named(q,own).length)){ask();for(let k=i;k<e;k++)out[k]=res('skip');break}}}
          else if(no){/* "Rust: no damage": the label is what is asked, not a statement of its own */
            const asked=f&&!lead&&at(NEG,calm(f[1]))===0;
            const u=noUnit(p.slice(i,e).map((x,j)=>j||!f?x:asked?f[1]:lead?f[0]+' in '+f[1]:f[0]+' '+f[1]),own,i===0&&e>last?whole:asked?p.slice(i,e).join(', '):'');
            if(u.ask||bad)ask();if(!bad)u.out.forEach(z=>set.push(z));for(let j=i;j<e;j++)out[j]=res('skip')}
          /* "No damage except the left door": the user decides */
          if(bad){ask();for(let j=i;j<=e;j++)out[j]=res('skip')}
          i=Math.max(i,e-1)}}
      p.forEach((x,i)=>{if(out[i])return;out[i]=(()=>{const c=cutForm(x);if(c)return form(c[0],c[1],own);
        /* "Features: ABS, airbags" and "Faults: tyres, brakes": the label counts for every item */
        if(i&&listLab&&!brk[i])return form(first[0],x,own);
        const j=last&&HEAD.test(calm(x))?res('left'):judge(x,own);if(!sect)return j;const c0=calm(x),sg=SYM.test(c0)||NEED.test(c0)||NOF.test(c0);
        return sect==='bad'?(j.k==='left'&&!MAYBE.test(c0)?fault(named(x,own)):j):j.k==='fault'?res('left'):j.k==='left'&&!sg?res(sect):j})()});
      /* "Engine, gearbox and diff noisy": what is said at the end is said of every part. A part that gives no fault this way: the user. */
      {const sub=p[last].split(/\s+(?:and|&)\s+|\s(?:و(?=[\u0621-\u064a]{3}))/i),m=SHARE.exec(calm(sub[sub.length-1])),its=[...p.slice(0,last),...sub.slice(0,-1)],plainPart=x=>{const c=calm(x);return c.split(' ').length<=3&&!SYM.test(c)&&!NEED.test(c)&&!NEG.test(c)&&!GOOD.test(c)&&!DONE.test(c)&&!MAYBE.test(c)&&!NOF.test(c)&&!cutForm(x)};
        if(m&&sub.length>1&&!cutForm(p[last])&&!brk.slice(1).some(Boolean)&&!out.some(x=>x.k==='skip')&&its.every(plainPart)&&plainPart(m[1])){const H=new Set();let miss=0;for(const x of[...its,m[1]]){let h=match(x+' '+m[2],own).filter(f=>f.id!=='other');if(h.length)h.forEach(f=>H.add(f));else miss++}
          if(H.size){set.push([whole,res('fault',[...H])]);if(miss)ask();out.forEach((x,i)=>{out[i]=res('skip')})}}}
      /* "Windows work except rear left": the praise has a limit */
      for(let i=1;i<=last;i++)if(exc[i]&&out[i-1].k==='fine'){ask();out[i-1]=res('skip');if(!ITSOWN.test(calm(p[i])))out[i]=res('skip')}
      const lc=cutForm(p[last]);
      /* "Rust, hail: none": does the answer cover both? The user decides. */
      if(last&&lc&&NOV.test(calm(lc[1])))for(let i=0;i<last;i++)if(out[i].k==='fault'&&!cutForm(p[i])&&!NEED.test(calm(p[i]))&&!ITSOWN.test(calm(p[i])))out[i]=res('left');
      /* "tyres, brakes and battery need replacing": what is said last counts for the parts named before it */
      for(let i=last-1;i>=0;i--)if(out[i].k==='left'&&!brk[i+1]&&!cutForm(p[i])&&p[i].split(' ').length<=3&&named(p[i],own).length&&!SYM.test(calm(p[i]))&&!NEED.test(calm(p[i]))&&!MAYBE.test(calm(p[i]))&&/\b(and|&)\b|\s&\s|\sو/.test(p[last])&&out[i+1].k!=='skip')out[i]=out[i+1].k==='fault'?fault(named(p[i],own)):res(out[i+1].k);
      /* "Engine replaced 2022, now knocking": the engine is what knocks */
      for(let i=1;i<=last;i++){const c=calm(p[i]);if((out[i].k==='left'||out[i].k==='fault'&&out[i].hits.every(f=>f.id==='other'))&&(SYM.test(c)||NEED.test(c))&&!NEG.test(c)&&!MAYBE.test(c)&&!GOOD.test(c)&&!cutForm(p[i])&&!named(p[i],own).length&&!NEG.test(calm(p[i-1]))){const sub=calm(p[i-1]).replace(new RegExp(DONE.source,'g'),' ').replace(new RegExp(GOOD.source,'g'),' ').replace(/\b(\d[\d,.]*( ?km)?|new|last|year|recently|at|in)\b/g,' ').replace(/\s+/g,' ').trim(),h=sub?match(sub+' '+c,own).filter(f=>f.id!=='other'):[];if(h.length){out[i]=res('fault',h);p[i]=whole}}}
      p.forEach((x,i)=>{if(out[i].k!=='skip')set.push([x,out[i]])});
      /* THE GATE. Every verdict of every line goes through here and nowhere else: nothing is "no fault" with a word in it that is not known, or with a limit */
      const open=x=>!known(x)||LIMIT.test(calm(x))&&!INFO.test(calm(x))||/[(\[]/.test(x)&&NEG.test(calm(x))||COSTS.test(calm(x))&&!(NEG.test(calm(x))&&/\b(owing|owed|encumb\w*)\b/.test(calm(x)));
      /* two things missing in one line ("No service history or spare key") are filed together: the same words are filed once only */
      for(let i=set.length-1;i>0;i--){const j=set.findIndex(z=>z[0]===set[i][0]&&z[1].k===set[i][1].k);if(j<i){set[j]=[set[j][0],res(set[j][1].k,[...new Set([...set[j][1].hits,...set[i][1].hits])])];set.splice(i,1)}}
      set.forEach(([x,q])=>{if(q.k==='left'||q.k==='fine'&&open(x))ask();else file(x,q)})}}
  return{hits:[...hits.values()],left,done,fine,info,cut,lines}}

/* ---------- the calculator ---------- */
let uid=0;const newId=()=>'l'+Date.now().toString(36)+(uid++).toString(36)+Math.random().toString(36).slice(2,5);
function line(fid,o={}){return{id:newId(),f:fid,n:o.n||1,nt:null,txt:o.txt||[],vg:null,h:null,parts:null,qt:null,g:o.g||null}}
/* lines from the condition report that is already in the auction list (a.fx, a.com) */
function seed(a,own){
  const out=[];if(!a)return out;const it=a.fx&&Array.isArray(a.fx.it)?a.fx.it:[];
  it.forEach(([cd,n,lo,hi,m])=>{if(!FROM[cd])return;out.push(line(FROM[cd],{n,g:m==='r'?{lo,hi,n}:m==='f'?{lo,hi,n,o:1}:null}))});
  const r=read(a.com,own),have=new Set(out.map(x=>x.f)),body=it.length>0;let added=0;
  r.hits.forEach(h=>{if(h.f==='other')return;if(have.has(h.f)){const x=out.find(z=>z.f===h.f);x.txt=h.txt;return}if(body&&h.f==='hail'&&(have.has('pdrq')||have.has('pdr')))return;out.push(line(h.f,h));added++});
  if(!added&&it.some(x=>x[0]==='nq'))out.push(line('other',{txt:a.com?[a.com]:[]}));
  return out}
/* puts what the reader found into the list. A line already there keeps every price and is not counted twice. */
function merge(lines,hits){
  let added=0;hits.forEach(h=>{const x=lines.find(z=>z.f===h.f);if(!x){lines.push(line(h.f,h));added++;return}
    const more=h.txt.filter(t=>!x.txt.some(u=>plain(u)===plain(t)));if(!more.length)return;const was=x.txt.length;x.txt=x.txt.concat(more).slice(0,20);const f=BY[h.f];
    /* counted faults grow only when the earlier count came from typed or pasted text, never on top of the list's own count */
    if(f&&f.per&&was&&!x.g)x.n=Math.min(99,x.n+more.reduce((s,t)=>s+count(plain(t),f),0))});return added}
/* how many: the number typed, or the number counted in the report */
const cnt=l=>l.nt||l.n||1;
const modelKey=(mk,md)=>{const R=window.BELYA_PRICES&&window.BELYA_PRICES.RP;if(!R)return'';const k=norm(mk)+norm(md);return Object.keys(R).find(x=>norm(R[x][0])===k)||''};
const EVOK=new Set(['tyres','glass','bulb','align','brake','bat']);
/* the built-in price for one line, parts and work together: {lo,hi,open,src,gen,rep} or null */
function guide(l,f,car){
  const n=cnt(l);if(l.g){const k=n/(l.g.n||1);return{lo:l.g.lo*k,hi:l.g.hi*k,open:!!l.g.o,rep:true}}
  const g=f&&f.g;if(!g)return null;if(g.fix)return{lo:g.fix[0]*n,hi:g.fix[1]*n,open:!!g.open,body:true};
  const P=window.BELYA_PRICES;if(!g.ids||!P)return null;
  const ev=car.f==='E',c={model:modelKey(car.mk,car.md),eng:ev?'e':'',gear:car.g==='M'?'m':car.cvt?'c':'a'};
  const p=g.ids.filter(i=>!ev||EVOK.has(i)).map(i=>P.price(c,i)).filter(x=>x&&!x.q);if(!p.length)return null;
  const k=(f.per?n:1)/(g.each||1);const src=[];p.forEach(x=>{if(x.src&&!src.some(z=>z[0]===x.src[0]))src.push(x.src)});return{lo:Math.min(...p.map(x=>x.lo))*k,hi:Math.max(...p.map(x=>x.hi))*k*(g.x||1),open:!!g.open,gen:p.some(x=>x.gen)||!c.model,src}}
const isVague=(l,f)=>l.vg===null||l.vg===undefined?!!(f&&f.v):!!l.vg;
/* THE RULE FOR EVERY BOX: an empty box, or one that cannot be read, counts as not typed. Then the guide figure is used and shown in the box;
   where there is no guide figure, the box says "not typed" and nothing is taken from it. A typed 0 is a real 0. */
const hoursGuide=(l,f)=>{const n=f&&f.per?cnt(l):1,h=f?f.h:[1,4];return[h[0]*n,h[1]*n]};
const hours=(l,f)=>{const g=hoursGuide(l,f),t=l.h||[null,null],h=[t[0]??g[0],t[1]??g[1]];return[Math.min(...h),Math.max(...h)]};
/* q: how many, typed (null = not typed); b: how many the guide says for one fault */
const rawParts=(l,f)=>l.parts||((f&&f.parts)||[]).map(([en,ar,q])=>({en,ar,q:null,b:q,nw:null,wr:null}));
const partGuide=(p,l,f)=>(p.b||1)*(f&&f.per?cnt(l):1);
const partsOf=(l,f)=>rawParts(l,f).map(p=>({...p,q:p.q??partGuide(p,l,f)}));
/* one line. st: typed (your prices), guide (built-in price), part (only some prices known), none (no price at all) */
function cost(l,f,car,rate,mode){
  const P=partsOf(l,f).filter(p=>p.q>0),[h0,h1]=hours(l,f),vg=isVague(l,f),g=guide(l,f,car);let sum=0,miss=0,useNew=0,any=false;
  P.forEach(p=>{let v=p.nw;if(mode==='wr'){if(p.wr!==null)v=p.wr;else if(p.nw!==null)useNew++}if(v===null)miss++;else{sum+=v*p.q;any=true}});
  const lab=l.qt!==null?[l.qt,l.qt]:rate!==null&&rate!==undefined?[h0*rate,h1*rate]:null;
  if(!miss&&lab){let lo=sum+lab[0],hi=sum+lab[1],open=false;if(vg){if(g){hi=Math.max(hi,g.hi);open=g.open}else open=true}return{lo,hi,open,st:'typed',vg,useNew}}
  const base=sum+(l.qt!==null?l.qt:0);if(l.qt!==null)any=true;
  if(g)return{lo:Math.max(g.lo,base),hi:Math.max(g.hi,base),open:g.open,st:'guide',vg,useNew,any};
  return{lo:base,hi:base,open:true,st:any?'part':'none',vg,useNew}}
function total(lines,own,car,rate,mode){
  const t={lo:0,hi:0,open:false,typed:0,guide:0,part:0,none:0,vague:0,useNew:0,used:0,n:lines.length};
  lines.forEach(l=>{const c=cost(l,find(l.f,own),car,rate,mode);t.lo+=c.lo;t.hi+=c.hi;t.open=t.open||c.open;t[c.st]++;if(c.vg)t.vague++;t.useNew+=c.useNew;t.used+=partsOf(l,find(l.f,own)).filter(p=>p.q>0&&p.wr!==null).length});
  t.lo=Math.round(t.lo);t.hi=Math.round(t.hi);return t}

/* ---------- when an auction ends (Brisbane time, UTC+10, no daylight saving) ---------- */
const DAY=864e5,TZ=10*36e5;
const bneDay=ms=>Math.floor((ms+TZ)/DAY)*DAY-TZ;           /* midnight in Brisbane at the start of that day */
/* "2026-12-27T18:00" typed or stored without a zone is Brisbane time */
const parseBne=s=>{const m=/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?$/.exec(s||'');if(!m)return null;const t=Date.UTC(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)),d=new Date(t);return d.getUTCMonth()===m[2]-1&&d.getUTCDate()===+m[3]?t-TZ:null};
/* what the list says about a car. kind: end (closing time known), live (a live sale on a known day), start (only the opening is known), none
   end = the moment from which the car counts as ended, or null when the list does not say */
function when(a,W,typed){
  const y=parseBne(typed);if(y!==null)return{kind:'end',at:y,end:y,typed:true};
  if(!a||!W)return{kind:'none',at:null,end:null};
  if(a.src==='pk'){const m=/^(\d\d)\/(\d\d)$/.exec(a.st||''),r=parseBne(W.read);if(!m||r===null)return{kind:'none',at:null,end:null};
    /* the list gives day and month only: take the year that puts the date nearest to the day the list was read */
    const y0=+W.read.slice(0,4),c=[y0-1,y0,y0+1].map(q=>parseBne(q+'-'+m[2]+'-'+m[1])).filter(x=>x!==null).sort((p,q)=>Math.abs(p-r)-Math.abs(q-r));return c.length?{kind:'start',at:c[0],end:null,day:true}:{kind:'none',at:null,end:null}}
  const w=W[a.src]&&W[a.src][a.st];if(!w)return{kind:'none',at:null,end:null};
  if(w.end){const t=parseBne(w.end);return{kind:'end',at:t,end:t}}
  if(w.live){const t=parseBne(w.live);return{kind:'live',at:t,end:t===null?null:bneDay(t)+DAY}}
  if(w.start)return{kind:'start',at:parseBne(w.start),end:null,about:!!w.about};
  return{kind:'none',at:null,end:null}}
const ended=(w,now)=>w.end!==null&&now>=w.end;
const started=(w,now)=>w.at!==null&&w.kind!=='end'&&now>=w.at&&!ended(w,now);

/* ---------- what the user keeps, in the browser's own storage ---------- */
const KEY='ccrepair',ST=['watch','quote','bid','bought','lost'],SRC=['mh','pk','gr'],KEEP=7*DAY;
const str=(v,n)=>typeof v==='string'?tidy(v).slice(0,n):'',fin=(v,a,b)=>typeof v==='number'&&isFinite(v)&&v>=a&&v<=b?v:null,arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const okId=v=>typeof v==='string'&&/^[\w-]{1,60}$/.test(v)&&!/^(__proto__|constructor|prototype)$/.test(v);
const cleanFx=x=>{x=obj(x);const it=arr(x.it).filter(i=>Array.isArray(i)&&okId(i[0])&&fin(i[1],0,999)!==null&&fin(i[2],0,1e6)!==null&&fin(i[3],0,1e6)!==null).slice(0,40).map(i=>[i[0],i[1],i[2],i[3],str(i[4],1)]);return it.length||x.it?{lo:fin(x.lo,0,1e6)||0,hi:fin(x.hi,0,1e6)||0,o:x.o?1:0,it,k:str(x.k,2),sk:str(x.sk,9),sd:str(x.sd,4)}:null};
const cleanCar=a=>{a=obj(a);if(!SRC.includes(a.src)||!okId(a.id)||fin(a.y,1950,2100)===null||!str(a.mk,40)||!str(a.md,40))return null;
  return{src:a.src,id:a.id,y:a.y,mk:str(a.mk,40),md:str(a.md,40),b:str(a.b,60),km:fin(a.km,0,5e6)||0,g:a.g==='M'?'M':'A',cvt:a.cvt?1:0,f:/^[PDHE]$/.test(a.f)?a.f:'P',p:fin(a.p,0,1e6)||0,fee:str(a.fee,2),gr:str(a.gr,3),st:str(a.st,8),com:str(a.com,400),ty:/^(small|suv|ute|van)$/.test(a.ty)?a.ty:'small',loc:str(a.loc,60),fx:cleanFx(a.fx)}};
const cleanPart=p=>{p=obj(p);return{en:str(p.en,80),ar:str(p.ar,80),q:fin(p.q,0,99),b:fin(p.b,1,99)||1,nw:fin(p.nw,0,1e6),wr:fin(p.wr,0,1e6)}};
const cleanLine=l=>{l=obj(l);if(!okId(l.f))return null;const g=obj(l.g),h=arr(l.h);
  return{id:okId(l.id)?l.id:newId(),f:l.f,n:Math.round(fin(l.n,1,99)||1),nt:fin(l.nt,1,99)?Math.round(l.nt):null,txt:arr(l.txt).map(t=>str(t,300)).filter(Boolean).slice(0,20),vg:typeof l.vg==='boolean'?l.vg:null,h:h.length===2&&h.some(x=>fin(x,0,500)!==null)?[fin(h[0],0,500),fin(h[1],0,500)]:null,parts:Array.isArray(l.parts)?l.parts.slice(0,20).map(cleanPart):null,qt:fin(l.qt,0,1e6),g:fin(g.lo,0,1e6)!==null&&fin(g.hi,0,1e6)!==null?{lo:g.lo,hi:g.hi,n:fin(g.n,1,999)||1,o:g.o?1:0}:null}};
const cleanFav=r=>{r=obj(r);const a=cleanCar(r.a);if(!a)return null;
  return{a,t:fin(r.t,0,1e14)||0,st:ST.includes(r.st)?r.st:'watch',note:str(r.note,4000),end:parseBne(r.end)!==null?r.end:'',keep:!!r.keep,seen:fin(r.seen,0,1e14),gone:!!r.gone,over:!!r.over,rate:fin(r.rate,0,2000),mech:okId(r.mech)?r.mech:'',rep:str(r.rep,MAXC),left:arr(r.left).map(t=>str(t,300)).filter(Boolean).slice(0,200),key:/^[a-z0-9]{1,8}$/.test(r.key||'')?r.key:'',skips:Array.isArray(r.skip)&&!r.skips?{'':r.skip.map(t=>str(t,300)).filter(Boolean).slice(0,400)}:Object.fromEntries(Object.entries(obj(r.skips)).filter(([k,v])=>/^[a-z0-9]{1,8}$/.test(k)&&Array.isArray(v)).slice(-6).map(([k,v])=>[k,v.map(t=>str(t,300)).filter(Boolean).slice(0,400)])),done:arr(r.done).map(t=>str(t,300)).filter(Boolean).slice(0,200),lines:arr(r.lines).map(cleanLine).filter(Boolean).slice(0,120)}};
const cleanMech=m=>{m=obj(m);if(!okId(m.id)||!str(m.name,80).trim())return null;return{id:m.id,t:fin(m.t,0,1e14)||0,name:str(m.name,80),ph:str(m.ph,40),sub:str(m.sub,60),rate:fin(m.rate,0,2000),stars:fin(m.stars,0,5)||0,note:str(m.note,1000)}};
const cleanOwn=f=>{f=obj(f);if(!/^u[\w-]{1,40}$/.test(f.id||'')||!str(f.en,80).trim())return null;return{id:f.id,en:str(f.en,80),ar:str(f.ar,80)||str(f.en,80),words:arr(f.words).map(w=>str(w,60).trim()).filter(w=>w.length>1).slice(0,20),parts:[],h:[1,4],g:{open:1},v:!!f.v,per:false,own:true}};
const empty=()=>({v:1,fav:{},mech:[],own:[],sub:'',over:{}});
function clean(d){d=obj(d);const o=empty();for(const r of Object.values(obj(d.fav)).slice(0,500)){const c=cleanFav(r);if(c)o.fav[c.a.src+':'+c.a.id]=c}
  const ids=new Set();arr(d.mech).slice(0,300).forEach(m=>{const c=cleanMech(m);if(c&&!ids.has(c.id)){ids.add(c.id);o.mech.push(c)}});arr(d.own).slice(0,300).forEach(f=>{const c=cleanOwn(f);if(c&&!ids.has(c.id)){ids.add(c.id);o.own.push(c)}});o.sub=str(d.sub,60);
  /* cars the user marked as ended: car -> the auction it was in, so that a later auction of the same car is not hidden */
  for(const[k,v]of Object.entries(obj(d.over)).slice(0,2000))if(/^(mh|pk|gr):[\w-]{1,60}$/.test(k)&&typeof v==='string')o.over[k]=str(v,8);return o}
const pack=d=>JSON.stringify({...d,own:d.own.map(({id,en,ar,words,v})=>({id,en,ar,words,v}))});
function load(){let raw=null;try{raw=localStorage.getItem(KEY)}catch(_){return{d:empty(),ok:false}}if(!raw)return{d:empty(),ok:true};try{return{d:clean(JSON.parse(raw)),ok:true}}catch(_){
  /* unreadable: a copy is put aside before anything can be written over it */
  try{localStorage.setItem(KEY+'_unreadable',raw)}catch(_){}return{d:empty(),ok:true,bad:true}}}
function save(d){try{localStorage.setItem(KEY,pack(d));return true}catch(_){return false}}
const exportText=d=>JSON.stringify({belya:'repair',when:new Date().toISOString(),...JSON.parse(pack(d))},null,1);
/* adds a saved file to what is here. The same car or mechanic in both: the one changed last stays.
   The seven days of an ended car start again, so an old file never comes back already cleared. */
function importInto(d,text){
  let x;try{x=JSON.parse(text)}catch(_){return null}if(!x||typeof x!=='object'||x.belya!=='repair')return null;const c=clean(x),r={add:0,upd:0,same:0,mech:0};
  for(const k in c.fav){if(!d.fav[k]){d.fav[k]=c.fav[k];d.fav[k].seen=null;r.add++}else if(c.fav[k].t>d.fav[k].t){d.fav[k]=c.fav[k];d.fav[k].seen=null;r.upd++}else r.same++}
  c.mech.forEach(m=>{const i=d.mech.findIndex(z=>z.id===m.id);if(i<0){d.mech.push(m);r.mech++}else if(m.t>d.mech[i].t){d.mech[i]=m;r.mech++}});c.own.forEach(f=>{if(!d.own.some(z=>z.id===f.id))d.own.push(f)});if(!d.sub)d.sub=c.sub;for(const k in c.over)if(!(k in d.over))d.over[k]=c.over[k];return r}
/* ---------- two tabs ----------
   b: what this tab last read or wrote, m: what it has now, t: what another tab has saved since. A thing that only one of them changed is taken from
   that one; when both changed the same box, this tab's figure stays, because it is the one being typed. m is changed in place: the page holds on to it. */
/* the order in which fields were written does not matter */
const flat=v=>Array.isArray(v)?v.map(flat):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,flat(v[k])])):v;
const same=(a,b)=>JSON.stringify(flat(a))===JSON.stringify(flat(b)),isObj=v=>v&&typeof v==='object'&&!Array.isArray(v),ided=v=>Array.isArray(v)&&v.every(x=>isObj(x)&&x.id);
function join(m,b,t){b=b||{};for(const k of new Set([...Object.keys(m),...Object.keys(t)])){const x=m[k],y=b[k],z=t[k];if(same(x,z))continue;
  if(isObj(x)&&isObj(z))join(x,isObj(y)?y:{},z);
  else if(Array.isArray(x)&&Array.isArray(z)&&(x.length+z.length>0)&&ided(x)&&ided(z))joinList(x,ided(y)?y:[],z);
  else if(Array.isArray(x)&&Array.isArray(z)&&x.length===z.length&&x.length&&x.every(isObj)&&z.every(isObj))x.forEach((q,i)=>join(q,Array.isArray(y)&&isObj(y[i])?y[i]:{},z[i]));
  else if(k==='t')m[k]=Math.max(x||0,z||0);
  else if(z===undefined){if(k in b&&same(x,y))delete m[k]}
  else if(x===undefined){if(!(k in b)||!same(y,z))m[k]=z}
  else if(same(x,y)){if(Array.isArray(x)&&Array.isArray(z))x.splice(0,x.length,...z);else m[k]=z}}return m}
function joinList(m,b,t){const at=(l,id)=>l.find(x=>x.id===id);for(let i=m.length-1;i>=0;i--){const o=at(b,m[i].id);if(!at(t,m[i].id)&&o&&same(o,m[i]))m.splice(i,1)}
  t.forEach(z=>{const x=at(m,z.id),o=at(b,z.id);if(x)join(x,o,z);else if(!o||!same(o,z))m.push(z)})}
/* Ended favourites. The seven days start when the page first shows the car as ended, so nothing goes before the user has seen the message.
   A car marked "bought" or "keep" is never cleared. Returns true when something changed. */
const favWhen=(r,W)=>when(r.a,W,r.end);
const isEnded=(r,W,now)=>r.st!=='bought'&&(r.st==='lost'||r.over||r.gone||ended(favWhen(r,W),now));
function sweep(d,W,now){let ch=false;const cleared=[];for(const k in d.fav){const r=d.fav[k];if(!isEnded(r,W,now)){if(r.seen!==null){r.seen=null;ch=true}continue}if(r.seen===null||r.seen>now){r.seen=now;ch=true;continue}if(!r.keep&&now>=r.seen+KEEP){cleared.push(r);delete d.fav[k];ch=true}}return{ch,cleared}}
return{F,BY,FROM,find,num,plain,tidy,sign,repKey,read,match,line,seed,merge,guide,isVague,hours,hoursGuide,rawParts,partGuide,partsOf,cnt,cost,total,when,ended,started,parseBne,bneDay,empty,clean,cleanCar,load,save,pack,join,exportText,importInto,isEnded,favWhen,sweep,modelKey,KEY,KEEP,ST,T:{}}})();
