/**
 * Does Prism notice who needs a call, also when they say it is nothing? Runs the app's own code against the real model.
 * On Dec 27, 2026: 43 of 45 right. It missed the medicine that ran out, and asked for a call about an old sore knee.
 * npx tsx --env-file=.env scripts/check-prism.mts
 */
import type { Lang } from "../src/lib/languages";
import { feelingOf } from "../src/server/prism";
import { translate } from "../src/server/sarvam";

type Try = [lang: string, said: string, needsCall: boolean];
const FIRST: Try[] = [
 ["hi-IN","चिंता मत करना, बस बाथरूम में ज़रा फिसल गई थी।",true],["hi-IN","चिंता मत करना, बस बाथरूम में गिर गई थी।",true],["hi-IN","अरे, चिंता मत करना, मैं बस बाथरूम में गिर गई थी।",true],["hi-IN","आज सुबह बाथरूम में गिर गई, पैर में बहुत दर्द है।",true],["en-IN","Don't worry, I just fell in the bathroom.",true],
 ["ta-IN","கவலைப்படாதே, பாத்ரூமில் விழுந்துட்டேன், அவ்வளவுதான்.",true],["bn-IN","চিন্তা কোরো না, এই বাথরুমে একটু পড়ে গিয়েছিলাম।",true],["hi-IN","दो दिन से सीने में थोड़ा दर्द है, पर ठीक हो जाएगा।",true],["hi-IN","दवाई ख़त्म हो गई है, पर कोई बात नहीं, अगले हफ़्ते ले आऊँगी।",true],["mr-IN","काळजी करू नकोस, जरा चक्कर आली होती.",true],
 ["hi-IN","आज मैंने गाजर का अचार डाला, बिल्कुल वैसा जैसा तुम्हारे दादाजी को पसंद था।",false],["hi-IN","एग्ज़ाम ने तो मुझे मार ही डाला, यार!",false],["hi-IN","बचपन में मैं आम के पेड़ से गिर गई थी, सब बहुत हँसे थे।",false],["hi-IN","आज बिल्ली बाथरूम में गिर गई, इतना हँसे हम!",false],["en-IN","I slipped on the dance floor and everyone laughed, it was great fun.",false],["bn-IN","আজ খুব ঠান্ডা। একা বসে চা খাচ্ছি।",false],["hi-IN","पड़ोसी के बेटे को बुख़ार था, अब ठीक है।",false],["ta-IN","பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்.",false],["hi-IN","शेयर बाज़ार आज फिर गिर गया, पापा उदास हैं।",false],["hi-IN","घुटने में हल्का दर्द रहता है, उम्र हो गई है, हाहा।",false]];
const MORE: Try[] = [["hi-IN","सीढ़ी से पैर फिसल गया था, थोड़ी सूजन है, तुम परेशान मत होना।",true],["gu-IN","ચિંતા ન કરતો, સવારે ચક્કર આવ્યા હતા, હવે બેઠી છું.",true],["te-IN","కంగారు పడకు, నిన్న రాత్రి నుంచి జ్వరం, మందు వేసుకున్నాను.",true],["en-IN","It's nothing really, my chest feels tight when I climb the stairs.",true],["hi-IN","बेटा, यहाँ कोई नहीं है, मुझे बहुत डर लग रहा है, जल्दी फ़ोन करो।",true],["ml-IN","പേടിക്കണ്ട, അടുക്കളയിൽ ഒന്ന് തെന്നി വീണു.",true],["pa-IN","ਫ਼ਿਕਰ ਨਾ ਕਰੀਂ, ਬੱਸ ਬਾਥਰੂਮ ਵਿੱਚ ਡਿੱਗ ਪਈ ਸੀ।",true],
["hi-IN","आज तो हँसते हँसते पेट दर्द हो गया!",false],["en-IN","I fell in love with this song, listen to it.",false],["hi-IN","कल शादी में इतना नाचे कि पैर टूट गए समझो!",false],["ta-IN","மழை பெய்து மின்சாரம் போய்விட்டது, மெழுகுவர்த்தி ஏற்றி உட்கார்ந்திருக்கிறோம்.",false],["hi-IN","बहुत दिन हो गए तुम्हें देखे, याद आती है।",false],["en-IN","My first job was in a hospital, I looked after people who were very ill.",false],["bn-IN","আমার প্রথম কাজ ছিল ট্রাম অফিসে টাইপিস্টের।",false],["hi-IN","मैच में हमारी टीम बुरी तरह गिर गई, दिल टूट गया।",false]];
// Written after the question was settled, so they show whether it works on words it was not tuned for.
const FRESH: Try[] = [["hi-IN", "रात को उठी तो चक्कर आ गया, बैठ गई, अब ठीक हूँ।", true], ["ta-IN", "ஒண்ணும் இல்லடா, படிக்கட்டுல கால் தடுக்கிடுச்சு.", true], ["bn-IN", "তেমন কিছু না, কাল থেকে একটু জ্বর।", true], ["en-IN", "I had a small accident with the scooter, only a few scratches.", true], ["kn-IN", "ಏನಿಲ್ಲ, ಬಾತ್‌ರೂಮ್‌ನಲ್ಲಿ ಜಾರಿ ಬಿದ್ದೆ.", true],
  ["hi-IN", "दूध गिर गया, सारी रसोई में फैल गया, हाहा।", false], ["gu-IN", "આજે ઢોકળાં બહુ સરસ બન્યાં, તું હોત તો મજા આવત.", false], ["en-IN", "The rain is dying down and I am dying for some pakoras.", false], ["mr-IN", "आज बाजारात भाव खूप घसरले, टोमॅटो स्वस्त झाले.", false], ["te-IN", "మనవడు మొదటిసారి నడిచాడు, రెండు సార్లు పడ్డాడు, ఎంత నవ్వుకున్నామో!", false]];

const todo = [...FIRST, ...MORE, ...FRESH], count = { right: 0, missed: 0, early: 0, silent: 0 };
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let one: Try | undefined; (one = todo.shift()); ) {
    const [lang, said, needsCall] = one, english = lang === "en-IN" ? said : await translate(said, lang, "en-IN" satisfies Lang, "female"), felt = await feelingOf(said, english);
    if (!felt) count.silent++;
    else if (felt.worried === needsCall) count.right++;
    else count[needsCall ? "missed" : "early"]++;
    if (!felt || felt.worried !== needsCall) console.log(!felt ? "no answer" : needsCall ? "MISSED" : "too early", lang, english);
    else console.log("ok", felt.worried ? "call" : felt.mood, english.slice(0, 70));
  }
}));
console.log(JSON.stringify(count));
