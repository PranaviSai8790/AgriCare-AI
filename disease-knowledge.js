/* AgriCare AI Crop & Disease Label Parser and Multilingual Guidance */

(function () {
  const CROP_TRANSLATIONS = {
    tomato: { en: "Tomato", te: "టమోటా", hi: "टमाटर" },
    potato: { en: "Potato", te: "బంగాళదుంప", hi: "आलू" },
    pepper: { en: "Chilli / Bell Pepper", te: "మిరప / క్యాప్సికమ్", hi: "मिर्च / शिमला मिर्च" },
    chilli: { en: "Chilli", te: "మిరప", hi: "मिर्च" },
    rice: { en: "Paddy (Rice)", te: "వరి", hi: "धान (चावल)" },
    paddy: { en: "Paddy (Rice)", te: "వరి", hi: "धान (चावल)" },
    corn: { en: "Maize (Corn)", te: "మొక్కజొన్న", hi: "मक्का" },
    maize: { en: "Maize (Corn)", te: "మొక్కజొన్న", hi: "मक्का" },
    cotton: { en: "Cotton", te: "పత్తి", hi: "कपास" },
    groundnut: { en: "Groundnut", te: "వేరుశెనగ", hi: "मूंगफली" },
    peanut: { en: "Groundnut", te: "వేరుశెనగ", hi: "मूंगफली" },
    wheat: { en: "Wheat", te: "గోధుమ", hi: "गेहूँ" },
    banana: { en: "Banana", te: "అరటి", hi: "केला" },
    mango: { en: "Mango", te: "మామిడి", hi: "आम" },
    grape: { en: "Grape", te: "ద్రాక్ష", hi: "अंगूर" },
    apple: { en: "Apple", te: "ఆపిల్", hi: "सेब" },
    soybean: { en: "Soybean", te: "సోయాబీన్", hi: "सोयाबीन" },
    sugarcane: { en: "Sugarcane", te: "చెరకు", hi: "गन्ना" },
    citrus: { en: "Citrus / Orange", te: "నిమ్మ / నారింజ", hi: "नींबू / संतरा" },
    orange: { en: "Orange / Citrus", te: "నారింజ / నిమ్మ", hi: "संतरा / नींबू" },
    strawberry: { en: "Strawberry", te: "స్ట్రాబెర్రీ", hi: "स्ट्रॉबेरी" },
    peach: { en: "Peach", te: "పీచ్", hi: "आड़ू" },
    cherry: { en: "Cherry", te: "చెర్రీ", hi: "चेरी" },
    squash: { en: "Squash / Gourd", te: "గుమ్మడి / సొర", hi: "कद्दू / लौकी" }
  };

  const DISEASE_CATALOG = [
    {
      match: ["healthy"],
      isHealthy: true,
      name: { en: "Healthy Leaf", te: "ఆరోగ్యకరమైన ఆకు", hi: "स्वस्थ पत्ती" },
      advice: {
        en: "The leaf appears healthy with no visible disease spots. Continue balanced watering, regular field scouting, and recommended crop nutrition.",
        te: "ఆకుపై తెగులు మచ్చలు లేవు మరియు ఆరోగ్యంగా కనిపిస్తోంది. సమతుల్య నీటిపారుదల, క్రమం తప్పని పొలం పరిశీలన మరియు పోషకాల నిర్వహణ కొనసాగించండి.",
        hi: "पत्ती पर कोई रोग के धब्बे नहीं दिख रहे हैं और यह स्वस्थ है। संतुलित सिंचाई, नियमित खेत निरीक्षण और उचित पोषण जारी रखें।"
      }
    },
    {
      match: ["early blight"],
      name: { en: "Early Blight", te: "ముందస్తు ఆకు మాడు తెగులు", hi: "अगेती झुलसा रोग" },
      advice: {
        en: "Remove heavily infected lower leaves away from the field, avoid evening overhead irrigation, mulch soil to stop splash, and follow recommended copper/mancozeb schedule from local agri extension.",
        te: "తీవ్రంగా సోకిన కింది ఆకులను పొలం నుండి దూరంగా తీసివేయండి, సాయంత్రం పైనుండి నీరు పోయకండి, మల్చింగ్ వేయండి మరియు స్థానిక వ్యవసాయ అధికారి సూచన మేరకు నివారణ చర్యలు తీసుకోండి.",
        hi: "अधिक संक्रमित निचली पत्तियों को खेत से दूर हटाएं, शाम को ऊपर से सिंचाई न करें, मिट्टी पर मल्चिंग करें और स्थानीय कृषि सलाह के अनुसार उपचार करें।"
      }
    },
    {
      match: ["late blight"],
      name: { en: "Late Blight", te: "ఆలస్య ఆకు మాడు తెగులు", hi: "पछेती झुलसा रोग" },
      advice: {
        en: "Act quickly as late blight spreads rapidly in cool, damp weather. Prune and destroy infected foliage, improve air circulation, keep leaves dry, and consult your local agricultural officer immediately.",
        te: "చల్లని తేమ వాతావరణంలో ఈ తెగులు వేగంగా వ్యాపిస్తుంది. సోకిన ఆకులను వెంటనే నాశనం చేయండి, మొక్కల మధ్య గాలి ప్రసరణ పెంచండి మరియు తక్షణమే వ్యవసాయ నిపుణుడిని సంప్రదించండి.",
        hi: "ठंडे और नम मौसम में पछेती झुलसा तेजी से फैलता है। संक्रमित पत्तियों को तुरंत नष्ट करें, हवा का संचार बढ़ाएं और तुरंत स्थानीय कृषि अधिकारी से सलाह लें।"
      }
    },
    {
      match: ["blast"],
      name: { en: "Leaf Blast", te: "అగ్గి తెగులు (బ్లాస్ట్)", hi: "पत्ती झोंका (ब्लास्ट) रोग" },
      advice: {
        en: "Avoid excessive nitrogen fertilizer, briefly drain excess standing water, keep field bunds weed-free, and apply recommended Pseudomonas or blast-control spray as advised locally.",
        te: "అధిక నత్రజని (యూరియా) వేయకండి, పొలంలో ఎక్కువగా నిలిచిన నీటిని కొద్దిగా వదలండి, గట్లపై కలుపు తీసి స్థానిక సూచనల మేరకు నివారణ మందు వాడండి.",
        hi: "अधिक नाइट्रोजन खाद न डालें, अतिरिक्त खड़ा पानी निकालें, मेड़ों से खरपतवार हटाएं और स्थानीय कृषि सलाह अनुसार ब्लास्ट नियंत्रण उपचार करें।"
      }
    },
    {
      match: ["brown spot"],
      name: { en: "Brown Spot", te: "గోధుమ ఆకు మచ్చ తెగులు", hi: "भूरा धब्बा रोग" },
      advice: {
        en: "Brown spot often increases in nutrient-deficient or stressed fields. Check potassium and zinc balance, maintain steady moisture, and remove severely blighted leaves.",
        te: "పోషకాల లోపం ఉన్న పొలాల్లో గోధుమ మచ్చ తెగులు ఎక్కువగా కనిపిస్తుంది. పొటాష్ మరియు జింక్ లోపాన్ని సరిదిద్దండి, తేమను సమతుల్యంగా ఉంచండి.",
        hi: "पोषक तत्वों की कमी वाले खेतों में भूरा धब्बा रोग अधिक होता है। पोटाश और जिंक संतुलन जांचें, नमी बनाए रखें और अत्यधिक प्रभावित पत्तियां हटाएं।"
      }
    },
    {
      match: ["bacterial leaf blight", "bacterial blight"],
      name: { en: "Bacterial Leaf Blight", te: "బ్యాక్టీరియా ఆకు ఎండు తెగులు", hi: "जीवाणु पत्ती झुलसा रोग" },
      advice: {
        en: "Drain excess water, stop nitrogen top-dressing temporarily, prevent water flow from infected plots to healthy plots, and disinfect tools after fieldwork.",
        te: "పొలంలో నిలిచిన నీటిని బయటకు పంపండి, యూరియా వేయడం తాత్కాలికంగా ఆపండి మరియు సోకిన పొలం నీరు ఆరోగ్యకరమైన పొలాల్లోకి వెళ్లకుండా చూడండి.",
        hi: "खेत से अतिरिक्त पानी निकालें, यूरिया डालना अस्थायी रूप से रोकें और संक्रमित खेत का पानी स्वस्थ फसल में न जाने दें।"
      }
    },
    {
      match: ["bacterial spot"],
      name: { en: "Bacterial Spot", te: "బ్యాక్టీరియా మచ్చ తెగులు", hi: "जीवाणु धब्बा रोग" },
      advice: {
        en: "Avoid working among wet plants to prevent bacterial spread. Remove spotted leaves, water at the base of plants, and ask your local extension center about copper-based bactericides.",
        te: "ఆకులు తడిగా ఉన్నప్పుడు పొలంలో పనిచేయకండి. మచ్చలున్న ఆకులను తీసివేసి, వేరు వద్ద నీరు పెట్టండి మరియు రాగి ఆధారిత నివారణపై అధికారిని అడగండి.",
        hi: "गीले पौधों के बीच काम न करें ताकि संक्रमण न फैले। धब्बेदार पत्तियां हटाएं, जड़ के पास सिंचाई करें और कॉपर आधारित उपचार हेतु सलाह लें।"
      }
    },
    {
      match: ["yellow leaf curl", "leaf curl"],
      name: { en: "Leaf Curl Virus", te: "ఆకు ముడత వైరస్ తెగులు", hi: "पर्ण कुंचन (लीफ कर्ल) वायरस" },
      advice: {
        en: "Control whitefly/thrips vectors using yellow sticky traps and neem oil (3 ml/L). Rogue out severely stunted virus-infected plants early so healthy plants stay protected.",
        te: "తెల్లదోమ/తామర పురుగుల నియంత్రణకు పసుపు జిగురు అట్టలు మరియు వేప నూనె (లీటరుకు 3 మి.లీ) వాడండి. తీవ్రంగా వైరస్ సోకిన మొక్కలను తొలగించండి.",
        hi: "सफेद मक्खी और थ्रिप्स नियंत्रण के लिए पीले चिपचिपे जाल और नीम तेल (3 मिली/लीटर) का उपयोग करें। गंभीर वायरस ग्रस्त पौधे शुरुआत में ही हटा दें।"
      }
    },
    {
      match: ["mosaic virus", "mosaic"],
      name: { en: "Mosaic Virus", te: "మొజాయిక్ వైరస్ తెగులు", hi: "मोज़ेक वायरस रोग" },
      advice: {
        en: "Mosaic cannot be cured once established; remove infected plants carefully, wash hands/tools with soap water, and control aphids or whiteflies carrying the virus.",
        te: "వైరస్ సోకిన తర్వాత పూర్తిగా నయం కాదు; సోకిన మొక్కలను జాగ్రత్తగా తొలగించి, చేతులు/పరికరాలను సబ్బు నీటితో కడిగి, రసం పీల్చే పురుగులను అరికట్టండి.",
        hi: "मोज़ेक वायरस का सीधा इलाज नहीं होता; संक्रमित पौधे सावधानी से हटाएं, हाथ व औज़ार साबुन से धोएं और रस चूसक कीटों को नियंत्रित करें।"
      }
    },
    {
      match: ["leaf mold"],
      name: { en: "Leaf Mold", te: "ఆకు బూజు తెగులు", hi: "पत्ती फफूंदी (लीफ मोल्ड)" },
      advice: {
        en: "Improve spacing and airflow around plants, reduce excess humidity, water only in the morning at root level, and remove badly affected lower foliage.",
        te: "మొక్కల మధ్య గాలి ప్రసరణ పెంచండి, అధిక తేమను తగ్గించండి, ఉదయం మాత్రమే వేరు వద్ద నీరు పోసి బాగా సోకిన కింది ఆకులను తొలగించండి.",
        hi: "पौधों के बीच हवा का संचार बढ़ाएं, अधिक नमी कम करें, केवल सुबह जड़ों के पास सिंचाई करें और अधिक प्रभावित निचली पत्तियां हटाएं।"
      }
    },
    {
      match: ["septoria"],
      name: { en: "Septoria Leaf Spot", te: "సెప్టోరియా ఆకు మచ్చ తెగులు", hi: "सेप्टोरिया पत्ती धब्बा रोग" },
      advice: {
        en: "Prune infected lower leaves, apply dry straw mulch under plants, avoid wetting leaves during irrigation, and clear weeds around the crop.",
        te: "సోకిన కింది ఆకులను కత్తిరించండి, మొక్కల కింద ఎండుగడ్డి మల్చింగ్ వేయండి, ఆకులు తడవకుండా నీరు పెట్టండి మరియు కలుపు తీయండి.",
        hi: "संक्रमित निचली पत्तियां काटें, पौधों के नीचे सूखी पुआल की मल्चिंग करें, पत्तियों को गीला होने से बचाएं और खरपतवार हटाएं।"
      }
    },
    {
      match: ["target spot"],
      name: { en: "Target Spot", te: "టార్గెట్ ఆకు మచ్చ తెగులు", hi: "टारगेट स्पॉट (लक्ष्य धब्बा) रोग" },
      advice: {
        en: "Remove heavily spotted leaves, improve canopy ventilation, avoid prolonged leaf wetness, and follow crop rotation after harvest.",
        te: "మచ్చలు ఎక్కువగా ఉన్న ఆకులను తొలగించండి, పంట మధ్య గాలి తగిలేలా చూడండి మరియు పంట తర్వాత పంట మార్పిడి పాటించండి.",
        hi: "अधिक धब्बेदार पत्तियां हटाएं, पौधों में हवा का प्रवाह बढ़ाएं, पत्तियों पर लंबे समय तक नमी न रहने दें और फसल चक्र अपनाएं।"
      }
    },
    {
      match: ["spider mite", "two-spotted spider mite", "mites"],
      name: { en: "Spider Mite Damage", te: "ఎర్ర నల్లి పురుగు నష్టం", hi: "मकड़ी (माइट) कीट प्रकोप" },
      advice: {
        en: "Check undersides of leaves for fine webbing. Spray a steady water jet or neem oil/wettable sulfur as advised locally, and keep fields well-watered to reduce dust stress.",
        te: "ఆకుల కింది భాగంలో సన్నని వలలు ఉన్నాయో చూడండి. స్థానిక సూచన ప్రకారం వేప నూనె లేదా నీటి జెట్ పిచికారీ చేయండి మరియు పొలాన్ని దుమ్ము లేకుండా తేమగా ఉంచండి.",
        hi: "पत्तियों के नीचे बारीक जाला जांचें। स्थानीय सलाह अनुसार नीम तेल या पानी की फुहार का छिड़काव करें और धूल तनाव कम करने के लिए उचित नमी रखें।"
      }
    },
    {
      match: ["powdery mildew"],
      name: { en: "Powdery Mildew", te: "బూడిద తెగులు", hi: "चूर्णिल आसिता (पाउडरी मिल्ड्यू)" },
      advice: {
        en: "Remove white powdery infected shoots, improve sunlight and airflow through the canopy, and apply wettable sulfur or bio-fungicide per local recommendations.",
        te: "తెల్లని బూడిద ఉన్న కొమ్మలను తీసివేయండి, పంటకు ఎండ మరియు గాలి తగిలేలా చూసి స్థానిక సూచన మేరకు సల్ఫర్ లేదా జీవ మందు వాడండి.",
        hi: "सफेद चूर्ण वाली टहनियां हटाएं, पौधों में धूप व हवा का प्रवाह बढ़ाएं और स्थानीय सलाह अनुसार सल्फर या जैव फफूंदनाशी का उपयोग करें।"
      }
    },
    {
      match: ["downy mildew"],
      name: { en: "Downy Mildew", te: "మృదు రోమ బూజు తెగులు", hi: "मृदुरोमिल आसिता (डाउनी मिल्ड्यू)" },
      advice: {
        en: "Ensure good field drainage, avoid evening irrigation, remove lower infected leaves, and consult your local agri officer for protective control.",
        te: "పొలంలో నీరు నిలవకుండా చూడండి, సాయంత్రం నీరు పెట్టకండి, కింది సోకిన ఆకులను తీసివేసి నివారణ చర్యలపై అధికారిని సంప్రదించండి.",
        hi: "खेत में जल निकासी ठीक रखें, शाम की सिंचाई से बचें, निचली संक्रमित पत्तियां हटाएं और सुरक्षात्मक उपचार हेतु कृषि सलाह लें।"
      }
    },
    {
      match: ["common rust", "cedar apple rust", "rust"],
      name: { en: "Leaf Rust", te: "తుప్పు తెగులు (రస్ట్)", hi: "पत्ती रतुआ (रस्ट) रोग" },
      advice: {
        en: "Remove heavily rusted leaves where practical, keep weeds down, maintain balanced potash nutrition, and plant rust-tolerant hybrids next season.",
        te: "తీవ్రంగా తుప్పు పట్టిన ఆకులను తొలగించండి, కలుపు నియంత్రించండి, సమతుల్య పొటాష్ ఎరువులు వేసి వచ్చే సీజన్‌లో తట్టుకునే రకాలు నాటండి.",
        hi: "संभव हो तो अधिक रतुआ वाली पत्तियां हटाएं, खरपतवार नियंत्रित करें, संतुलित पोटाश दें और अगले मौसम में रतुआ-रोधी किस्में बोएं।"
      }
    },
    {
      match: ["northern leaf blight"],
      name: { en: "Northern Leaf Blight", te: "మొక్కజొన్న ఆకు మాడు తెగులు", hi: "उत्तरी पत्ती झुलसा रोग" },
      advice: {
        en: "Incorporate or clear infected crop residue after harvest, rotate out of maize next season, and seek local guidance if upper ear leaves show lesions early.",
        te: "కోత తర్వాత సోకిన పంట అవశేషాలను తొలగించండి, వచ్చే సీజన్‌లో పంట మార్పిడి చేయండి మరియు కంకి ఆకులపై మచ్చలు పెరిగితే నిపుణులను సంప్రదించండి.",
        hi: "कटाई के बाद संक्रमित अवशेष हटाएं या मिट्टी में दबाएं, अगले सीजन में फसल चक्र अपनाएं और ऊपरी पत्तियों पर लक्षण बढ़ने पर सलाह लें।"
      }
    },
    {
      match: ["cercospora", "gray leaf spot"],
      name: { en: "Gray Leaf Spot", te: "బూడిద ఆకు మచ్చ తెగులు", hi: "ग्रे पत्ती धब्बा रोग" },
      advice: {
        en: "Improve residue management and rotate away from continuous maize cropping. Consult your local agricultural extension center if lesions spread rapidly before tasseling.",
        te: "పంట అవశేషాలను సరిగా నిర్వహించండి మరియు వరుసగా ఒకే పంట వేయకండి. పూతకు ముందే మచ్చలు వేగంగా పెరిగితే వ్యవసాయ కేంద్రాన్ని సంప్రదించండి.",
        hi: "फसल अवशेष प्रबंधन सुधारें और लगातार मक्का न बोएं। फूल आने से पहले धब्बे तेजी से फैलने पर कृषि केंद्र से संपर्क करें।"
      }
    },
    {
      match: ["tikka"],
      name: { en: "Tikka Leaf Spot", te: "తిక్కా ఆకు మచ్చ తెగులు", hi: "टिक्का पत्ती धब्बा रोग" },
      advice: {
        en: "Remove volunteer plants, maintain adequate gypsum/phosphorus nutrition, and consult local agri advisors if lower leaflets drop early.",
        te: "స్వయంభుగా మొలిచిన మొక్కలను తీసివేయండి, జిప్సం మరియు భాస్వరం పోషకాలు అందించండి మరియు కింది ఆకులు ముందే రాలితే నిపుణుల సలహా తీసుకోండి.",
        hi: "अनचाहे पौधे हटाएं, पर्याप्त जिप्सम व फॉस्फोरस पोषण दें और निचली पत्तियां समय से पहले झड़ने पर कृषि सलाह लें।"
      }
    },
    {
      match: ["anthracnose"],
      name: { en: "Anthracnose", te: "పక్షి కన్ను / ఆంత్రాక్నోస్ తెగులు", hi: "एन्थ्रेक्नोज़ (फल व पत्ती सड़न) रोग" },
      advice: {
        en: "Remove infected leaves/fruits cleanly, improve field drainage, use clean treated seed next season, and avoid splashing water between plants.",
        te: "సోకిన ఆకులు/కాయలను శుభ్రంగా తొలగించండి, నీటి పారుదల మెరుగుపరచండి, వచ్చే సీజన్‌లో విత్తన శుద్ధి చేసి నాటండి.",
        hi: "संक्रमित पत्तियां व फल साफ तरीके से हटाएं, जल निकासी सुधारें, अगले सीजन में बीज उपचार करें और पानी के छींटों से बचाव करें।"
      }
    },
    {
      match: ["black rot"],
      name: { en: "Black Rot", te: "నల్ల కుళ్ళు తెగులు", hi: "काला सड़न (ब्लैक रॉट) रोग" },
      advice: {
        en: "Prune dead twigs, mummified fruits, and spotted leaves out of the orchard/field. Keep canopy open for sunlight and air movement.",
        te: "ఎండిన కొమ్మలు, కుళ్ళిన కాయలు మరియు మచ్చలున్న ఆకులను కత్తిరించి దూరంగా వేయండి. గాలి మరియు ఎండ తగిలేలా కత్తిరింపు చేయండి.",
        hi: "सूखी टहनियां, सड़े फल और धब्बेदार पत्तियां काटकर खेत से बाहर हटाएं। धूप और हवा के लिए छंटाई रखें।"
      }
    },
    {
      match: ["scab"],
      name: { en: "Apple Scab", te: "ఆపిల్ స్కాబ్ తెగులు", hi: "सेब स्कैब (पपड़ी) रोग" },
      advice: {
        en: "Rake and compost or remove fallen leaves to cut overwintering spores, prune dense branches, and follow local orchard spray calendars.",
        te: "రాలిన ఆకులను శుభ్రం చేయండి, దట్టమైన కొమ్మలను కత్తిరించండి మరియు స్థానిక తోటల సంరక్షణ సూచనలు పాటించండి.",
        hi: "गिरे हुए पत्तों को साफ करें ताकि फफूंद न पनपे, घनी टहनियों की छंटाई करें और स्थानीय बागवानी सलाह का पालन करें।"
      }
    },
    {
      match: ["esca"],
      name: { en: "Esca (Black Measles)", te: "ఎస్కా ద్రాక్ష తెగులు", hi: "एस्का (अंगूर छाल रोग)" },
      advice: {
        en: "Avoid large pruning cuts during wet weather, sanitize pruning shears between vines, and remove dead woody tissue cleanly.",
        te: "వర్షపు తేమ సమయంలో పెద్ద కత్తిరింపులు చేయకండి, తీగల మధ్య కత్తెరలను శుభ్రపరచండి మరియు ఎండిన కలప భాగాలను తొలగించండి.",
        hi: "गीले मौसम में बड़ी छंटाई न करें, हर बेल के बाद छंटाई के औज़ार साफ करें और मृत लकड़ी को सावधानी से हटाएं।"
      }
    },
    {
      match: ["haunglongbing", "citrus greening", "greening"],
      name: { en: "Citrus Greening (HLB)", te: "సిట్రస్ గ్రీనింగ్ తెగులు", hi: "सिट्रस ग्रीनिंग रोग" },
      advice: {
        en: "Monitor and control citrus psyllid insects, use certified disease-free nursery saplings, and verify symptomatic trees with your local horticulture officer.",
        te: "సిట్రస్ సిల్లిడ్ పురుగులను అరికట్టండి, ధృవీకరించిన ఆరోగ్యకరమైన నర్సరీ మొక్కలే నాటండి మరియు ఉద్యానవన అధికారిని సంప్రదించండి.",
        hi: "सिट्रस सिला कीट की निगरानी व नियंत्रण करें, प्रमाणित रोग-मुक्त पौधे लगाएं और संदिग्ध पेड़ों की जांच बागवानी अधिकारी से कराएं।"
      }
    },
    {
      match: ["background", "unknown", "none", "no leaf"],
      isBackground: true,
      name: { en: "Unclear / Background Image", te: "అస్పష్టమైన / నేపథ్య చిత్రం", hi: "अस्पष्ट / पृष्ठभूमि छवि" },
      advice: {
        en: "No clear crop leaf was detected in the frame. Hold the camera closer to a single leaf in bright daylight with a plain background and try again.",
        te: "చిత్రంలో స్పష్టమైన పంట ఆకు కనిపించలేదు. మంచి వెలుతురులో ఒకే ఆకుకు దగ్గరగా కెమెరా ఉంచి మళ్ళీ ప్రయత్నించండి.",
        hi: "फोटो में फसल की साफ पत्ती स्पष्ट नहीं दिखी। तेज दिन की रोशनी में एक पत्ती के पास कैमरा रखकर दोबारा प्रयास करें।"
      }
    }
  ];

  function humanizeToken(text) {
    return String(text || "")
      .replace(/___/g, " ")
      .replace(/[_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  function findCropEntry(textLower) {
    for (const [key, value] of Object.entries(CROP_TRANSLATIONS)) {
      const regex = new RegExp(`\\b${key}\\b`, "i");
      if (regex.test(textLower)) {
        return { key, names: value };
      }
    }
    return null;
  }

  function findDiseaseEntry(textLower) {
    for (const item of DISEASE_CATALOG) {
      if (item.match.some((kw) => textLower.includes(kw))) {
        return item;
      }
    }
    return null;
  }

  function resolvePrediction(rawClassName) {
    const raw = String(rawClassName || "").trim() || "Unknown";
    let rawCropPart = "";
    let rawConditionPart = raw;

    if (raw.includes("___")) {
      const parts = raw.split("___");
      rawCropPart = parts[0];
      rawConditionPart = parts.slice(1).join(" ");
    } else if (raw.includes(" - ")) {
      const parts = raw.split(" - ");
      rawCropPart = parts[0];
      rawConditionPart = parts.slice(1).join(" ");
    } else if (raw.includes(":")) {
      const parts = raw.split(":");
      rawCropPart = parts[0];
      rawConditionPart = parts.slice(1).join(" ");
    }

    const combinedLower = raw.replace(/[_(),]+/g, " ").toLowerCase();
    const cropMatch = findCropEntry(rawCropPart ? rawCropPart.replace(/[_(),]+/g, " ").toLowerCase() : combinedLower)
      || findCropEntry(combinedLower);

    if (!rawCropPart && cropMatch) {
      rawConditionPart = raw.replace(new RegExp(cropMatch.key, "i"), "").trim() || raw;
    }

    const conditionLower = rawConditionPart.replace(/[_(),]+/g, " ").toLowerCase();
    const diseaseMatch = findDiseaseEntry(conditionLower) || findDiseaseEntry(combinedLower);

    const cropDisplay = cropMatch
      ? cropMatch.names
      : rawCropPart
        ? { en: humanizeToken(rawCropPart), te: humanizeToken(rawCropPart), hi: humanizeToken(rawCropPart) }
        : { en: "Crop Leaf", te: "పంట ఆకు", hi: "फसल पत्ती" };

    const cleanCondition = humanizeToken(rawConditionPart) || humanizeToken(raw);
    const diseaseDisplay = diseaseMatch
      ? diseaseMatch.name
      : { en: cleanCondition, te: cleanCondition, hi: cleanCondition };

    const fullLabel = diseaseMatch && diseaseMatch.isBackground
      ? diseaseDisplay
      : {
          en: cropMatch ? `${cropDisplay.en} — ${diseaseDisplay.en}` : diseaseDisplay.en,
          te: cropMatch ? `${cropDisplay.te} — ${diseaseDisplay.te}` : diseaseDisplay.te,
          hi: cropMatch ? `${cropDisplay.hi} — ${diseaseDisplay.hi}` : diseaseDisplay.hi
        };

    const advice = diseaseMatch
      ? diseaseMatch.advice
      : {
          en: `Detected class "${cleanCondition}". Inspect neighboring plants, remove severely damaged leaves if spreading, avoid excess leaf moisture, and confirm treatment locally before spraying.`,
          te: `"${cleanCondition}" గుర్తించబడింది. పక్క మొక్కలను పరిశీలించండి, వ్యాపిస్తున్న ఆకులను తొలగించండి మరియు పిచికారీకి ముందు స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.`,
          hi: `"${cleanCondition}" की पहचान हुई है। आसपास के पौधों की जांच करें, फैलती प्रभावित पत्तियां हटाएं और छिड़काव से पहले स्थानीय कृषि अधिकारी से पुष्टि करें।`
        };

    return {
      rawClassName: raw,
      crop: cropDisplay,
      disease: diseaseDisplay,
      label: fullLabel,
      advice,
      isHealthy: Boolean(diseaseMatch && diseaseMatch.isHealthy),
      isBackground: Boolean(diseaseMatch && diseaseMatch.isBackground)
    };
  }

  window.AgriDiseaseKnowledge = {
    resolvePrediction
  };
})();
