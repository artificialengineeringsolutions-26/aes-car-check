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
/* a typed number: null when empty or not a number. Never negative. */
const num=(v,max=1e6)=>{const s=DIG(v??'').replace(/[$,\s]/g,'');if(!/^\d*\.?\d+$|^\d+\.$/.test(s))return null;const n=+s;return n>=0&&n<=max?n:null};
/* one spelling for text to be searched: small letters, plain apostrophes, one form for each Arabic letter */
const plain=s=>DIG(String(s)).toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/[\u064b-\u0652\u0640]/g,'').replace(/[\u0623\u0625\u0622]/g,'\u0627').replace(/\u0649/g,'\u064a').replace(/\u0629/g,'\u0647').replace(/\s+/g,' ').trim();

/* ---------- the faults Belya knows ----------
   id, English, Arabic, parts [English, Arabic, how many], hours [least, most], guide, marks, words in English, words in Arabic, hidden by
   guide: ids = names in prices.js (lowest to highest of all of them), x = times the highest, fix = a price for one, open = no upper price known
   marks: v = vague (the cause is not known), p = counted one by one, n = the words may start with "no", b = needs a word that says something is wrong */
const BAD=/attention|attn|issue|fault|slip|jerk|harsh|shudder|flar|nois|whin|whir|leak|problem|clunk|hesitat|delay|warning|lights? (is |are )?on|worn|bald|low\b|replace|illegal|damag|crack|flat\b|punctur|need|below|unroadworthy|broken|fogg|fad(ed|ing)|\bnot\b|n't\b|inop|haz(ed|y)|water in|smash|missing|chip|dent|scratch|scuff|rust|torn|tear|loose|dead|stuck|seiz|fail|poor|bad\b|rough|\bhot\b|knock|rattl|vibrat|smok|perish|due\b|x ?\d|\d ?x|\u062a\u0627\u0644\u0641|\u0645\u0643\u0633\u0648\u0631|\u0644\u0627 (\u064a|\u062a)\u0639\u0645\u0644|\u0645\u0634\u0643\u0644|\u0639\u0637\u0644|\u0639\u064a\u0628|\u0635\u0648\u062a|\u062a\u0633\u0631|\u0628\u0627\u0644\u064a|\u064a\u062d\u062a\u0627\u062c|\u062a\u062d\u062a\u0627\u062c|\u062a\u0646\u062a|\u0645\u0634\u0631\u0648\u062e|\u0645\u062a\u0627\u0643\u0644|\u0645\u0645\u0633\u0648\u062d|\u0636\u0639\u064a\u0641|\u062a\u063a\u064a\u064a\u0631|\u062e\u062f\u0634|\u0635\u062f/;
const F=[
['serv','Logbook service','صيانة دورية',[['Engine oil','زيت محرك',1],['Oil filter','فلتر زيت',1],['Air filter','فلتر هواء',1]],[1,3],{ids:['serv']},'n',/servic\w* (is |history )?(overdue|due|required|needed|light|unknown)|overdue (for )?(a )?servic|(no|missing|incomplete|unknown|partial) (service|log ?book)|needs? (an? )?(\w+ )?(servic|oil change)|(engine )?oil (is )?(dirty|black|low)|low (engine )?oil/,/صيانه (متاخره|دوريه|مطلوبه)|(لا يوجد|بدون) (سجل|دفتر) ?صيانه|تغيير (ال)?زيت/],
['brakep','Front brake pads and discs','فحمات وأقراص الفرامل الأمامية',[['Brake pads (set)','فحمات فرامل (طقم)',1],['Brake discs (pair)','أقراص فرامل (زوج)',1]],[1,2.5],{ids:['brake']},'',/brake (pad|disc|rotor)|\b(pads|rotors) (are )?(worn|low|thin)/,/فحمات|تيل (ال)?فرامل|اقراص (ال)?فرامل/],
['brakev','Brake fault, cause not known','عطل في الفرامل، السبب غير معروف',[['Brake pads (set)','فحمات فرامل (طقم)',1],['Brake discs (pair)','أقراص فرامل (زوج)',1],['Brake calliper','كاليبر فرامل',1]],[1,6],{ids:['brake'],x:2,open:1},'vb',/\bbrak(e|es|ing)\b(?! ?(light|lamp))/,/فرامل/,['brakep','abs']],
['tyre','Tyres to replace','إطارات تحتاج إلى تغيير',[['Tyre','إطار',1]],[.25,.5],{ids:['tyres'],each:4},'pb',/\b(tyres?|tires?)\b(?! pressure)/,/اطار|كفر|كاوتش/],
['glass','Windscreen','الزجاج الأمامي',[['Windscreen','زجاج أمامي',1]],[1,3],{ids:['glass']},'',/wind ?(screen|shield)(?! wip)/,/زجاج (ال)?امامي/],
['hyb','Hybrid system fault, cause not known','عطل في نظام الهايبرد، السبب غير معروف',[['Hybrid battery','بطارية هايبرد',1]],[1,8],{open:1},'vb',/hybrid|(traction|high voltage|hv) battery/,/هايبرد|هجين/],
['bat','Battery','بطارية',[['Battery','بطارية',1]],[.25,.75],{ids:['bat']},'b',/\bbattery\b(?! light)/,/بطاريه/,['hyb']],
['start','Starter motor','مارش (سلف)',[['Starter motor','مارش (سلف)',1]],[1,4],{ids:['start']},'',/\bstarter\b/,/مارش|سلف/],
['alt','Alternator','دينامو',[['Alternator','دينامو',1]],[1,3],{ids:['alt']},'n',/alternator|not charging|charging (fault|system|issue)|battery light/,/دينامو/],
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
['engrep','Engine replacement','تغيير المحرك',[['Engine','محرك',1],['Oil, coolant and seals','زيت وسائل تبريد وجوانات',1]],[10,25],{ids:['engine']},'',/engine (is )?(seized|blown|replace)|(replace|blown|seized|new) (engine|motor)|needs? (a )?(new |replacement )?engine\b/,/تغيير (ال)?(محرك|موتور|مكينه)/],
['cel','Engine warning light, cause not known','لمبة المحرك مضاءة، السبب غير معروف',[['Oxygen sensor','حساس أكسجين',1],['Spark plugs (set)','بوجيهات (طقم)',1]],[.5,4],{ids:['spark','o2','cat'],open:1},'v',/engine( management| warning)? (light|lamp)|check engine|\b(cel|eml)\b|engine (&|and) [\w ]{2,12} lights?|fault codes?|limp mode/,/لمبه (ال)?(محرك|مكينه|موتور)|لمبه تشيك|تشيك انجن/],
['enoise','Engine noise, cause not known','صوت في المحرك، السبب غير معروف',[['Drive belt','سير خارجي',1],['Engine mounts','كراسي محرك',1]],[1,25],{ids:['belt','engine']},'v',/(engine|motor)\b.*(nois|knock|tick|tapp|rattl|rough|vibrat|whin)|(nois|knock|tick|tapp|rattl|whin)\w*.*\b(engine|motor)|rough idle|idl\w+ rough/,/صوت .*(محرك|موتور|مكينه)|(محرك|موتور|مكينه).*(صوت|خبط|تكتكه|طقطقه)/,['engrep']],
['smoke','Smoke from the exhaust, cause not known','دخان من العادم، السبب غير معروف',[['Oxygen sensor','حساس أكسجين',1],['Head gasket set','طقم وجه رأس',1]],[1,25],{ids:['o2','hg','engine']},'v',/\bsmok(e|ey|y|ing|es)\b(?! (smell|odou?r))/,/دخان|دخنه/],
['engfault','Engine fault, cause not known','عطل في المحرك، السبب غير معروف',[['Spark plugs (set)','بوجيهات (طقم)',1],['Engine','محرك',1]],[1,25],{ids:['spark','engine']},'vn',/\b(engine|motor)\b.*(attention|attn|fault|issue|problem|defect|repair|poor|mechanical)|(loss|lack) of power|\b(no|low) (power|compression)\b(?! (steer|window))|down on power/,/(عطل|مشكله|عيب|ضعف).*(محرك|موتور|مكينه)|(محرك|موتور|مكينه).*(عطل|مشكله|عيب|ضعيف|ضعف|يحتاج)/,['engrep','cel','enoise','smoke']],
['clutch','Clutch','كلتش (دبرياج)',[['Clutch kit','طقم كلتش',1]],[4,9],{ids:['clutch']},'b',/\bclutch\b/,/كلتش|دبرياج/],
['gearrep','Gearbox replacement','تغيير ناقل الحركة',[['Gearbox','ناقل حركة',1],['Gearbox oil','زيت ناقل الحركة',1]],[6,14],{ids:['gear']},'',/(gearbox|transmission) (is )?(replace|rebuild|failed|seized|gone)|(replace|new|rebuil\w+) (gearbox|transmission)/,/تغيير (ال)?(فتيس|جير|ناقل|قير)/],
['gbx','Gearbox or driveline fault, cause not known','عطل في ناقل الحركة، السبب غير معروف',[['Gearbox oil and filter','زيت وفلتر ناقل الحركة',1],['Gearbox','ناقل حركة',1]],[1,14],{ids:['serv','gear']},'vb',/\b(gear ?box|transmission|trans|cvt|gears?|gear ?change|diff(erential)?)\b|drive ?(line|train)|transfer case/,/فتيس|(^|\s)(ال)?جير(\s|$)|ناقل (ال)?حركه|جيربوكس|قير/,['gearrep','clutch']],
['bear','Wheel bearing','رولمان بلي العجل',[['Wheel bearing','رولمان بلي',1]],[1,3],{ids:['bear']},'p',/(wheel|hub) bearing|bearing nois/,/رولمان|رمان بلي|بيليه/],
['cv','CV joint or driveshaft','كوبلن أو عمود الإدارة',[['CV shaft','عمود كوبلن',1]],[1,3],{ids:['cv']},'',/\bcv[ -]?(joint|shaft|axle|boot)|drive ?shaft|half ?shaft/,/كوبلن|عكوس|كبالن/],
['strut','Shock absorbers or struts','مساعدين',[['Struts (pair)','مساعدين (زوج)',1]],[2,4],{ids:['strut']},'b',/shocks?( absorber| ?ies)?\b|struts?\b/,/مساعد|دبل/],
['arm','Suspension arm, bush or ball joint','مقص أو جلب أو بيضة',[['Suspension arm','مقص',1],['Bushes','جلب',1]],[1,3],{ids:['arm']},'',/(control|suspension|lower|trailing) arm|ball ?joint|\bbush(es|ing|ings)?\b|sway ?bar|link pin/,/مقص|مقصات|جلب|بيضه/],
['susp','Suspension noise or fault, cause not known','صوت أو عطل في العفشة، السبب غير معروف',[['Suspension arm','مقص',1],['Struts (pair)','مساعدين (زوج)',1]],[1,6],{ids:['arm','strut','rack']},'v',/suspension|clunk|knock\w* (over|from|when|under)|(front|rear) end nois/,/عفشه|تعليق/,['strut','arm','bear']],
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
['lamp','Headlight, tail light or lens','كشاف أو فانوس',[['Light unit','كشاف أو فانوس',1]],[.5,2],{open:1},'pb',/\b((head|tail|fog|brake|rear|front|park\w*|day\w*)[ -]?(light|lamp)|indicator|lens|lenses)s?\b/,/كشاف|فانوس/,['bulb']],
['mirror','Mirror','مرآة',[['Mirror','مرآة',1]],[.5,1.5],{open:1},'pb',/mirror/,/مرايه|مراه|مرايا/],
['bumper','Bumper to repair or replace','صدام يحتاج إلى إصلاح أو تغيير',[['Bumper cover','صدام',1],['Paint','دهان',1]],[2,6],{fix:[450,850],open:1},'p',/bumper.*(crack|broken|missing|smash|split|torn|hole|replace|loose|damag)|(crack\w*|broken|missing|smashed|split|torn|loose|damaged).*(bumper|(front|rear) bar\b)/,/صدام.*(مكسور|مشروخ|تالف|ناقص|مفكوك)/],
['hail','Hail over the whole car','آثار برد على كامل السيارة',[],[4,30],{open:1},'v',/\bhail\b/,/(حبات|اثار|ضرر) (ال)?برد/],
['pdrq','Large dent, panel needs a quote','صدمة كبيرة، تحتاج إلى عرض سعر',[],[1,5],{fix:[250,250],open:1},'p',/(large|big|deep|heavy|major|severe)\w* (dent|crease)|creas(e|ed)\b/,/(خبطه|صدمه|طعجه) (كبيره|قويه|عميقه)/],
['pdr','Small dent','خبطة صغيرة',[],[.5,2],{fix:[95,300]},'p',/\bdent(s|ed|ing)?\b|\bdings?\b/,/خبطه|خبطات|طعجه|طعجات|بعجه/,['pdrq','hail']],
['bodyq','Body damage that needs a quote','ضرر في الهيكل يحتاج إلى عرض سعر',[['Panel or body part','قطعة هيكل',1]],[2,10],{fix:[550,550],open:1},'pv',/(panel|body|door|guard|fender|bonnet|boot|tailgate|quarter|roof|sill)\b.*(damag|broken|bent|smash|crack|hole|missing)|(damaged|bent|smashed|broken) (left |right |front |rear |lh |rh )*(panel|body|door|guard|fender|bonnet|boot|tailgate|quarter|roof|sill)|front end damage|rear end damage/,/ضرر .*(هيكل|باب|رفرف|كبوت|شنطه)|(هيكل|باب|رفرف|كبوت) (تالف|مكسور|مضروب)/,['bumper','lock','pdr','pdrq','hail','win']],
['sm','Small repair: scuffs, wheels','إصلاح بسيط: احتكاك أو جنوط',[],[.5,2],{fix:[95,350]},'p',/scuff|stone chip|chips (to|on|in)|kerb|curb|gutter rash|(alloy|wheel|rim|mag)s?\b.*(scratch|rash|damage|mark)|hub ?cap/,/احتكاك|جنط|جنوط/,['glass']],
['rp','Panel repair and paint','سمكرة ودهان',[['Paint and materials','دهان ومواد',1]],[2,6],{fix:[450,850],open:1},'p',/paint\w* .*(peel|fad|damag|crack|blister|poor|bubbl|chip)|(peel|fad|crack|blister|bubbl|chipp)\w* (paint|clear)|clear ?coat|re-?spray|repaint|panel repair|oxidi[sz]/,/(تقشير|بهتان|تلف) .*(دهان|طلاء|بويه)|(دهان|طلاء|بويه).*(مقشر|باهت|تالف|متشقق)|سمكره/],
['scratch','Scratches, depth not known','خدوش، العمق غير معروف',[],[.5,6],{fix:[95,850]},'pv',/scratch|scrape|imperfection|key(ed)? mark/,/خدش|خدوش/,['sm','rp','glass','int']],
['rust','Rust, extent not known','صدأ، المدى غير معروف',[['Metal and paint','صاج ودهان',1]],[1,20],{open:1},'v',/\brust|corro(ded|sion)/,/صدا(?!م)|صديد/],
['crash','Crash damage or write-off history','ضرر حادث أو سجل شطب',[],[2,40],{open:1},'v',/structural|chassis (damage|bent|rail)|accident|\bcrash|collision|wovr|written?[ -]?off|flood|water damage/,/حادث|شاصي|غرق|مشطوب/],
['int','Seat, trim or interior','مقاعد أو تجهيزات داخلية',[['Trim part','قطعة تجهيزات',1]],[.5,4],{open:1},'vb',/\b(seats?|seat ?belts?|trims?|carpets?|upholstery|roof ?lin(er|ing)|head ?lin(er|ing)|dash(board)?|interior|console|glove ?box|sun ?visor)\b(?!.*lights?)/,/مقعد|مقاعد|كرسي|فرش|تابلوه|سقف داخلي/],
['odour','Bad smell inside','رائحة سيئة بالداخل',[],[1,4],{open:1},'v',/odou?r|\bsmells?\b/,/رائحه|ريحه/],
['nostart','Does not start, cause not known','لا تشتغل، السبب غير معروف',[['Battery','بطارية',1],['Starter motor','مارش (سلف)',1]],[.5,8],{ids:['bat','start','alt'],open:1},'vn',/(does ?n.?t|does not|won.?t|will not|not|no|non|hard to|difficult to|can.?t)[ -]*(start|crank|runn|run\b)|jump[ -]?start|non[ -]?(runner|mobile|drivable|driveable)|immobil/,/لا (تعمل السياره|تشتغل|تدور|يدور|يشتغل)|مش بتدور/,['start','bat','engrep']],
['warn','Warning light or driver aid, cause not known','لمبة تحذير أو مساعد قيادة، السبب غير معروف',[['Sensor','حساس',1]],[.5,4],{open:1},'v',/warning (light|lamp|message|sign)|dash\w* (light|warning)|\baeb\b|lane (assist|keep|depart)|tpms|(tyre|tire) pressure|i-?stop|stop.?start|(radar|camera|parking|reverse) .*(fault|not|error|inop)|sensor (fault|error)/,/لمبه (ال)?(تحذير|طبلون|تابلوه)|لمبات تحذير/,['cel','abs','srs','dpf','heat']],
['elec','Electrical fault, cause not known','عطل كهربائي، السبب غير معروف',[['Electrical part','قطعة كهربائية',1]],[.5,8],{open:1},'vb',/electric(al|s)?\b|\bradio|stereo|infotainment|\bscreen\b|\bhorn\b|wipers?|sunroof|wiring|speedo/,/كهرباء|كهربائ|راديو|مساحات|كلاكس/,['win','glass','warn']],
['part','Parts to supply and fit','قطع مطلوب توريدها وتركيبها',[['Part named in the report','القطعة المذكورة في التقرير',1]],[.5,3],{open:1},'vp',null,null],
['other','Fault that needs a diagnosis','عطل يحتاج إلى فحص',[],[1,8],{open:1},'v',/mechanical|\bnois|vibrat|\bleak|rattl/,/عطل|مشكله|صوت غريب|تسريب|اهتزاز/,['*']]
].map(([id,en,ar,parts,h,g,k,re,ra,over])=>({id,en,ar,parts,h,g,v:k.includes('v'),per:k.includes('p'),neg:k.includes('n'),bad:k.includes('b'),re,ra:ra?new RegExp(plain(ra.source)):null,over:over||[]}));
const BY=Object.fromEntries(F.map(f=>[f.id,f]));
/* Manheim report codes already in the auction list -> faults above */
const FROM={pdr:'pdr',pdrq:'pdrq',rp:'rp',q:'bodyq',sm:'sm',scr:'glass',tyre:'tyre',part:'part',hail:'hail',serv:'serv',eng:'engfault',gbx:'gbx',cel:'cel',abs:'abs',brk:'brakep',clu:'clutch',sta:'start',bat:'bat'};
const find=(id,own)=>BY[id]||(own||[]).find(f=>f.id===id)||null;

