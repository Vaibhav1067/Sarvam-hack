/** Written by scripts/make-voices.mts. The sample show in every listening language, spoken by Sarvam Bulbul. */
import type { Lang } from "./languages";

type Line = { src: number; secs: number; text: string };
export const VOICES: Partial<Record<Lang, { host: Line[]; items: (Line | null)[] }>> = {
  "hi-IN": {
    host: [
      { src: require("../../assets/audio/hi-IN/host-0.mp3") as number, secs: 4.7, text: "आप सुन रहे हैं Ghar FM, शर्मा परिवार का अपना स्टेशन।" },
      { src: require("../../assets/audio/hi-IN/host-1.mp3") as number, secs: 2.22, text: "सबसे पहले, दादी की रसोई से।" },
      { src: require("../../assets/audio/hi-IN/host-2.mp3") as number, secs: 2.72, text: "अब सुनिए एक नए-नए रसोइए को।" },
      { src: require("../../assets/audio/hi-IN/host-3.mp3") as number, secs: 1.75, text: "और अब, रूपा मासी।" },
      { src: require("../../assets/audio/hi-IN/host-4.mp3") as number, secs: 5.59, text: "तो यह था हमारा शो। दादी का आपसे एक सवाल है, और वे अभी फ़ुर्सत में हैं। उन्हें फ़ोन लगाइए!" },
    ],
    items: [
      null,
      { src: require("../../assets/audio/hi-IN/kavin.mp3") as number, secs: 4.08, text: "दादी, मैंने आज पहली बार सांभर बनाया। नमक थोड़ा ज़्यादा हो गया!" },
      { src: require("../../assets/audio/hi-IN/rupa.mp3") as number, secs: 3.19, text: "आज बहुत ठंड है। अकेले बैठकर चाय पी रही हूँ।" },
    ],
  },
  "ta-IN": {
    host: [
      { src: require("../../assets/audio/ta-IN/host-0.mp3") as number, secs: 4.7, text: "நீங்கள் கேட்பது Ghar FM, ஷர்மா குடும்பத்தின் சொந்த ஸ்டேஷன்." },
      { src: require("../../assets/audio/ta-IN/host-1.mp3") as number, secs: 2.61, text: "முதலில், பாட்டியின் சமையலறையிலிருந்து." },
      { src: require("../../assets/audio/ta-IN/host-2.mp3") as number, secs: 2.72, text: "அடுத்து, ஒரு புத்தம் புதிய சமையல்காரர்." },
      { src: require("../../assets/audio/ta-IN/host-3.mp3") as number, secs: 2.22, text: "இப்போது, ரூபா மாஷி." },
      { src: require("../../assets/audio/ta-IN/host-4.mp3") as number, secs: 6.45, text: "இதுதான் நம்ம ஷோ. பாட்டிக்கு உங்களிடம் ஒரு கேள்வி இருக்கிறது, அவர் இப்போது ஃப்ரீ. அவருக்கு ஒரு கால் பண்ணுங்கள்!" },
    ],
    items: [
      { src: require("../../assets/audio/ta-IN/dadi.mp3") as number, secs: 4.86, text: "இன்று கேரட் ஊறுகாய் போட்டேன், உங்கள் தாத்தாவுக்குப் பிடித்த அதே மாதிரி." },
      null,
      { src: require("../../assets/audio/ta-IN/rupa.mp3") as number, secs: 4.31, text: "இன்று ரொம்ப குளிராக இருக்கிறது. தனியாக உட்கார்ந்து டீ குடிக்கிறேன்." },
    ],
  },
  "bn-IN": {
    host: [
      { src: require("../../assets/audio/bn-IN/host-0.mp3") as number, secs: 4.15, text: "আপনি শুনছেন Ghar FM, শর্মা পরিবারের নিজস্ব স্টেশন।" },
      { src: require("../../assets/audio/bn-IN/host-1.mp3") as number, secs: 2.8, text: "প্রথমে, দাদির রান্নাঘর থেকে।" },
      { src: require("../../assets/audio/bn-IN/host-2.mp3") as number, secs: 4, text: "এরপর, একজন একেবারে নতুন রাঁধুনি।" },
      { src: require("../../assets/audio/bn-IN/host-3.mp3") as number, secs: 2.72, text: "আর এখন, রূপা মাসি।" },
      { src: require("../../assets/audio/bn-IN/host-4.mp3") as number, secs: 7.99, text: "তো এটা ছিল আমাদের শো। দাদির আপনার কাছে একটা প্রশ্ন আছে, আর উনি এখন ফ্রি আছেন। ওনাকে একটা কল করুন!" },
    ],
    items: [
      { src: require("../../assets/audio/bn-IN/dadi.mp3") as number, secs: 5.36, text: "আজ আমি গাজরের আচার বানিয়েছি, ঠিক যেভাবে তোমার দাদু পছন্দ করতেন।" },
      { src: require("../../assets/audio/bn-IN/kavin.mp3") as number, secs: 5.17, text: "দাদি, আজ আমি প্রথমবারের মতো সাম্বার বানিয়েছি। একটু বেশি নুন হয়ে গেছে!" },
      null,
    ],
  },
  "te-IN": {
    host: [
      { src: require("../../assets/audio/te-IN/host-0.mp3") as number, secs: 4.78, text: "మీరు వింటున్నారు Ghar FM, శర్మ కుటుంబం సొంత స్టేషన్." },
      { src: require("../../assets/audio/te-IN/host-1.mp3") as number, secs: 2.95, text: "ముందుగా, నానమ్మ వంటగది నుండి." },
      { src: require("../../assets/audio/te-IN/host-2.mp3") as number, secs: 2.72, text: "తర్వాత, ఒక సరికొత్త వంటవాడు." },
      { src: require("../../assets/audio/te-IN/host-3.mp3") as number, secs: 1.99, text: "ఇప్పుడు, రూపా మాసి." },
      { src: require("../../assets/audio/te-IN/host-4.mp3") as number, secs: 7.26, text: "ఇదీ మన షో. నానమ్మకు మీతో ఒక ప్రశ్న ఉంది, ఆమె ఇప్పుడు ఖాళీగా ఉన్నారు. ఆమెకు కాల్ చేయండి!" },
    ],
    items: [
      { src: require("../../assets/audio/te-IN/dadi.mp3") as number, secs: 5.09, text: "ఈరోజు క్యారెట్ పచ్చడి చేశాను, మీ తాతయ్యకు ఇష్టమైన విధంగానే." },
      { src: require("../../assets/audio/te-IN/kavin.mp3") as number, secs: 4.62, text: "నానమ్మ, ఈరోజు మొదటిసారి సాంబార్ చేశాను. కొంచెం ఉప్పు ఎక్కువైంది!" },
      { src: require("../../assets/audio/te-IN/rupa.mp3") as number, secs: 4.7, text: "ఈరోజు చాలా చలిగా ఉంది. ఒంటరిగా కూర్చుని టీ తాగుతున్నాను." },
    ],
  },
  "mr-IN": {
    host: [
      { src: require("../../assets/audio/mr-IN/host-0.mp3") as number, secs: 5.28, text: "तुम्ही ऐकत आहात Ghar FM, शर्मा कुटुंबाचे स्वतःचे स्टेशन." },
      { src: require("../../assets/audio/mr-IN/host-1.mp3") as number, secs: 3.03, text: "सर्वात आधी, आजीच्या स्वयंपाकघरातून." },
      { src: require("../../assets/audio/mr-IN/host-2.mp3") as number, secs: 3.5, text: "आता ऐका एका नव्या कोऱ्या आचाऱ्याला." },
      { src: require("../../assets/audio/mr-IN/host-3.mp3") as number, secs: 2.22, text: "आणि आता, रूपा मासी." },
      { src: require("../../assets/audio/mr-IN/host-4.mp3") as number, secs: 7.58, text: "तर हा होता आपला शो. आजीचा तुम्हाला एक प्रश्न आहे, आणि त्यांना आता मोकळा वेळ आहे. त्यांना कॉल करा!" },
    ],
    items: [
      { src: require("../../assets/audio/mr-IN/dadi.mp3") as number, secs: 5.59, text: "आज मी गाजराचे लोणचे घातले, अगदी तुमच्या आजोबांना आवडायचे तसे." },
      { src: require("../../assets/audio/mr-IN/kavin.mp3") as number, secs: 4.55, text: "आजी, आज मी पहिल्यांदाच सांबार बनवला. मीठ थोडे जास्त झाले!" },
      { src: require("../../assets/audio/mr-IN/rupa.mp3") as number, secs: 3.81, text: "आज खूप थंडी आहे. मी एकटीच बसून चहा पीत आहे." },
    ],
  },
  "gu-IN": {
    host: [
      { src: require("../../assets/audio/gu-IN/host-0.mp3") as number, secs: 4.62, text: "તમે Ghar FM સાંભળી રહ્યા છો, શર્મા પરિવારનું પોતાનું સ્ટેશન." },
      { src: require("../../assets/audio/gu-IN/host-1.mp3") as number, secs: 2.8, text: "સૌથી પહેલાં, દાદીના રસોડામાંથી." },
      { src: require("../../assets/audio/gu-IN/host-2.mp3") as number, secs: 3.66, text: "હવે સાંભળો એક નવા નક્કોર રસોઇયાને." },
      { src: require("../../assets/audio/gu-IN/host-3.mp3") as number, secs: 2.06, text: "અને હવે, રૂપા માસી." },
      { src: require("../../assets/audio/gu-IN/host-4.mp3") as number, secs: 7.03, text: "તો આ હતો આપણો શો. દાદીનો તમને એક પ્રશ્ન છે, અને તેઓ હમણાં ફ્રી છે. તેમને ફોન કરો!" },
    ],
    items: [
      { src: require("../../assets/audio/gu-IN/dadi.mp3") as number, secs: 6.06, text: "આજે મેં ગાજરનું અથાણું બનાવ્યું છે, બરાબર એ જ રીતે જેમ તમારા દાદાને ગમતું હતું." },
      { src: require("../../assets/audio/gu-IN/kavin.mp3") as number, secs: 4.78, text: "દાદી, મેં આજે પહેલી વાર સાંભાર બનાવ્યો. મીઠું થોડું વધારે પડી ગયું!" },
      { src: require("../../assets/audio/gu-IN/rupa.mp3") as number, secs: 4.08, text: "આજે ખૂબ ઠંડી છે. હું એકલી બેઠી બેઠી ચા પી રહી છું." },
    ],
  },
  "kn-IN": {
    host: [
      { src: require("../../assets/audio/kn-IN/host-0.mp3") as number, secs: 4.47, text: "ನೀವು ಕೇಳುತ್ತಿದ್ದೀರಿ Ghar FM, ಶರ್ಮಾ ಕುಟುಂಬದ ಸ್ವಂತ ಸ್ಟೇಷನ್." },
      { src: require("../../assets/audio/kn-IN/host-1.mp3") as number, secs: 2.22, text: "ಮೊದಲು, ಅಜ್ಜಿಯ ಅಡುಗೆಮನೆಯಿಂದ." },
      { src: require("../../assets/audio/kn-IN/host-2.mp3") as number, secs: 2.61, text: "ಮುಂದೆ, ಒಬ್ಬ ಹೊಚ್ಚ ಹೊಸ ಅಡುಗೆಯವರು." },
      { src: require("../../assets/audio/kn-IN/host-3.mp3") as number, secs: 1.75, text: "ಈಗ, ರೂಪಾ ಮಾಸಿ." },
      { src: require("../../assets/audio/kn-IN/host-4.mp3") as number, secs: 6.06, text: "ಇದು ನಮ್ಮ ಶೋ. ಅಜ್ಜಿಗೆ ನಿಮ್ಮ ಬಳಿ ಒಂದು ಪ್ರಶ್ನೆ ಇದೆ, ಅವರಿಗೆ ಈಗ ಬಿಡುವಿದೆ. ಅವರಿಗೆ ಕರೆ ಮಾಡಿ!" },
    ],
    items: [
      { src: require("../../assets/audio/kn-IN/dadi.mp3") as number, secs: 4.78, text: "ಇಂದು ಕ್ಯಾರೆಟ್ ಉಪ್ಪಿನಕಾಯಿ ಹಾಕಿದೆ, ನಿಮ್ಮ ಅಜ್ಜನಿಗೆ ಇಷ್ಟವಾಗುತ್ತಿದ್ದ ಹಾಗೆಯೇ." },
      { src: require("../../assets/audio/kn-IN/kavin.mp3") as number, secs: 4.55, text: "ಅಜ್ಜಿ, ಇಂದು ಮೊದಲ ಬಾರಿಗೆ ಸಾಂಬಾರ್ ಮಾಡಿದೆ. ಸ್ವಲ್ಪ ಉಪ್ಪು ಜಾಸ್ತಿ ಆಯ್ತು!" },
      { src: require("../../assets/audio/kn-IN/rupa.mp3") as number, secs: 3.42, text: "ಇಂದು ತುಂಬಾ ಚಳಿ. ಒಬ್ಬಳೇ ಕುಳಿತು ಟೀ ಕುಡಿಯುತ್ತಿದ್ದೇನೆ." },
    ],
  },
  "ml-IN": {
    host: [
      { src: require("../../assets/audio/ml-IN/host-0.mp3") as number, secs: 5.09, text: "നിങ്ങൾ കേൾക്കുന്നത് Ghar FM, ശർമ്മ കുടുംബത്തിന്റെ സ്വന്തം സ്റ്റേഷൻ." },
      { src: require("../../assets/audio/ml-IN/host-1.mp3") as number, secs: 2.46, text: "ആദ്യം, മുത്തശ്ശിയുടെ അടുക്കളയിൽ നിന്ന്." },
      { src: require("../../assets/audio/ml-IN/host-2.mp3") as number, secs: 3.27, text: "അടുത്തത്, ഒരു പുതുപുത്തൻ പാചകക്കാരൻ." },
      { src: require("../../assets/audio/ml-IN/host-3.mp3") as number, secs: 1.83, text: "ഇനി, രൂപ മാസി." },
      { src: require("../../assets/audio/ml-IN/host-4.mp3") as number, secs: 6.79, text: "ഇതായിരുന്നു നമ്മുടെ ഷോ. മുത്തശ്ശിക്ക് നിങ്ങളോട് ഒരു ചോദ്യമുണ്ട്, അവർ ഇപ്പോൾ ഫ്രീയാണ്. അവരെ ഒന്ന് വിളിക്കൂ!" },
    ],
    items: [
      { src: require("../../assets/audio/ml-IN/dadi.mp3") as number, secs: 4.62, text: "ഇന്ന് ഞാൻ ക്യാരറ്റ് അച്ചാർ ഉണ്ടാക്കി, നിങ്ങളുടെ മുത്തച്ഛന് ഇഷ്ടമുള്ള അതേ രീതിയിൽ." },
      { src: require("../../assets/audio/ml-IN/kavin.mp3") as number, secs: 4.47, text: "മുത്തശ്ശീ, ഞാൻ ഇന്ന് ആദ്യമായി സാമ്പാർ ഉണ്ടാക്കി. കുറച്ച് ഉപ്പ് കൂടിപ്പോയി!" },
      { src: require("../../assets/audio/ml-IN/rupa.mp3") as number, secs: 4.15, text: "ഇന്ന് നല്ല തണുപ്പാണ്. ഞാൻ ഒറ്റയ്ക്ക് ഇരുന്ന് ചായ കുടിക്കുകയാണ്." },
    ],
  },
  "pa-IN": {
    host: [
      { src: require("../../assets/audio/pa-IN/host-0.mp3") as number, secs: 4, text: "ਤੁਸੀਂ Ghar FM ਸੁਣ ਰਹੇ ਹੋ, ਸ਼ਰਮਾ ਪਰਿਵਾਰ ਦਾ ਆਪਣਾ ਸਟੇਸ਼ਨ।" },
      { src: require("../../assets/audio/pa-IN/host-1.mp3") as number, secs: 2.14, text: "ਸਭ ਤੋਂ ਪਹਿਲਾਂ, ਦਾਦੀ ਜੀ ਦੀ ਰਸੋਈ ਤੋਂ।" },
      { src: require("../../assets/audio/pa-IN/host-2.mp3") as number, secs: 2.38, text: "ਹੁਣ ਸੁਣੋ ਇੱਕ ਨਵੇਂ-ਨਵੇਂ ਰਸੋਈਏ ਨੂੰ।" },
      { src: require("../../assets/audio/pa-IN/host-3.mp3") as number, secs: 1.91, text: "ਅਤੇ ਹੁਣ, ਰੂਪਾ ਮਾਸੀ।" },
      { src: require("../../assets/audio/pa-IN/host-4.mp3") as number, secs: 6.22, text: "ਇਹ ਸੀ ਸਾਡਾ ਸ਼ੋਅ। ਦਾਦੀ ਜੀ ਦਾ ਤੁਹਾਡੇ ਲਈ ਇੱਕ ਸਵਾਲ ਹੈ, ਅਤੇ ਉਹ ਹੁਣ ਵਿਹਲੇ ਹਨ। ਉਨ੍ਹਾਂ ਨੂੰ ਫ਼ੋਨ ਕਰੋ!" },
    ],
    items: [
      { src: require("../../assets/audio/pa-IN/dadi.mp3") as number, secs: 5.75, text: "ਅੱਜ ਮੈਂ ਗਾਜਰ ਦਾ ਅਚਾਰ ਪਾਇਆ ਹੈ, ਬਿਲਕੁਲ ਉਵੇਂ ਹੀ ਜਿਵੇਂ ਤੁਹਾਡੇ ਦਾਦਾ ਜੀ ਨੂੰ ਪਸੰਦ ਸੀ।" },
      { src: require("../../assets/audio/pa-IN/kavin.mp3") as number, secs: 4.55, text: "ਦਾਦੀ ਜੀ, ਅੱਜ ਮੈਂ ਪਹਿਲੀ ਵਾਰ ਸਾਂਭਰ ਬਣਾਇਆ। ਨਮਕ ਥੋੜ੍ਹਾ ਜ਼ਿਆਦਾ ਹੋ ਗਿਆ!" },
      { src: require("../../assets/audio/pa-IN/rupa.mp3") as number, secs: 4.62, text: "ਅੱਜ ਬਹੁਤ ਠੰਡ ਹੈ। ਮੈਂ ਇਕੱਲੀ ਬੈਠੀ ਚਾਹ ਪੀ ਰਹੀ ਹਾਂ।" },
    ],
  },
  "od-IN": {
    host: [
      { src: require("../../assets/audio/od-IN/host-0.mp3") as number, secs: 5.28, text: "ଆପଣ ଶୁଣୁଛନ୍ତି Ghar FM, ଶର୍ମା ପରିବାରର ନିଜର ଷ୍ଟେସନ୍।" },
      { src: require("../../assets/audio/od-IN/host-1.mp3") as number, secs: 2.46, text: "ପ୍ରଥମେ, ଜେଜେମାଙ୍କ ରୋଷେଇ ଘରୁ।" },
      { src: require("../../assets/audio/od-IN/host-2.mp3") as number, secs: 2.95, text: "ଏବେ ଶୁଣନ୍ତୁ ଜଣେ ନୂଆ ରୋଷେୟାଙ୍କୁ।" },
      { src: require("../../assets/audio/od-IN/host-3.mp3") as number, secs: 1.83, text: "ଏବେ, ରୂପା ମାଉସୀ।" },
      { src: require("../../assets/audio/od-IN/host-4.mp3") as number, secs: 8.39, text: "ଏହା ଥିଲା ଆମର ଶୋ। ଜେଜେମାଙ୍କର ଆପଣଙ୍କ ପାଇଁ ଗୋଟିଏ ପ୍ରଶ୍ନ ଅଛି, ସେ ଏବେ ଫ୍ରି ଅଛନ୍ତି। ତାଙ୍କୁ ଫୋନ୍ କରନ୍ତୁ!" },
    ],
    items: [
      { src: require("../../assets/audio/od-IN/dadi.mp3") as number, secs: 5.59, text: "ଆଜି ମୁଁ ଗାଜର ଆଚାର ତିଆରି କରିଛି, ଠିକ୍ ତୁମ ଜେଜେବାପାଙ୍କ ପସନ୍ଦ ଅନୁସାରେ।" },
      { src: require("../../assets/audio/od-IN/kavin.mp3") as number, secs: 5.36, text: "ଜେଜେମା, ମୁଁ ଆଜି ପ୍ରଥମ ଥର ସାମ୍ବାର୍ ତିଆରି କଲି। ଲୁଣ ଟିକେ ଅଧିକ ହୋଇଗଲା!" },
      { src: require("../../assets/audio/od-IN/rupa.mp3") as number, secs: 4.15, text: "ଆଜି ବହୁତ ଥଣ୍ଡା। ମୁଁ ଏକୁଟିଆ ବସି ଚା' ପିଉଛି।" },
    ],
  },
};
