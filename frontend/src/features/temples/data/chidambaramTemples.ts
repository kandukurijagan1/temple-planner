import type { Temple } from '@/types/temple';

/**
 * Initial Chidambaram-region temple directory (9 temples within ~50 km of Chidambaram).
 *
 * Data integrity policy:
 * - Coordinates are cross-checked from Wikipedia/Wikidata geographic records.
 * - Visiting hours are reference schedules published on public temple guides and
 *   always flagged with local-confirmation notes because festival/eclipse days vary.
 * - Images are local representative architectural artwork generated for offline/APK
 *   reliability and labeled as illustrative (not official HR&CE photographs).
 * - Actual road distances and ETAs are NEVER stored here; they must be computed
 *   dynamically by the backend Google Routes API service (Phase 5+).
 */
export const CHIDAMBARAM_TEMPLES: Temple[] = [
  {
    id: 'chidambaram-nataraja',
    slug: 'chidambaram-nataraja-temple',
    name: 'Chidambaram Nataraja Temple',
    alternativeNames: ['Thillai Nataraja Temple', 'Chidambara Sabhai', 'Koil'],
    deity: 'Lord Nataraja (Shiva as Cosmic Dancer)',
    deityTradition: 'shiva',
    consort: 'Goddess Sivakami Amman (Sivakami Sundari)',
    templeType: 'Pancha Bhoota Stalam (Akasha / Space)',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.4000,
    longitude: 79.6939,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Town-center complex reference (11.4000° N, 79.6939° E). Verify exact gopuram gate on map.',
    entryInfo: 'Free general darshan; special pooja ticket details unverified — confirm at temple office.',
    suggestedVisitMinutes: 90,
    facilities: ['parking', 'drinking_water', 'restrooms', 'footwear_stand', 'wheelchair_partial', 'accommodation_nearby'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '12:00',
        note: 'Ritual abhishekam intervals vary slightly across the 6 daily kalams.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '17:00',
        closes: '22:00',
        note: 'Concludes with Ardha Jamam night ritual.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Arudra Darshan (Thiruvadhirai)',
        tamilMonthOrPeriod: 'Margazhi (Dec–Jan)',
        significance: 'Major annual festival featuring processional chariots and cosmic dance worship.',
      },
      {
        name: 'Ani Thirumanjanam',
        tamilMonthOrPeriod: 'Ani (Jun–Jul)',
        significance: 'Grand ceremonial abhishekam and public darshan at the Raja Sabha.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia / Wikimedia GeoData',
        url: 'https://en.wikipedia.org/wiki/Nataraja_Temple,_Chidambaram',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-nataraja.jpg',
        alt: 'Representative Chola granite temple courtyard with golden sanctum silhouette at dusk',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
      {
        src: '/images/temple-mandapam.jpg',
        alt: 'Sunlit carved stone pillared mandapam corridor',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork',
      },
    ],
    tags: ['Pancha Bhoota', 'Paadal Petra Stalam', 'Chola Heritage', 'Featured'],
    featured: true,
    popularRank: 1,
    translations: {
      en: {
        name: 'Chidambaram Nataraja Temple',
        shortDescription:
          'Ancient Shaivite complex honoring Shiva as Ananda Tandava Nataraja, representing the element of space (Akasha).',
        history:
          'Chidambaram grew into a defining spiritual and architectural center under the medieval Chola dynasty, with major patronage across centuries and continuous worship in the Shaiva Siddhanta tradition.',
        mythology:
          'Celebrated as the site of the Chidambara Rahasyam (the secret of formless space behind the golden veil) and the legendary cosmic dance contest between Lord Shiva and Goddess Kali.',
        architecture:
          'Four towering cardinal gopurams depict the 108 karanas of Bharatanatyam. The inner Kanaka Sabha bears a famed gilded roof, alongside the vast Shivaganga sacred tank and thousand-pillar hall.',
        significance:
          'One of the five Pancha Bhoota Stalams representing Akasha (ether/space) and revered simply as "Koil" (The Temple) in Tamil Shaivism.',
        address: 'South Car Street, Chidambaram, Cuddalore District, Tamil Nadu 608001',
        timingNote: 'Reference hours only; darshan closures shift during daily abhishekams and festivals.',
      },
      ta: {
        name: 'சிதம்பரம் நடராஜர் கோவில்',
        shortDescription:
          'ஆகாய தலமான பஞ்சபூதத் தலங்களில் ஒன்றான, ஆனந்த தாண்டவ மூர்த்தி ஸ்ரீ நடராஜர் அருள்பாலிக்கும் பழமையான கோவில்.',
        history:
          'சோழ மன்னர்களின் காலத்தில் பெரும் சிறப்பு பெற்ற சிதம்பரம், சைவ சித்தாந்த மரபில் மிக முக்கிய ஆன்மீக மற்றும் கட்டிடக்கலை மையமாக விளங்குகிறது.',
        mythology:
          'உருவமற்ற ஆகாயத் தத்துவத்தை உணர்த்தும் சிதம்பர ரகசியம் மற்றும் சிவபெருமானும் காளியும் ஆடிய தாண்டவப் போட்டியுடன் தொடர்புடைய தலம்.',
        architecture:
          'நான்கு திசைகளிலும் அமைந்த உயர்ந்த கோபுரங்களில் 108 பரதநாட்டிய கரணங்கள் செதுக்கப்பட்டுள்ளன. பொற்கூரை வேய்ந்த கனக சபையும் சிவகங்கை தீர்த்தமும் சிறப்புமிக்கவை.',
        significance:
          'சைவ மரபில் "கோவில்" என்றே அழைக்கப்படும் தலம்; பஞ்சபூதத் தலங்களில் ஆகாயத் தத்துவத்தைக் குறிக்கிறது.',
        address: 'தெற்கு ரத வீதி, சிதம்பரம், கடலூர் மாவட்டம், தமிழ்நாடு 608001',
        timingNote: 'இது பொதுக் குறிப்பு நேரம் மட்டுமே; அபிஷேகம் மற்றும் திருவிழா நாட்களில் மாற்றம் இருக்கலாம்.',
      },
      te: {
        name: 'చిదంబరం నటరాజ ఆలయం',
        shortDescription:
          'ఆకాశ తత్వాన్ని సూచించే పంచభూత క్షేత్రాలలో ఒకటైన, ఆనంద తాండవ మూర్తి శ్రీ నటరాజ స్వామి ప్రాచీన ఆలయం.',
        history:
          'చోళ రాజుల కాలంలో ప్రముఖ ఆధ్యాత్మిక, వాస్తుశిల్ప కేంద్రంగా అభివృద్ధి చెంది, శైవ సిద్ధాంత సంప్రదాయంలో విశిష్ట స్థానాన్ని పొందింది.',
        mythology:
          'నిరాకార ఆకాశ తత్వాన్ని చూపే చిదంబర రహస్యం మరియు శివ-కాళీల మధ్య జరిగిన కాస్మిక్ నాట్య పోటీకి ప్రసిద్ధి చెందిన క్షేత్రం.',
        architecture:
          'నాలుగు దిక్కుల గోపురాలపై 108 భరతనాట్య కరణాలు చెక్కబడి ఉన్నాయి. బంగారు కప్పుతో కూడిన కనకసభ మరియు శివగంగ కోనేరు ప్రధాన ఆకర్షణలు.',
        significance:
          'తమిళ శైవ సంప్రదాయంలో "కోయిల్" (ప్రధాన ఆలయం) అని పిలువబడుతుంది; పంచభూత లింగాలలో ఆకాశ లింగం.',
        address: 'సౌత్ కార్ స్ట్రీట్, చిదంబరం, కడలూరు జిల్లా, తమిళనాడు 608001',
        timingNote: 'ఇది సాధారణ సూచన సమయం మాత్రమే; అభిషేకాలు మరియు ఉత్సవ రోజులలో మార్పులు ఉండవచ్చు.',
      },
    },
  },
  {
    id: 'thillai-kali-amman',
    slug: 'thillai-kali-amman-temple',
    name: 'Thillai Kali Amman Temple',
    alternativeNames: ['Thillai Amman Temple', 'Vadabhadra Kali Temple'],
    deity: 'Goddess Thillai Kali / Brahma Chamundeeswari',
    deityTradition: 'shakti',
    consort: null,
    templeType: 'Shakti Guardian Shrine',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.4065,
    longitude: 79.6948,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Northern Chidambaram precinct reference (11.4065° N, 79.6948° E).',
    entryInfo: 'Free general entry; confirm special archana fees locally.',
    suggestedVisitMinutes: 45,
    facilities: ['parking', 'drinking_water', 'footwear_stand', 'prasad_counter'],
    timings: [
      {
        session: 'morning',
        opens: '06:30',
        closes: '12:00',
        note: 'Some guides note open hours extending to 13:00 on select days.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:30',
        closes: '20:30',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Vaikasi Utsavam',
        tamilMonthOrPeriod: 'Vaikasi (May–Jun)',
        significance: 'Annual temple festival dedicated to Goddess Thillai Kali.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Thillai Kali Temple',
        url: 'https://en.wikipedia.org/wiki/Thillai_Kali_Temple,_Chidambaram',
        checkedAt: '2026-12-21',
      },
      {
        label: 'Dinamalar Temple Guide (timings reference)',
        url: 'https://temple.dinamalar.com/',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-kali.jpg',
        alt: 'Representative South Indian Shakti temple gopuram in warm dawn amber light',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Shakti', 'Chidambaram Precinct', 'Featured'],
    featured: true,
    popularRank: 2,
    translations: {
      en: {
        name: 'Thillai Kali Amman Temple',
        shortDescription:
          'Fierce eight-armed Vadabhadra Kali and serene four-faced Brahma Chamundeeswari enshrined at Chidambaram’s northern boundary.',
        history:
          'Historically associated with the medieval Chola era and deeply intertwined with the sacred geography of Chidambaram.',
        mythology:
          'Tradition holds that after losing the cosmic dance contest to Shiva’s Urdhva Tandavam, Goddess Kali took up her guardian abode on the northern edge of Thillai forest.',
        architecture:
          'Houses both the east-facing eight-armed Ugra Kali and the peaceful west-facing four-faced Brahma Chamundeeswari, plus shrines to Saraswati (Veena Vidyambigai) and a female-form Dakshinamurthy.',
        significance:
          'Pilgrims traditionally visit Thillai Kali Amman to complete the sacred Chidambaram circuit.',
        address: 'Thillai Kali Amman Kovil Street, Chidambaram, Cuddalore District, Tamil Nadu 608001',
        timingNote: 'Reference hours only; verify locally on Fridays, Pournami, and festival days.',
      },
      ta: {
        name: 'தில்லை காளியம்மன் கோவில்',
        shortDescription:
          'சிதம்பரத்தின் வடக்கு எல்லையில் எட்டுக் கரங்களுடைய வடபத்ர காளியும் நான்கு முக பிரம்ம சாமுண்டீஸ்வரியும் அருள்பாலிக்கும் சக்தி தலம்.',
        history:
          'சோழர் கால வரலாற்றுடனும் தில்லை வனக் காவல் மரபுடனும் இணைந்த முக்கிய சக்தி கோவில்.',
        mythology:
          'ஊர்த்வ தாண்டவப் போட்டிக்குப் பிறகு காளியம்மன் தில்லையின் வடக்கு எல்லையில் காவல் தெய்வமாக அமர்ந்ததாகத் தலபுராணம் கூறுகிறது.',
        architecture:
          'கிழக்கு நோக்கிய உக்கிர காளி, மேற்கு நோக்கிய சாந்தமான பிரம்ம சாமுண்டீஸ்வரி, வீணா வித்யாம்பிகை சந்நிதிகள் உள்ளன.',
        significance:
          'சிதம்பரம் யாத்திரையில் தவறாமல் தரிசிக்கப்படும் காவல் தெய்வ ஆலயம்.',
        address: 'தில்லை காளியம்மன் கோவில் தெரு, சிதம்பரம், கடலூர் மாவட்டம், தமிழ்நாடு 608001',
        timingNote: 'வெள்ளி, பௌர்ணமி மற்றும் திருவிழா நாட்களில் நேர மாற்றம் ஏற்படலாம்.',
      },
      te: {
        name: 'తిల్లై కాళీ అమ్మన్ ఆలయం',
        shortDescription:
          'చిదంబరం ఉత్తర సరిహద్దులో అష్టభుజ వడభద్ర కాళి మరియు శాంత స్వరూపిణి బ్రహ్మ చాముండీశ్వరి కొలువై ఉన్న శక్తి పీఠం.',
        history:
          'చోళ కాలపు చరిత్రతో మరియు చిదంబరం క్షేత్ర రక్షణ సంప్రదాయంతో అనుబంధం కలిగిన ఆలయం.',
        mythology:
          'శివునితో జరిగిన నాట్య పోటీ అనంతరం కాళీమాత తిల్లై వన ఉత్తర సరిహద్దులో రక్షక దేవతగా వెలిసిందని పురాణ గాథ.',
        architecture:
          'తూర్పు ముఖంగా ఉగ్ర కాళి, పడమర ముఖంగా నాలుగు ముఖాల బ్రహ్మ చాముండీశ్వరి మరియు వీణా విద్యాంబిక సన్నిధులు ఉన్నాయి.',
        significance:
          'చిదంబరం యాత్రలో దర్శించాల్సిన ముఖ్యమైన రక్షక దేవత ఆలయం.',
        address: 'తిల్లై కాళీ అమ్మన్ కోవిల్ స్ట్రీట్, చిదంబరం, కడలూరు జిల్లా, తమిళనాడు 608001',
        timingNote: 'ఇది సూచన సమయం మాత్రమే; శుక్రవారాలు మరియు ఉత్సవాలలో సమయాలు మారవచ్చు.',
      },
    },
  },
  {
    id: 'vaitheeswaran-koil',
    slug: 'vaitheeswaran-koil',
    name: 'Vaitheeswaran Koil',
    alternativeNames: ['Vaidyanathaswamy Temple', 'Pullirukkuvelur'],
    deity: 'Lord Vaidyanathar (Shiva as Divine Healer)',
    deityTradition: 'shiva',
    consort: 'Goddess Thaiyalnayaki (Balambika)',
    templeType: 'Navagraha Stalam (Mars / Angaraka)',
    district: 'Mayiladuthurai',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.1950,
    longitude: 79.7142,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.1950° N, 79.7142° E).',
    entryInfo: 'Free general darshan; confirm archana and ticket counters on site.',
    suggestedVisitMinutes: 60,
    facilities: ['parking', 'drinking_water', 'restrooms', 'footwear_stand', 'prasad_counter', 'accommodation_nearby'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '13:00',
        note: 'Some schedules list morning closing at 12:30.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:00',
        closes: '21:00',
        note: 'Often closes around 20:30 on regular weekdays.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Thai Poosam & Panguni Uthiram',
        tamilMonthOrPeriod: 'Thai / Panguni (Jan–Apr)',
        significance: 'Major festivals celebrating Lord Selva Muthukumaran and Lord Vaidyanathar.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Vaitheeswaran Koil',
        url: 'https://en.wikipedia.org/wiki/Vaitheeswaran_Koil',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-tank.jpg',
        alt: 'Representative South Indian stepped temple sacred water tank reflecting a stone gopuram',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Navagraha', 'Mars (Sevvai)', 'Paadal Petra Stalam', 'Featured'],
    featured: true,
    popularRank: 3,
    translations: {
      en: {
        name: 'Vaitheeswaran Koil',
        shortDescription:
          'Famed healing shrine of Lord Vaidyanathar and Navagraha temple associated with planet Mars (Angaraka / Sevvai).',
        history:
          'Revered in Tevaram hymns as Pullirukkuvelur, the temple has drawn devotees seeking health and spiritual solace for centuries.',
        mythology:
          'Associated with Jatayu, Rig Veda, Murugan, and Surya praying here; Lord Shiva is worshipped as the celestial physician accompanied by Goddess Thaiyalnayaki carrying medicinal oil.',
        architecture:
          'Features soaring gopurams, spacious concentric prakarams, the Siddhamirtham sacred tank, and prominent sub-shrines for Selva Muthukumaran and Angaraka.',
        significance:
          'One of the nine Navagraha temples of Tamil Nadu dedicated to Mars (Sevvai) and a noted hub for traditional Nadi astrology.',
        address: 'Vaitheeswarankoil, Sirkazhi Taluk, Mayiladuthurai District, Tamil Nadu 609117',
        timingNote: 'Reference hours only; crowd volume peaks on Tuesdays (Sevvai).',
      },
      ta: {
        name: 'வைத்தீஸ்வரன் கோவில்',
        shortDescription:
          'நோய் தீர்க்கும் வைத்தியநாதப் பெருமானும் செவ்வாய் (அங்காரகன்) வழிபாட்டிற்குப் பிரசித்தி பெற்ற நவக்கிரகத் தலமும்.',
        history:
          'தேவாரத்தில் புள்ளிருக்குவேளூர் எனப் பாடப்பெற்ற மிகப் பழமையான சைவத் திருத்தலம்.',
        mythology:
          'ஜடாயு, முருகன், சூரியன் ஆகியோர் வழிபட்டதாகக் கருதப்படும் தலம்; தையல்நாயகி அம்மன் தைலப் பாத்திரத்துடன் அருள்கிறார்.',
        architecture:
          'பரந்த பிராகாரங்கள், சித்தாமிர்த தீர்த்தம், செல்வமுத்துக்குமாரர் மற்றும் அங்காரகர் சந்நிதிகள் சிறப்புற அமைந்துள்ளன.',
        significance:
          'தமிழக நவக்கிரகத் தலங்களில் செவ்வாய்க்கு உரிய முதன்மைத் தலம்; நாடி ஜோதிடத்திற்கும் பெயர்பெற்றது.',
        address: 'வைத்தீஸ்வரன் கோவில், சீர்காழி வட்டம், மயிலாடுதுறை மாவட்டம், தமிழ்நாடு 609117',
        timingNote: 'பொதுக் குறிப்பு நேரம் மட்டுமே; செவ்வாய்க்கிழமைகளில் கூட்டம் அதிகமாக இருக்கும்.',
      },
      te: {
        name: 'వైదీశ్వరన్ కోయిల్',
        shortDescription:
          'వ్యాధి నివారకుడు వైద్యనాథ స్వామి మరియు కుజ (అంగారక) గ్రహానికి అంకితమైన ప్రసిద్ధ నవగ్రహ క్షేత్రం.',
        history:
          'తేవారం స్తోత్రాలలో పుళ్ళిరుక్కువేళూరుగా కీర్తించబడిన ప్రాచీన శైవ పుణ్యక్షేత్రం.',
        mythology:
          'జటాయువు, సుబ్రహ్మణ్యుడు, సూర్యుడు ఆరాధించిన క్షేత్రం; తైయల్నాయకి అమ్మవారు ఔషధ తైలంతో దర్శనమిస్తారు.',
        architecture:
          'విశాలమైన ప్రాకారాలు, సిద్ధామృత కోనేరు, సెల్వ ముత్తుకుమారన్ మరియు అంగారక ఉప ఆలయాలు ఉన్నాయి.',
        significance:
          'తమిళనాడు నవగ్రహ ఆలయాలలో కుజ (అంగారక) గ్రహానికి సంబంధించిన ప్రధాన ఆలయం.',
        address: 'వైదీశ్వరన్ కోయిల్, సీర్కాళి తాలూకా, మయిలాడుతురై జిల్లా, తమిళనాడు 609117',
        timingNote: 'సూచన సమయం మాత్రమే; మంగళవారాలలో భక్తుల రద్దీ ఎక్కువగా ఉంటుంది.',
      },
    },
  },
  {
    id: 'sattanathar-sirkazhi',
    slug: 'sattanathar-temple-sirkazhi',
    name: 'Sattanathar Temple, Sirkazhi',
    alternativeNames: ['Brahmapureeswarar Temple', 'Thoniappar Temple', 'Sattainathar'],
    deity: 'Lord Brahmapureeswarar / Thoniappar / Sattainathar',
    deityTradition: 'shiva',
    consort: 'Goddess Thirunilainayaki (Periyanayaki)',
    templeType: 'Three-Tier Paadal Petra Stalam',
    district: 'Mayiladuthurai',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.2380,
    longitude: 79.7392,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.2380° N, 79.7392° E).',
    entryInfo: 'Free general darshan; upper Sattainathar shrine follows restricted schedules.',
    suggestedVisitMinutes: 60,
    facilities: ['parking', 'drinking_water', 'restrooms', 'footwear_stand'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '13:00',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:00',
        closes: '21:00',
        note: 'Upper Sattainathar shrine is traditionally opened during Friday evenings (~16:30–20:30).',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Thirumulaippal Festival',
        tamilMonthOrPeriod: 'Chithirai (Apr–May)',
        significance: 'Commemorates child-saint Thirugnanasambandar receiving divine milk at the tank.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Sattanathar Temple',
        url: 'https://en.wikipedia.org/wiki/Sattanathar_temple,_Sirkazhi',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-mandapam.jpg',
        alt: 'Representative carved granite pillared mandapam corridor in warm golden light',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Paadal Petra Stalam', 'Three-Tier Architecture', 'Thirugnanasambandar'],
    featured: false,
    popularRank: 4,
    translations: {
      en: {
        name: 'Sattanathar Temple, Sirkazhi',
        shortDescription:
          'Unique three-level Shiva temple and birthplace of child-saint Thirugnanasambandar, featuring Brahmapureeswarar, Thoniappar, and Sattainathar.',
        history:
          'Celebrated as the sacred site where 7th-century Shaiva saint Thirugnanasambandar began composing Tevaram hymns.',
        mythology:
          'According to legend, Goddess Parvati fed divine milk (gnana pal) to the young Sambandar beside the Brahma Theertham tank.',
        architecture:
          'Rare vertical shrine arrangement: Brahmapureeswarar at ground level, Thoniappar (with Uma Maheswarar) on the middle tier, and Bhairava-form Sattainathar at the summit.',
        significance:
          'Revered as one of the foremost Paadal Petra Stalams of the Cauvery delta region.',
        address: 'Sannadhi Street, Sirkazhi, Mayiladuthurai District, Tamil Nadu 609110',
        timingNote: 'Upper tier Sattainathar access has separate timings; confirm locally before Friday visits.',
      },
      ta: {
        name: 'சட்டைநாதர் கோவில், சீர்காழி',
        shortDescription:
          'மூன்று அடுக்குகளாக அமைந்த சிவாலயம் மற்றும் திருஞானசம்பந்தர் ஞானப்பால் உண்ட திருத்தலம்.',
        history:
          'ஏழாம் நூற்றாண்டு நாயன்மார் திருஞானசம்பந்தர் தேவாரம் பாடி அருளிய சிறப்புமிக்க தலம்.',
        mythology:
          'பிரம்ம தீர்த்தக் கரையில் உமையம்மை திருஞானசம்பந்தருக்கு ஞானப்பால் ஊட்டிய புராண நிகழ்வு இத்தலத்துடன் இணைந்தது.',
        architecture:
          'கீழ்தளத்தில் பிரம்மபுரீஸ்வரர், நடுதளத்தில் தோணியப்பர், மேல்தளத்தில் சட்டைநாதர் என மூன்று நிலைகளில் சந்நிதிகள் உள்ளன.',
        significance:
          'காவிரி டெல்டாவின் மிக முக்கியமான பாடல் பெற்ற தலங்களில் ஒன்றாகும்.',
        address: 'சந்நிதி தெரு, சீர்காழி, மயிலாடுதுறை மாவட்டம், தமிழ்நாடு 609110',
        timingNote: 'மேல்தள சட்டைநாதர் தரிசனத்திற்கு தனி நேரக் கட்டுப்பாடு உண்டு; உள்ளூரில் உறுதிசெய்யவும்.',
      },
      te: {
        name: 'సట్టనాథర్ ఆలయం, సీర్కాళి',
        shortDescription:
          'మూడు అంతస్తుల అరుదైన శివాలయం మరియు తిరుజ్ఞానసంబంధర్ జ్ఞానక్షీరం స్వీకరించిన పుణ్యక్షేత్రం.',
        history:
          '7వ శతాబ్దపు శైవ భక్తుడు తిరుజ్ఞానసంబంధర్ తేవారం స్తోత్రాలు ఆలపించిన ప్రసిద్ధ స్థలం.',
        mythology:
          'బ్రహ్మ తీర్థం వద్ద పార్వతీదేవి బాలుడైన సంబంధర్‌కు జ్ఞానపాలను అనుగ్రహించినట్లు పురాణం చెబుతుంది.',
        architecture:
          'కింది అంతస్తులో బ్రహ్మపురీశ్వరర్, మధ్యలో తోణియప్పర్, పై అంతస్తులో సట్టనాథర్ (భైరవ) దర్శనమిస్తారు.',
        significance:
          'కావేరి డెల్టా ప్రాంతంలోని అత్యంత పవిత్రమైన పాడల్ పెట్ర స్థలాలలో ఒకటి.',
        address: 'సన్నిధి స్ట్రీట్, సీర్కాళి, మయిలాడుతురై జిల్లా, తమిళనాడు 609110',
        timingNote: 'పై అంతస్తు సట్టనాథర్ దర్శనానికి ప్రత్యేక సమయాలు ఉన్నాయి; స్థానికంగా ధృవీకరించండి.',
      },
    },
  },
  {
    id: 'gangaikonda-cholapuram',
    slug: 'gangaikonda-cholapuram-brihadeeswarar',
    name: 'Gangaikonda Cholapuram Brihadeeswarar Temple',
    alternativeNames: ['Gangaikondacholeswarar Temple', 'Periya Kovil'],
    deity: 'Lord Brihadeeswarar (Gangaikondacholeswarar)',
    deityTradition: 'shiva',
    consort: 'Goddess Periyanayaki (Brihannayaki)',
    templeType: 'UNESCO Great Living Chola Temple',
    district: 'Ariyalur',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.2064,
    longitude: 79.4483,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.2064° N, 79.4483° E).',
    entryInfo: 'ASI protected monument; open general entry without darshan fee (verify locally).',
    suggestedVisitMinutes: 90,
    facilities: ['parking', 'drinking_water', 'restrooms', 'wheelchair_partial'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '12:00',
        verified: false,
        sourceName: 'Public heritage/temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:00',
        closes: '20:00',
        verified: false,
        sourceName: 'Public heritage/temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Aipassi Annabhishekam',
        tamilMonthOrPeriod: 'Aipassi (Oct–Nov)',
        significance: 'Annual grand rice-covering ritual of the monumental Shiva lingam.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Brihadisvara Temple, Gangaikonda Cholapuram',
        url: 'https://en.wikipedia.org/wiki/Brihadisvara_Temple,_Gangaikonda_Cholapuram',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-vimana.jpg',
        alt: 'Representative monumental Chola granite vimana rising above emerald lawns in morning light',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['UNESCO Heritage', 'Chola Architecture', 'Featured'],
    featured: true,
    popularRank: 5,
    translations: {
      en: {
        name: 'Gangaikonda Cholapuram Brihadeeswarar Temple',
        shortDescription:
          'UNESCO World Heritage Chola masterpiece built by Rajendra Chola I in the 11th century, crowned by a graceful curved granite vimana.',
        history:
          'Completed around 1035 CE to mark Rajendra Chola I’s victory march to the Ganges river, serving as the imperial Chola capital for over two centuries.',
        mythology:
          'A monumental Shiva temple consecrated with waters brought from the sacred Ganges, featuring iconic sculptures including Chandikeswara receiving the royal garland.',
        architecture:
          'Celebrated for its gracefully contoured nine-story vimana (~55 m), towering monolith Shiva lingam, massive Nandi courtyard sculpture, and sculptural precision.',
        significance:
          'Inscribed as part of the UNESCO Great Living Chola Temples alongside Thanjavur and Darasuram.',
        address: 'Gangaikonda Cholapuram, Jayankondam, Ariyalur District, Tamil Nadu 612901',
        timingNote: 'Heritage monument hours are general references; verify locally before late-evening visits.',
      },
      ta: {
        name: 'கங்கைகொண்ட சோழபுரம் பிரகதீஸ்வரர் கோவில்',
        shortDescription:
          'முதலாம் ராஜேந்திர சோழனால் 11-ஆம் நூற்றாண்டில் கட்டப்பட்ட யுனெஸ்கோ உலக பாரம்பரிய சோழர் கலைக் கோவில்.',
        history:
          'கங்கை வரை சென்ற வெற்றியின் நினைவாக கி.பி. 1035 அளவில் எழுப்பப்பட்டு, சோழப் பேரரசின் தலைநகராகத் திகழ்ந்தது.',
        mythology:
          'புனித கங்கை நீரால் அபிஷேகம் செய்யப்பட்டுப் பிரதிஷ்டை செய்யப்பட்ட பெருங்கோவில்.',
        architecture:
          'மென்மையான வளைவுடன் கூடிய ஒன்பது நிலை விமானம், மிகப் பெரிய சிவலிங்கம் மற்றும் நந்தி சிற்பம் உலகப் புகழ் பெற்றவை.',
        significance:
          'யுனெஸ்கோவால் அங்கீகரிக்கப்பட்ட “மகா சோழர் கோவில்கள்” வரிசையில் முக்கிய இடம் பெறுகிறது.',
        address: 'கங்கைகொண்ட சோழபுரம், ஜெயங்கொண்டம், அரியலூர் மாவட்டம், தமிழ்நாடு 612901',
        timingNote: 'பொதுக் குறிப்பு நேரம் மட்டுமே; மாலை நேரப் பார்வைக்கு முன்கூட்டியே உறுதிசெய்யவும்.',
      },
      te: {
        name: 'గంగైకొండ చోళపురం బృహదీశ్వర ఆలయం',
        shortDescription:
          '11వ శతాబ్దంలో రాజేంద్ర చోళుడు నిర్మించిన యునెస్కో ప్రపంచ వారసత్వ చోళ వాస్తుశిల్ప అద్భుతం.',
        history:
          'గంగా నది వరకు చేసిన విజయ యాత్రకు స్మారకంగా సుమారు క్రీ.శ. 1035లో నిర్మించబడి, చోళ రాజధానిగా విరాజిల్లింది.',
        mythology:
          'గంగా నది పవిత్ర జలాలతో ప్రతిష్ఠించబడిన మహా శివాలయం.',
        architecture:
          'సౌందర్యవంతమైన వంపు తిరిగిన తొమ్మిది అంతస్తుల విమానం, భారీ శివలింగం మరియు విశాల నంది శిల్పం ప్రధాన విశేషాలు.',
        significance:
          'తంజావూరు, దారాసురంలతో పాటు యునెస్కో గ్రేట్ లివింగ్ చోళ టెంపుల్స్ జాబితాలో చేరింది.',
        address: 'గంగైకొండ చోళపురం, జయంకొండం, అరియలూరు జిల్లా, తమిళనాడు 612901',
        timingNote: 'సూచన సమయం మాత్రమే; సాయంత్రం సందర్శనకు ముందు స్థానికంగా నిర్ధారించుకోండి.',
      },
    },
  },
  {
    id: 'srimushnam-bhuvaraha',
    slug: 'srimushnam-bhuvaraha-swamy-temple',
    name: 'Srimushnam Bhuvaraha Swamy Temple',
    alternativeNames: ['Bhuvarahaswamy Temple', 'Adi Varaha Kshetram'],
    deity: 'Lord Bhuvaraha Swamy (Varaha avatar of Vishnu)',
    deityTradition: 'vishnu',
    consort: 'Goddess Ambujavalli Thayar',
    templeType: 'Swayam Vyakta Kshetram (Vaishnava)',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.4019,
    longitude: 79.4053,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.4019° N, 79.4053° E).',
    entryInfo: 'Free general darshan; special seva details unverified.',
    suggestedVisitMinutes: 60,
    facilities: ['parking', 'drinking_water', 'restrooms', 'footwear_stand', 'prasad_counter'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '12:30',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:00',
        closes: '20:30',
        note: 'Some guides list 20:00 closing in winter.',
        verified: false,
        sourceName: 'Public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Chithirai & Masi Brahmotsavam',
        tamilMonthOrPeriod: 'Masi / Chithirai',
        significance: 'Major Vaishnava festival drawing pilgrims from across Tamil Nadu.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Bhuvaraha Swamy Temple',
        url: 'https://en.wikipedia.org/wiki/Bhuvaraha_Swamy_temple,_Srimushnam',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-vishnu.jpg',
        alt: 'Representative South Indian Vaishnava temple courtyard and Garuda pillar at golden twilight',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Vaishnava', 'Swayam Vyakta', 'Varaha', 'Featured'],
    featured: true,
    popularRank: 6,
    translations: {
      en: {
        name: 'Srimushnam Bhuvaraha Swamy Temple',
        shortDescription:
          'Sacred Vaishnava pilgrimage site revered as one of the eight Swayam Vyakta Kshetrams, housing a self-manifested Lord Varaha.',
        history:
          'Inscriptions and architectural additions span medieval Chola, Vijayanagara, and Nayak periods, notably the ornate Purushasookta Mandapam.',
        mythology:
          'Celebrated as the shrine where Lord Vishnu manifested in his Varaha avatar to rescue Mother Earth (Bhudevi).',
        architecture:
          'Features a richly carved sixteen-pillar Purushasookta Mandapam, salagrama murti facing west with face turned south, and the Nithya Pushkarini tank.',
        significance:
          'Among the eight self-manifested (Swayam Vyakta) Vaishnava kshetrams in India alongside Srirangam and Tirupati.',
        address: 'Srimushnam, Cuddalore District, Tamil Nadu 608703',
        timingNote: 'Reference hours only; seasonal evening closing varies between 8:00 PM and 8:30 PM.',
      },
      ta: {
        name: 'ஸ்ரீமுஷ்ணம் பூவராகசுவாமி கோவில்',
        shortDescription:
          'எட்டு சுயம்வ்யக்த வைணவத் தலங்களில் ஒன்றான, சுயம்பு பூவராக மூர்த்தி அருள்பாலிக்கும் புனிதத் தலம்.',
        history:
          'சோழர், விஜயநகர மற்றும் நாயக்கர் காலக் கல்வெட்டுகளும் கட்டிடக்கலைப் பணிகளும் கொண்ட பழமையான வைணவத் தலம்.',
        mythology:
          'பூமாதேவியை மீட்ட வராக அவதார மூர்த்தி சாளக்கிராம வடிவில் சுயம்புவாகத் தோன்றியதாகக் கருதப்படுகிறது.',
        architecture:
          'நுணுக்கமான சிற்பங்களுடன் கூடிய புருஷசூக்த மண்டபமும் நித்ய புஷ்கரிணி தீர்த்தமும் சிறப்புமிக்கவை.',
        significance:
          'ஸ்ரீரங்கம், திருப்பதி ஆகியவற்றுடன் இணைந்து எட்டு சுயம்வ்யக்த தலங்களில் ஒன்றாகப் போற்றப்படுகிறது.',
        address: 'ஸ்ரீமுஷ்ணம், கடலூர் மாவட்டம், தமிழ்நாடு 608703',
        timingNote: 'மாலை மூடும் நேரம் பருவகாலத்தை ஒட்டி 8:00 முதல் 8:30 வரை மாறுபடலாம்.',
      },
      te: {
        name: 'శ్రీముష్ణం భూవరాహస్వామి ఆలయం',
        shortDescription:
          'భారతదేశంలోని అష్ట స్వయం వ్యక్త వైష్ణవ క్షేత్రాలలో ఒకటైన, స్వయంభు భూవరాహ స్వామి ఆలయం.',
        history:
          'చోళ, విజయనగర మరియు నాయక కాలపు శాసనాలు, శిల్పకళా సంపద కలిగిన ప్రాచీన వైష్ణవ క్షేత్రం.',
        mythology:
          'భూదేవిని ఉద్ధరించిన శ్రీమహావిష్ణువు వరాహ అవతారంలో సాలగ్రామ మూర్తిగా స్వయంభుగా వెలిసిన క్షేత్రం.',
        architecture:
          'సొగసైన శిల్పాలతో కూడిన పురుషసూక్త మండపం మరియు నిత్య పుష్కరిణి ప్రధాన ఆకర్షణలు.',
        significance:
          'శ్రీరంగం, తిరుపతి వలె ఎనిమిది స్వయం వ్యక్త క్షేత్రాలలో ఒకటిగా పూజింపబడుతుంది.',
        address: 'శ్రీముష్ణం, కడలూరు జిల్లా, తమిళనాడు 608703',
        timingNote: 'సాయంత్రం మూసివేసే సమయం కాలానుగుణంగా 8:00 నుండి 8:30 మధ్య మారవచ్చు.',
      },
    },
  },
  {
    id: 'thiruvetkalam-pasupatheswarar',
    slug: 'thiruvetkalam-pasupatheswarar-temple',
    name: 'Thiruvetkalam Pasupatheswarar Temple',
    alternativeNames: ['Thirumeninathar Temple', 'Annamalai Nagar Shiva Temple'],
    deity: 'Lord Pasupatheswarar (Shiva)',
    deityTradition: 'shiva',
    consort: 'Goddess Satgunambal (Nalla Nayaki)',
    templeType: 'Paadal Petra Stalam',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.3914,
    longitude: 79.7196,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.3914° N, 79.7196° E).',
    entryInfo: 'Free general entry; confirm festival schedules locally.',
    suggestedVisitMinutes: 40,
    facilities: ['parking', 'drinking_water', 'footwear_stand'],
    timings: [
      {
        session: 'morning',
        opens: '06:30',
        closes: '11:30',
        verified: false,
        sourceName: 'Dinamalar temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '17:30',
        closes: '20:30',
        verified: false,
        sourceName: 'Dinamalar temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Vaikasi Visakam & Shivaratri',
        tamilMonthOrPeriod: 'Vaikasi / Masi',
        significance: 'Special abhishekams honoring Arjuna’s penance and the Pasupatastra legend.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Pasupatheswarar Temple, Thiruvetkalam',
        url: 'https://en.wikipedia.org/wiki/Pasupatheswarar_Temple,_Thiruvetkalam',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-nataraja.jpg',
        alt: 'Representative serene South Indian granite temple courtyard at dusk',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Paadal Petra Stalam', 'Mahabharata Legend', 'Chidambaram Precinct'],
    featured: false,
    popularRank: 7,
    translations: {
      en: {
        name: 'Thiruvetkalam Pasupatheswarar Temple',
        shortDescription:
          'Quiet Paadal Petra Stalam near Annamalai University where legend says Lord Shiva granted Arjuna the Pasupatastra weapon.',
        history:
          'Praised in the Tevaram hymns of Appar and Sambandar, nestled just east of Chidambaram town.',
        mythology:
          'Associated with the Mahabharata Kiratarjuniya episode in which Shiva appeared as a hunter before blessing Arjuna with the Pasupatastra.',
        architecture:
          'Classic compact Chola-lineage temple complex featuring serene granite sanctums and traditional pillared enclosures.',
        significance:
          'Counted among the ancient Tevaram-sung Shiva temples surrounding Chidambaram.',
        address: 'Thiruvetkalam, Annamalai Nagar, Chidambaram, Cuddalore District, Tamil Nadu 608002',
        timingNote: 'Smaller neighborhood shrine; mid-day closure starts earlier than major temples.',
      },
      ta: {
        name: 'திருவேட்களம் பாசுபதேஸ்வரர் கோவில்',
        shortDescription:
          'அண்ணாமலை நகர் பகுதியில் அர்ஜுனனுக்குப் பாசுபதாஸ்திரம் அருளிய பாடல் பெற்ற சிவாலயம்.',
        history:
          'அப்பர் மற்றும் திருஞானசம்பந்தர் பாடல்களில் போற்றப்படும் சிதம்பரத்தை ஒட்டிய பழமையான திருத்தலம்.',
        mythology:
          'வேடனாக வந்து அர்ஜுனனின் தவத்தைச் சோதித்த சிவபெருமான் பாசுபதாஸ்திரம் வழங்கிய புராண நிகழ்வு இத்தலத்திற்கு உரியது.',
        architecture:
          'அமைதியான சோழர் மரபுக் கற்றளி அமைப்பும் அழகிய மண்டபங்களும் கொண்ட கோவில்.',
        significance:
          'சிதம்பரம் அருகே உள்ள முக்கியமான பாடல் பெற்ற தலங்களில் ஒன்றாகும்.',
        address: 'திருவேட்களம், அண்ணாமலை நகர், சிதம்பரம், கடலூர் மாவட்டம், தமிழ்நாடு 608002',
        timingNote: 'சிறிய திருத்தலம் என்பதால் மதிய நடை அடைப்பு சற்று முன்னதாகத் தொடங்கும்.',
      },
      te: {
        name: 'తిరువేట్కళం పాశుపతేశ్వర ఆలయం',
        shortDescription:
          'అన్నమలై నగర్ సమీపంలో శివుడు అర్జునునికి పాశుపతాస్త్రాన్ని ప్రసాదించినట్లు ప్రసిద్ధి చెందిన ఆలయం.',
        history:
          'అప్పర్, సంబంధర్ రచించిన తేవారం గీతాలలో స్తుతించబడిన ప్రాచీన పుణ్యక్షేత్రం.',
        mythology:
          'కిరాతార్జునీయ ఘట్టంలో వేటగాని రూపంలో వచ్చిన శివుడు అర్జునునికి పాశుపతాస్త్రాన్ని ఇచ్చిన క్షేత్రం.',
        architecture:
          'శాంతమైన చోళ సంప్రదాయ శిలా నిర్మాణం మరియు ప్రాకారాలతో కూడిన ఆలయం.',
        significance:
          'చిదంబరం పరిసరాలలో ఉన్న పవిత్ర పాడల్ పెట్ర స్థలాలలో ఒకటి.',
        address: 'తిరువేట్కళం, అన్నమలై నగర్, చిదంబరం, కడలూరు జిల్లా, తమిళనాడు 608002',
        timingNote: 'చిన్న ఆలయం కాబట్టి మధ్యాహ్నం మూసివేత సమయం త్వరగా ఉంటుంది.',
      },
    },
  },
  {
    id: 'sivapuri-uchinatheswarar',
    slug: 'sivapuri-uchinatheswarar-temple',
    name: 'Sivapuri Uchinatheswarar Temple',
    alternativeNames: ['Thirunelvayil Temple', 'Uchinathar Temple'],
    deity: 'Lord Uchinatheswarar (Uchinathar)',
    deityTradition: 'shiva',
    consort: 'Goddess Uchinayagi (Kanakambigai)',
    templeType: 'Paadal Petra Stalam',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.3729,
    longitude: 79.7134,
    officialWebsite: null,
    verificationStatus: 'needs_local_confirmation',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikipedia temple coordinate (11.3729° N, 79.7134° E).',
    entryInfo: 'Free general entry; hours require local confirmation.',
    suggestedVisitMinutes: 35,
    facilities: ['parking', 'drinking_water'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '12:00',
        note: 'Unverified village shrine schedule — confirm locally before departure.',
        verified: false,
        sourceName: 'Public reference (unverified)',
      },
      {
        session: 'evening',
        opens: '16:00',
        closes: '20:30',
        note: 'Unverified village shrine schedule — confirm locally before departure.',
        verified: false,
        sourceName: 'Public reference (unverified)',
      },
    ],
    events: [
      {
        name: 'Uchikalam Special Worship',
        tamilMonthOrPeriod: 'Daily midday tradition',
        significance: 'Associated with the deity name Uchinathar, honoring midday worship.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia — Uchinatheswarar Temple, Sivapuri',
        url: 'https://en.wikipedia.org/wiki/Uchinatheswarar_Temple,_Sivapuri',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-tank.jpg',
        alt: 'Representative tranquil South Indian temple tank and gopuram reflection',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Paadal Petra Stalam', 'Quiet Pilgrimage', 'Chidambaram Precinct'],
    featured: false,
    popularRank: 8,
    translations: {
      en: {
        name: 'Sivapuri Uchinatheswarar Temple',
        shortDescription:
          'Peaceful village Paadal Petra Stalam (Thirunelvayil) just south of Chidambaram honoring Shiva as Uchinathar.',
        history:
          'Sung by Saint Thirugnanasambandar in the Tevaram canon and situated amidst tranquil delta fields near Annamalai University.',
        mythology:
          'Traditional accounts link the shrine to Lord Shiva’s blessing of saintly devotees during midday (uchikalam) rituals.',
        architecture:
          'Modest, serene Dravidian temple compound ideal for contemplative pilgrimage away from busy tourist corridors.',
        significance:
          'Part of the sacred network of Tevaram Shiva temples ringing Chidambaram.',
        address: 'Sivapuri (Thirunelvayil), Chidambaram, Cuddalore District, Tamil Nadu 608002',
        timingNote: 'Opening times for smaller village temples vary — please verify locally.',
      },
      ta: {
        name: 'சிவபுரி உச்சிநாதேஸ்வரர் கோவில்',
        shortDescription:
          'சிதம்பரம் அருகே உள்ள அமைதியான திருநெல்வாயில் பாடல் பெற்ற சிவாலயம்.',
        history:
          'திருஞானசம்பந்தரின் தேவாரப் பாடல் பெற்ற பழமையான கிராமத் திருத்தலம்.',
        mythology:
          'உச்சிக்கால வழிபாட்டுடன் தொடர்புடையதால் இறைவன் உச்சிநாதர் என அழைக்கப்படுகிறார்.',
        architecture:
          'பசுமையான வயல்களுக்கு இடையே அமைந்த எளிய, அமைதியான திராவிடக் கோவில் அமைப்பு.',
        significance:
          'சிதம்பரம் சுற்றுப்புறத் தேவாரத் தல வரிசையில் இடம்பெற்றுள்ளது.',
        address: 'சிவபுரி (திருநெல்வாயில்), சிதம்பரம், கடலூர் மாவட்டம், தமிழ்நாடு 608002',
        timingNote: 'கிராமக் கோவில் என்பதால் திறக்கும் நேரத்தை உள்ளூரில் உறுதிப்படுத்தவும்.',
      },
      te: {
        name: 'శివపురి ఉచ్చినాథేశ్వర ఆలయం',
        shortDescription:
          'చిదంబరం దక్షిణ ప్రాంతంలో ప్రశాంతంగా ఉన్న తిరునెల్వాయిల్ పాడల్ పెట్ర శివాలయం.',
        history:
          'తిరుజ్ఞానసంబంధర్ తేవారం స్తోత్రాలలో కీర్తించబడిన ప్రాచీన గ్రామ దేవాలయం.',
        mythology:
          'మధ్యాహ్న (ఉచ్చికాల) ఆరాధనతో అనుబంధం కలిగి ఉండటంతో స్వామి ఉచ్చినాథర్‌గా పిలువబడతారు.',
        architecture:
          'పచ్చని పొలాల మధ్య ప్రశాంతమైన ద్రావిడ ఆలయ ప్రాంగణం.',
        significance:
          'చిదంబరం చుట్టుపక్కల ఉన్న తేవారం శివ క్షేత్రాలలో ఒకటి.',
        address: 'శివపురి (తిరునెల్వాయిల్), చిదంబరం, కడలూరు జిల్లా, తమిళనాడు 608002',
        timingNote: 'చిన్న గ్రామ ఆలయం కాబట్టి దర్శన సమయాలను స్థానికంగా ధృవీకరించండి.',
      },
    },
  },
  {
    id: 'thirunaraiyur-soundaryeswarar',
    slug: 'thirunaraiyur-soundaryeswarar-temple',
    name: 'Thirunaraiyur Soundaryeswarar Temple',
    alternativeNames: ['Polla Pillaiyar Temple', 'Tripurasundari Sametha Soundareswarar'],
    deity: 'Lord Soundaryeswarar (Shiva) & Polla Pillaiyar',
    deityTradition: 'ganesha',
    consort: 'Goddess Tripurasundari',
    templeType: 'Paadal Petra Stalam & Ganesha Heritage Shrine',
    district: 'Cuddalore',
    state: 'Tamil Nadu',
    country: 'India',
    latitude: 11.2967,
    longitude: 79.5979,
    officialWebsite: null,
    verificationStatus: 'cross_checked_reference',
    lastVerifiedAt: '2026-12-21',
    coordinatePrecisionNote: 'Wikidata coordinate for Thirunaraiyur near Kattumannarkoil/Chidambaram (11.2967° N, 79.5979° E).',
    entryInfo: 'Free general entry; confirm local pooja schedules.',
    suggestedVisitMinutes: 45,
    facilities: ['parking', 'drinking_water', 'footwear_stand'],
    timings: [
      {
        session: 'morning',
        opens: '06:00',
        closes: '12:00',
        note: 'Some guides note morning closing at 11:30.',
        verified: false,
        sourceName: 'Dinamalar / public temple guide (confirm locally)',
      },
      {
        session: 'evening',
        opens: '16:30',
        closes: '20:30',
        note: 'Some guides list evening opening at 17:00.',
        verified: false,
        sourceName: 'Dinamalar / public temple guide (confirm locally)',
      },
    ],
    events: [
      {
        name: 'Vinayaka Chaturthi & Nambiyandar Nambi Gurupooja',
        tamilMonthOrPeriod: 'Avani / Vaikasi',
        significance: 'Honors the self-manifested Polla Pillaiyar and the compiler of the Thirumurai canon.',
      },
    ],
    sources: [
      {
        label: 'Wikipedia / Wikidata — Tirunaarayur Soundaryeswarar Temple',
        url: 'https://en.wikipedia.org/wiki/Tirunaarayur_Soundaryeswarar_Temple',
        checkedAt: '2026-12-21',
      },
    ],
    images: [
      {
        src: '/images/temple-mandapam.jpg',
        alt: 'Representative ancient sunlit carved granite corridor in Tamil Nadu',
        isRepresentativeArt: true,
        credit: 'Representative architectural artwork (not an official temple photo)',
      },
    ],
    tags: ['Paadal Petra Stalam', 'Polla Pillaiyar', 'Thirumurai Heritage'],
    featured: false,
    popularRank: 9,
    translations: {
      en: {
        name: 'Thirunaraiyur Soundaryeswarar Temple',
        shortDescription:
          'Historic shrine of Lord Soundaryeswarar and the self-manifested Polla Pillaiyar, deeply tied to Nambiyandar Nambi and the rescue of the Tevaram hymns.',
        history:
          'Famed as the village of Nambiyandar Nambi, who sought guidance from Polla Pillaiyar before helping Chola king Raja Raja I recover the sacred Shaiva hymns.',
        mythology:
          'The Ganesha icon here is known as "Polla Pillaiyar" (un-chiseled/self-manifested) because tradition says it was not carved by human hands.',
        architecture:
          'Compact historic stone temple complex with sanctums for Soundaryeswarar, Tripurasundari, and the renowned Polla Pillaiyar.',
        significance:
          'Note: This is Thirunaraiyur near Kattumannarkoil/Chidambaram (Cuddalore District), distinct from Thirunaraiyur/Nachiyar Koil near Kumbakonam.',
        address: 'Thirunaraiyur, Kattumannarkoil Taluk, Cuddalore District, Tamil Nadu 608301',
        timingNote: 'Reference schedule only; smaller shrine hours may shift on non-festival weekdays.',
      },
      ta: {
        name: 'திருநாரையூர் சௌந்தர்யேஸ்வரர் (பொல்லாப் பிள்ளையார்) கோவில்',
        shortDescription:
          'நம்பியாண்டார் நம்பியுடன் தொடர்புடைய சுயம்பு பொல்லாப் பிள்ளையாரும் சௌந்தர்யேஸ்வரரும் அருள்பாலிக்கும் தலம்.',
        history:
          'தேவாரத் திருமுறைகளைத் தொகுத்த நம்பியாண்டார் நம்பியின் அவதாரத் தலமாகப் போற்றப்படுகிறது.',
        mythology:
          'உளியால் செதுக்கப்படாத சுயம்பு மூர்த்தியாக விநாயகர் அருள்வதால் “பொல்லாப் பிள்ளையார்” எனப் பெயர் பெற்றார்.',
        architecture:
          'சௌந்தர்யேஸ்வரர், திரிபுரசுந்தரி மற்றும் பொல்லாப் பிள்ளையார் சந்நிதிகள் அமைந்த வரலாற்றுச் சிறப்புமிக்க கற்றளி.',
        significance:
          'குறிப்பு: இது காட்டுமன்னார்கோவில்/சிதம்பரம் அருகிலுள்ள திருநாரையூர் (கும்பகோணம் நாச்சியார்கோவில் அல்ல).',
        address: 'திருநாரையூர், காட்டுமன்னார்கோவில் வட்டம், கடலூர் மாவட்டம், தமிழ்நாடு 608301',
        timingNote: 'பொதுக் குறிப்பு நேரம் மட்டுமே; சாதாரண நாட்களில் நேர மாற்றம் இருக்கலாம்.',
      },
      te: {
        name: 'తిరునారైయూర్ సౌందర్యేశ్వర (పొల్లా పిళ్ళైయార్) ఆలయం',
        shortDescription:
          'నందియాండార్ నంబితో అనుబంధం గల స్వయంభు పొల్లా పిళ్ళైయార్ మరియు సౌందర్యేశ్వర స్వామి ఆలయం.',
        history:
          'తేవారం తిరుమురై గ్రంథాల సంకలనకర్త నంబియాండార్ నంబితో చారిత్రకంగా ముడిపడి ఉన్న క్షేత్రం.',
        mythology:
          'ఉలితో చెక్కబడని స్వయంభు వినాయకుడు కావడంతో “పొల్లా పిళ్ళైయార్”గా ప్రసిద్ధి చెందారు.',
        architecture:
          'సౌందర్యేశ్వరర్, త్రిపురసుందరి మరియు పొల్లా పిళ్ళైయార్ సన్నిధులు కలిగిన చారిత్రక శిలా ఆలయం.',
        significance:
          'గమనిక: ఇది కట్టుమన్నార్‌కోయిల్/చిదంబరం సమీపంలోని తిరునారైయూర్ (కుంభకోణం నాచ్చియార్ కోయిల్ కాదు).',
        address: 'తిరునారైయూర్, కట్టుమన్నార్‌కోయిల్ తాలూకా, కడలూరు జిల్లా, తమిళనాడు 608301',
        timingNote: 'సూచన సమయం మాత్రమే; సాధారణ రోజులలో సమయాలు మారవచ్చు.',
      },
    },
  },
];

export const TEMPLE_DISTRICTS = Array.from(
  new Set(CHIDAMBARAM_TEMPLES.map((t) => t.district))
).sort();
