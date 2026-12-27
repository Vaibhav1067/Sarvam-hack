// The voices of the film, all of them Sarvam Bulbul. A line that is already on disk is not made again.
import { existsSync, writeFileSync } from "node:fs";
const N="simran_en_narration", M="simran_hi_conversation", D="roopa_hi_companion", H="shubh_hi_stories_mixed";
export const LINES=[
 ["n1","My Dadi has never installed an app... And she never will.","en-IN",N,.94],
 ["n2","So every Sunday, I told myself... I'll call her tomorrow.","en-IN",N,.94],
 ["n3","Then we built घर FM. A radio station, just for our family.","en-IN",N,.97],
 ["n4","I ask her one question, and send her a link. No sign up. No typing.","en-IN",N,.98],
 ["h1","नमस्ते दादी! मीरा का सवाल है: आपकी पहली नौकरी क्या थी? बड़ा बटन दबाइए और बोलिए।","hi-IN",H,1],
 ["d1","मैं डाकघर में चिट्ठियाँ छाँटती थी। और तुम्हारे दादाजी की चिट्ठी... सबसे पहले मैं ही पढ़ती थी!","hi-IN",D,.92],
 ["n5","Sarvam AI writes down her Hindi, puts it in everyone's language, and a host turns it into a show.","en-IN",N,1],
 ["n6","On Sunday, it lands in our family group. Her real voice first. Then, the same words in mine.","en-IN",N,.99],
 ["e1","I always read your grandfather's letters first!","en-IN","roopa_en_conversational",1],
 ["d2","अरे, चिंता मत करना... बस बाथरूम में ज़रा फिसल गई थी।","hi-IN",D,.9],
 ["n7","And when she tries to hide a fall, Sarvam Prism notices. We are asked to call her first.","en-IN",N,.98],
 ["m1","दादी! आपने उनकी सारी चिट्ठियाँ पढ़ीं?","hi-IN",M,1.04],
 ["d3","सारी की सारी! आ जा बेटा, चाय चढ़ाती हूँ।","hi-IN",D,.94],
 ["n8","She never installed the app. She's just the star of the show.","en-IN",N,.94],
 ["n9","Ghar FM. Call home today.","en-IN",N,.92]];
const K={"api-subscription-key":process.env.SARVAM_API_KEY};
await Promise.all(LINES.map(async([id,text,language_code,speaker,pace])=>{ const out=`voices/${id}.wav`;
 if(!existsSync(out)){ const r=await fetch("https://api.sarvam.ai/text-to-speech",{method:"POST",headers:{...K,"content-type":"application/json"},body:JSON.stringify({text,language_code,model:"bulbul:v4-flash",speaker,pace,output_audio_codec:"wav",speech_sample_rate:24000})}); if(!r.ok){console.log(id,r.status,(await r.text()).slice(0,200));return} writeFileSync(out,Buffer.from((await r.json()).audios[0],"base64")); }
 const {readFileSync}=await import("node:fs"); const f=new FormData();f.append("file",new Blob([readFileSync(out)],{type:"audio/wav"}),"a.wav");f.append("model","saaras:v4");f.append("mode","transcribe");const h=await(await fetch("https://api.sarvam.ai/speech-to-text",{method:"POST",headers:K,body:f})).json();console.log(id,((readFileSync(out).length-44)/48000).toFixed(2),h.transcript);
}));