/* ---------- the report reader ---------- */
const MAXC=60000,MAXL=1500;
const GOOD=/\b(ok|okay|good|fine|excellent|works|working|normal|none|nil|pass(ed|es)?|n\/a|clean|as new|tidy|runs|drives|serviceable|roadworthy)\b|\blights? (is |are )?off\b|سليم|جيد|ممتاز|يعمل|تعمل/;
const HEAD=/^(vin|rego|registration|odometer|kilomet\w+|kms?|colou?r|make|model|year|build( date)?|engine (no|number|size)|stock|lot|date|inspect\w+|location|sale|grade|transmission|gearbox|body|body type|fuel|drive|doors|seats|compliance|condition report|vehicle|report|page \d+|exterior|interior|mechanical|comments?|notes?|general|summary|keys?( supplied)?|تقرير|رقم|اللون|عداد|الموديل|الماركه|السنه|التاريخ)\b[^a-z\u0621-\u064a]*(:|#|-|$)|^(رقم|اللون|العداد|الموديل|الماركه|السنه|التاريخ|تقرير)/;
const INFO=/repossession|(lease|fleet|council|government|rental|company) (vehicle|car)|^qfleet|has rwc|with rwc|no rwc|sold as is|donated|statutory|\bmy\d\d\b|unregistered|auction|buyer|bidd|disclaimer|walk.?around|not (been )?(mechanically )?(tested|inspected|driven)/;
const NEGP=/\b(no|nil|without|free (of|from)|not)( any| visible| obvious| known| apparent)?( signs?| evidence)?( of)? (\w+ (or|and) )?(\w+ )?(leaks?|leaking|rust|damage|smoke|noises?|warning lights?|lights?|faults?|dents?|scratches|issues?|problems?|defects?|cracks?)\b(( or|,| and) \w+)*/g;
/* a line with one of these is never put aside as "no fault": the user sees it */
const STRONG=/fault|broken|damag|fail|leak|nois|issue|problem|attention|attn|crack|missing|seiz|bent|torn|worn|تالف|مكسور|عطل|ناقص|مشكل/,NOAR=/^(لا يوجد|لا توجد|بدون|خاليه? من) (اي )?(ال)?(صدا|تسريب|تهريب|ضرر|اضرار|خدوش|خبطات|عطل|اعطال|مشاكل|مشكله|عيوب|صوت|اصوات|دخان|حوادث)/;
const quiet=t=>{const u=t.replace(NEGP,' ');return NOAR.test(t)||!STRONG.test(u)&&(u!==t||GOOD.test(t)&&!BAD.test(t)||HEAD.test(t)||INFO.test(t))};
const NEGS=/^(no|nil|without|free (of|from))\b|^(لا يوجد|لا توجد|بدون|خاليه? من)/;
function count(t,f){if(!f.per)return 1;let m=/\bx ?(\d{1,2})\b/.exec(t)||/\b(\d{1,2}) ?x\b/.exec(t)||/(?:^|\s)(\d{1,2}) (?:\w+ ){0,2}?(?:bald|tyres?|tires?|dents?|dings?|panels?|scratch\w*|scuffs?|wheels?|rims?|windows?|bulbs?|mirrors?|chips?|اطار|خبط|خدوش)/.exec(t);if(m){const n=+m[1];if(n>=1&&n<=30)return n}if(/\ball (four|4)\b/.test(t)&&f.id==='tyre')return 4;if(/\b(both|two|pair)\b/.test(t))return 2;return 1}
/* the faults named in one piece of text */
function match(raw,own){
  const t0=plain(raw),out=[];if(!t0)return out;
  for(const f of own||[])if((f.words||[]).some(w=>w&&t0.includes(plain(w))))out.push(f);
  const t=t0.replace(NEGP,' ').replace(/\b(accident|rust|smoke|dent|fault|leak)[- ]free\b/g,' ').replace(/\b(starter|window|wiper|mirror|seat|blower|electric) motor/g,'$1').trim(),bt=t.replace(/rust\w*|corro\w*|oxid\w*/g,' '),neg=NEGS.test(t0),good=GOOD.test(t)&&!BAD.test(t.replace(/\b(no|not) (issue|fault|problem)s?/g,''));
  if(good&&!/لا (ي|ت)عمل/.test(t))return out;
  let hit=F.filter(f=>{if(!f.re&&!f.ra)return false;const src=f.neg&&neg?t0:t;if(neg&&!f.neg)return false;if(!((f.re&&f.re.test(src))||(f.ra&&f.ra.test(src))))return false;return !f.bad||BAD.test(bt)});
  const ids=hit.map(f=>f.id);hit=hit.filter(f=>!f.over.some(o=>o==='*'?ids.length>1||out.length:ids.includes(o)));
  return out.concat(hit)}
/* text -> { hits:[{f,n,txt[]}], left:[lines to place by hand], fine:[lines that report no fault], cut, lines } */
function read(text,own){
  let s=String(text??'').replace(/\r/g,'\n').replace(/\u00a0/g,' ');const cut=s.length>MAXC;if(cut)s=s.slice(0,MAXC);
  const seen=new Set(),hits=new Map(),left=[],fine=[];let lines=0,over=false;
  const put=(f,txt)=>{const n=count(plain(txt),f),h=hits.get(f.id);if(h){if(f.per)h.n=Math.min(99,h.n+n);if(h.txt.length<12)h.txt.push(txt)}else hits.set(f.id,{f:f.id,n,txt:[txt]})};
  for(const line of s.split(/\n|[;•▪●|؛]|[.](?=\s|$)|[!?؟]/)){
    const whole=line.replace(/\s+/g,' ').replace(/^[\s\-–—*:·,]+|[\s\-–—:,]+$/g,'');if(!/[a-z\u0621-\u064a]{2}/i.test(whole))continue;
    if(++lines>MAXL){over=true;break}
    let p=whole.split(/,(?!\d{3}\b)\s*|،\s*|\s+(?:but|except(?: for)?|apart from|other than|لكن|ما عدا)\s+/i);if(GOOD.test(plain(whole)))p=p.flatMap(x=>x.split(/\s+and\s+/i));
    p=p.map(x=>x.trim()).filter(x=>x.length>1);
    /* "Check engine, ABS and airbag lights on": the words belong together, so the whole line is looked at too */
    const got=p.map(x=>match(x,own)),ids=new Set(got.flat().map(f=>f.id));
    const all=p.length>1&&!GOOD.test(plain(whole))&&!NEGS.test(plain(whole))?match(whole,own).filter(f=>!ids.has(f.id)&&f.id!=='other'):[];
    const once=x=>{const k=plain(x);if(seen.has(k))return false;seen.add(k);return true};
    if(all.length&&once('\u0000'+whole))all.forEach(f=>put(f,whole));
    p.forEach((x,i)=>{if(!once(x))return;if(got[i].length)return got[i].forEach(f=>put(f,x));
      const t=plain(x);if(all.length)return;(quiet(t)?fine:left).push(x.slice(0,300))})}
  return{hits:[...hits.values()],left,fine,cut:cut||over,lines}}

/* ---------- the calculator ---------- */
let uid=0;const newId=()=>'l'+Date.now().toString(36)+(uid++).toString(36)+Math.random().toString(36).slice(2,5);
function line(fid,o={}){return{id:newId(),f:fid,n:o.n||1,txt:o.txt||[],vg:null,h:null,parts:null,qt:null,g:o.g||null}}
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
const modelKey=(mk,md)=>{const R=window.BELYA_PRICES&&window.BELYA_PRICES.RP;if(!R)return'';const k=norm(mk)+norm(md);return Object.keys(R).find(x=>norm(R[x][0])===k)||''};
const EVOK=new Set(['tyres','glass','bulb','align','brake','bat']);
/* the built-in price for one line, parts and work together: {lo,hi,open,src,gen,rep} or null */
function guide(l,f,car){
  const n=l.n||1;if(l.g){const k=n/(l.g.n||1);return{lo:l.g.lo*k,hi:l.g.hi*k,open:!!l.g.o,rep:true}}
  const g=f&&f.g;if(!g)return null;if(g.fix)return{lo:g.fix[0]*n,hi:g.fix[1]*n,open:!!g.open,body:true};
  const P=window.BELYA_PRICES;if(!g.ids||!P)return null;
  const ev=car.f==='E',c={model:modelKey(car.mk,car.md),eng:ev?'e':'',gear:car.g==='M'?'m':car.cvt?'c':'a'};
  const p=g.ids.filter(i=>!ev||EVOK.has(i)).map(i=>P.price(c,i)).filter(x=>x&&!x.q);if(!p.length)return null;
  const k=(f.per?n:1)/(g.each||1);return{lo:Math.min(...p.map(x=>x.lo))*k,hi:Math.max(...p.map(x=>x.hi))*k*(g.x||1),open:!!g.open,gen:p.some(x=>x.gen)||!c.model,src:p[0].src}}
const isVague=(l,f)=>l.vg===null||l.vg===undefined?!!(f&&f.v):!!l.vg;
const hours=(l,f)=>{if(l.h)return[Math.min(...l.h),Math.max(...l.h)];const n=f&&f.per?l.n||1:1,h=f?f.h:[1,4];return[h[0]*n,h[1]*n]};
const partsOf=(l,f)=>l.parts||((f&&f.parts)||[]).map(([en,ar,q])=>({en,ar,q:q*(f.per?l.n||1:1),nw:null,wr:null}));
/* one line. st: typed (your prices), guide (built-in price), part (only some prices known), none (no price at all) */
function cost(l,f,car,rate,mode){
  const P=partsOf(l,f).filter(p=>p.q>0),[h0,h1]=hours(l,f),vg=isVague(l,f),g=guide(l,f,car);let sum=0,miss=0,useNew=0,any=false;
  P.forEach(p=>{let v=p.nw;if(mode==='wr'){if(p.wr!==null)v=p.wr;else if(p.nw!==null)useNew++}if(v===null)miss++;else{sum+=v*p.q;any=true}});
  const lab=l.qt!==null?[l.qt,l.qt]:rate>0?[h0*rate,h1*rate]:null;
  if(!miss&&lab){let lo=sum+lab[0],hi=sum+lab[1],open=false;if(vg){if(g){hi=Math.max(hi,g.hi);open=g.open}else open=true}return{lo,hi,open,st:'typed',vg,useNew}}
  const base=sum+(l.qt!==null?l.qt:0);if(l.qt!==null)any=true;
  if(g)return{lo:Math.max(g.lo,base),hi:Math.max(g.hi,base),open:g.open,st:'guide',vg,useNew,any};
  return{lo:base,hi:base,open:true,st:any?'part':'none',vg,useNew}}
function total(lines,own,car,rate,mode){
  const t={lo:0,hi:0,open:false,typed:0,guide:0,part:0,none:0,vague:0,useNew:0,used:0,n:lines.length};
  lines.forEach(l=>{const c=cost(l,find(l.f,own),car,rate,mode);t.lo+=c.lo;t.hi+=c.hi;t.open=t.open||c.open;t[c.st]++;if(c.vg)t.vague++;t.useNew+=c.useNew;t.used+=(l.parts||[]).filter(p=>p.q>0&&p.wr!==null).length});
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
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'',fin=(v,a,b)=>typeof v==='number'&&isFinite(v)&&v>=a&&v<=b?v:null,arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const okId=v=>typeof v==='string'&&/^[\w-]{1,60}$/.test(v)&&!/^(__proto__|constructor|prototype)$/.test(v);
const cleanFx=x=>{x=obj(x);const it=arr(x.it).filter(i=>Array.isArray(i)&&okId(i[0])&&fin(i[1],0,999)!==null&&fin(i[2],0,1e6)!==null&&fin(i[3],0,1e6)!==null).slice(0,40).map(i=>[i[0],i[1],i[2],i[3],str(i[4],1)]);return it.length||x.it?{lo:fin(x.lo,0,1e6)||0,hi:fin(x.hi,0,1e6)||0,o:x.o?1:0,it,k:str(x.k,2),sk:str(x.sk,9),sd:str(x.sd,4)}:null};
const cleanCar=a=>{a=obj(a);if(!SRC.includes(a.src)||!okId(a.id)||fin(a.y,1950,2100)===null||!str(a.mk,40)||!str(a.md,40))return null;
  return{src:a.src,id:a.id,y:a.y,mk:str(a.mk,40),md:str(a.md,40),b:str(a.b,60),km:fin(a.km,0,5e6)||0,g:a.g==='M'?'M':'A',cvt:a.cvt?1:0,f:/^[PDHE]$/.test(a.f)?a.f:'P',p:fin(a.p,0,1e6)||0,fee:str(a.fee,2),gr:str(a.gr,3),st:str(a.st,8),com:str(a.com,400),ty:/^(small|suv|ute|van)$/.test(a.ty)?a.ty:'small',loc:str(a.loc,60),fx:cleanFx(a.fx)}};
const cleanPart=p=>{p=obj(p);return{en:str(p.en,80),ar:str(p.ar,80),q:fin(p.q,0,99)??1,nw:fin(p.nw,0,1e6),wr:fin(p.wr,0,1e6)}};
const cleanLine=l=>{l=obj(l);if(!okId(l.f))return null;const g=obj(l.g),h=arr(l.h);
  return{id:okId(l.id)?l.id:newId(),f:l.f,n:Math.round(fin(l.n,1,99)||1),txt:arr(l.txt).map(t=>str(t,300)).filter(Boolean).slice(0,20),vg:typeof l.vg==='boolean'?l.vg:null,h:h.length===2&&h.every(x=>fin(x,0,500)!==null)?[h[0],h[1]]:null,parts:Array.isArray(l.parts)?l.parts.slice(0,20).map(cleanPart):null,qt:fin(l.qt,0,1e6),g:fin(g.lo,0,1e6)!==null&&fin(g.hi,0,1e6)!==null?{lo:g.lo,hi:g.hi,n:fin(g.n,1,999)||1,o:g.o?1:0}:null}};
const cleanFav=r=>{r=obj(r);const a=cleanCar(r.a);if(!a)return null;
  return{a,t:fin(r.t,0,1e14)||0,st:ST.includes(r.st)?r.st:'watch',note:str(r.note,4000),end:parseBne(r.end)!==null?r.end:'',keep:!!r.keep,seen:fin(r.seen,0,1e14),gone:!!r.gone,rate:fin(r.rate,0,2000),mech:okId(r.mech)?r.mech:'',rep:str(r.rep,MAXC),left:arr(r.left).map(t=>str(t,300)).filter(Boolean).slice(0,200),lines:arr(r.lines).map(cleanLine).filter(Boolean).slice(0,120)}};
const cleanMech=m=>{m=obj(m);if(!okId(m.id)||!str(m.name,80).trim())return null;return{id:m.id,t:fin(m.t,0,1e14)||0,name:str(m.name,80),ph:str(m.ph,40),sub:str(m.sub,60),rate:fin(m.rate,0,2000),stars:fin(m.stars,0,5)||0,note:str(m.note,1000)}};
const cleanOwn=f=>{f=obj(f);if(!/^u[\w-]{1,40}$/.test(f.id||'')||!str(f.en,80).trim())return null;return{id:f.id,en:str(f.en,80),ar:str(f.ar,80)||str(f.en,80),words:arr(f.words).map(w=>str(w,60).trim()).filter(w=>w.length>1).slice(0,20),parts:[],h:[1,4],g:{open:1},v:!!f.v,per:false,own:true}};
const empty=()=>({v:1,fav:{},mech:[],own:[],sub:''});
function clean(d){d=obj(d);const o=empty();for(const r of Object.values(obj(d.fav)).slice(0,500)){const c=cleanFav(r);if(c)o.fav[c.a.src+':'+c.a.id]=c}
  const ids=new Set();arr(d.mech).slice(0,300).forEach(m=>{const c=cleanMech(m);if(c&&!ids.has(c.id)){ids.add(c.id);o.mech.push(c)}});arr(d.own).slice(0,300).forEach(f=>{const c=cleanOwn(f);if(c&&!ids.has(c.id)){ids.add(c.id);o.own.push(c)}});o.sub=str(d.sub,60);return o}
const pack=d=>JSON.stringify({...d,own:d.own.map(({id,en,ar,words,v})=>({id,en,ar,words,v}))});
function load(){let raw=null;try{raw=localStorage.getItem(KEY)}catch(_){return{d:empty(),ok:false}}if(!raw)return{d:empty(),ok:true};try{return{d:clean(JSON.parse(raw)),ok:true}}catch(_){return{d:empty(),ok:true,bad:true}}}
function save(d){try{localStorage.setItem(KEY,pack(d));return true}catch(_){return false}}
const exportText=d=>JSON.stringify({belya:'repair',when:new Date().toISOString(),...JSON.parse(pack(d))},null,1);
/* adds a saved file to what is here. The same car or mechanic in both: the one changed last stays.
   The seven days of an ended car start again, so an old file never comes back already cleared. */
function importInto(d,text){
  let x;try{x=JSON.parse(text)}catch(_){return null}if(!x||typeof x!=='object'||x.belya!=='repair')return null;const c=clean(x),r={add:0,upd:0,same:0,mech:0};
  for(const k in c.fav){if(!d.fav[k]){d.fav[k]=c.fav[k];d.fav[k].seen=null;r.add++}else if(c.fav[k].t>d.fav[k].t){d.fav[k]=c.fav[k];d.fav[k].seen=null;r.upd++}else r.same++}
  c.mech.forEach(m=>{const i=d.mech.findIndex(z=>z.id===m.id);if(i<0){d.mech.push(m);r.mech++}else if(m.t>d.mech[i].t){d.mech[i]=m;r.mech++}});c.own.forEach(f=>{if(!d.own.some(z=>z.id===f.id))d.own.push(f)});if(!d.sub)d.sub=c.sub;return r}
/* Ended favourites. The seven days start when the page first shows the car as ended, so nothing goes before the user has seen the message.
   A car marked "bought" or "keep" is never cleared. Returns true when something changed. */
const favWhen=(r,W)=>when(r.a,W,r.end);
const isEnded=(r,W,now)=>r.st!=='bought'&&(r.st==='lost'||r.gone||ended(favWhen(r,W),now));
function sweep(d,W,now){let ch=false;const cleared=[];for(const k in d.fav){const r=d.fav[k];if(!isEnded(r,W,now)){if(r.seen!==null){r.seen=null;ch=true}continue}if(r.seen===null||r.seen>now){r.seen=now;ch=true;continue}if(!r.keep&&now>=r.seen+KEEP){cleared.push(r);delete d.fav[k];ch=true}}return{ch,cleared}}
return{F,BY,FROM,find,num,plain,read,match,line,seed,merge,guide,isVague,hours,partsOf,cost,total,when,ended,started,parseBne,bneDay,empty,clean,cleanCar,load,save,exportText,importInto,isEnded,favWhen,sweep,modelKey,KEY,KEEP,ST,T:{}}})();
