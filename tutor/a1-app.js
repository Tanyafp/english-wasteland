(() => {
"use strict";
const KEY="english-tutor-a1-v2", COURSE=window.A1_SCHEDULE, QUESTIONS=window.A1_QUESTIONS||{};
const $=id=>document.getElementById(id);
const STEPS=["Слова в тетрадь","Перевод по предложениям","Правило недели","Вопросы к тексту","Слова вслух","Тетрадь + чтение маме"];
const GLOSS={
 "i":"я","am":"(я) есть","my":"мой, моя","max":"Макс (имя)","ten":"десять","sister":"сестра","is":"(он/она/это) есть","ann":"Энн (имя)","she":"она","six":"шесть","we":"мы","are":"(мы, вы, они) есть",
 "at":"в / на","home":"дом, дома","you":"ты, вы","your":"твой","friend":"друг","name":"имя","sam":"Сэм (имя)","he":"он","eleven":"одиннадцать","in":"в","class":"класс","the":"определённый артикль","small":"маленький","this":"это","mum":"мама","work":"работа","dad":"папа","tired":"уставший","happy":"счастливый","school":"школа","they":"они","friends":"друзья","our":"наш","teacher":"учитель","kind":"добрый","it":"оно, это","a":"неопределённый артикль","good":"хороший","day":"день",
 "have":"иметь / есть у","bag":"сумка","book":"книга","blue":"синий","two":"два","pens":"ручки","pen":"ручка","bike":"велосипед","red":"красный","bikes":"велосипеды","helmets":"шлемы","ready":"готовы","has":"имеет / есть у него","cat":"кот","his":"его","dog":"собака","her":"её","big":"большой","pets":"питомцы","lunch":"обед","soup":"суп","bread":"хлеб","rice":"рис","together":"вместе","mother":"мама","father":"папа",
 "and":"и","how":"как / сколько","old":"лет (возраст)","where":"где","who":"кто","what":"что / какой","colour":"цвет","many":"сколько","does":"вспомогательный глагол","do":"вспомогательный глагол","yes":"да","no":"нет","feel":"чувствовать","like":"нравится / как","him":"его"
};
const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean=v=>String(v||"").toLocaleLowerCase().replace(/ё/g,"е").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim();
const iso=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const seconds=v=>String(Math.floor(v/60)).padStart(2,"0")+":"+String(Math.round(v%60)).padStart(2,"0");
let state={};
try{state=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch{}
state.days=state.days||{};state.events=state.events||[];state.parentPin=state.parentPin||null;state.parentTasks=state.parentTasks||{};
let selectedDate=(COURSE.get(iso())?iso():iso()<COURSE.start?COURSE.start:null);
let parentOpen=false,lastActivity=Date.now(),lastSave=0,recognizer=null,recognizerSerial=0;
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));lastSave=Date.now()}catch(e){message("Браузер не смог сохранить данные. Проверь свободное место и разрешения.",true)}}
function template(){return {step:0,card:0,flipped:false,cardBatch:0,cardPhase:"learn",quizIndex:0,sentence:0,translationReady:false,sentenceCorrect:false,sentenceNotebook:false,grammar:0,question:0,qPhase:"meaning",questionMeaning:false,voice:0,heard:[],noteSigned:false,readSigned:false,activeSeconds:0,complete:false,events:[]}}
function lesson(){return COURSE.get(selectedDate)}
function extraTask(){return state.parentTasks[selectedDate]||""}
function current(){return state.days[selectedDate]||(state.days[selectedDate]=template())}
function oldSessions(){return Object.keys(state.days).filter(d=>state.days[d].complete).length}
function notFuture(){return selectedDate<=iso()}
function record(kind,question,given,correct,ok){const event={date:selectedDate,at:new Date().toISOString(),kind,question,given:String(given),correct:String(correct),ok};state.events.push(event);if(state.events.length>3000)state.events=state.events.slice(-3000);state.days[selectedDate].events.push(event);lastActivity=Date.now();save()}
function message(text,error=false){$("notice").innerHTML='<div class="'+(error?"error-msg":"success-msg")+'">'+safe(text)+'</div>'}
function closeMic(){recognizerSerial++;if(recognizer){try{recognizer.abort()}catch{}recognizer=null}}
function stepNames(l){return STEPS.map((s,i)=>'<span class="'+(current().step>i?"done":current().step===i?"current":"")+'">'+(current().step>i?"✓ ":"○ ")+safe(s)+'</span>').join("")}
function getStepProgress(s,l){if(s.complete)return 6;return Math.min(6,s.step)}
function advance(){const s=current();if(s.step<5)s.step++;else s.step=6;s.flipped=false;s.translationReady=false;s.sentenceCorrect=false;s.sentenceNotebook=false;s.questionMeaning=false;s.qPhase="meaning";save();render()}
function bad(text){message(text,true)}
function pickOptions(correct,others,salt=0){
 const arr=[correct,...others.filter(x=>x!==correct).slice(0,2)];
 let shift=(salt%3+3)%3;
 return arr.slice(shift).concat(arr.slice(0,shift));
}
function chooseHtml(options){return '<div class="options">'+options.map(v=>'<button type="button" data-option="'+safe(v)+'">'+safe(v)+'</button>').join("")+'</div>'}
function wireOptions(fn){
 $("task").querySelectorAll("[data-option]").forEach(b=>b.onclick=()=>fn(b.dataset.option));
}
function renderCalendar(){
 $("calendar").innerHTML=COURSE.calendar().filter(d=>d.lesson).map(d=>{
  const s=state.days[d.date],future=d.date>iso(),done=s?.complete;
  return '<button type="button" data-day="'+d.date+'" '+(future?"disabled":"")+' class="calday '+(selectedDate===d.date?"selected ":"")+(done?"done ":"")+(future?"future":"")+'"><b>'+d.date.slice(5)+'</b><span>'+safe(d.label)+'</span><small>'+(done?"✓ Сдано":s?.step?"В процессе":future?"По расписанию":d.date===iso()?"Сегодня":"Не выполнено")+'</small></button>';
 }).join("");
 $("calendar").querySelectorAll("[data-day]").forEach(b=>b.onclick=()=>{closeMic();selectedDate=b.dataset.day;lastActivity=Date.now();render()});
}
function baseRender(){
 const l=lesson();renderCalendar();
 if(!l){
  const weekend=iso()>=COURSE.start&&iso()<=COURSE.end&&[0,6].includes(COURSE.weekday(iso()));
  const heading=weekend?"Сегодня выходной":"Первые две недели курса завершены";
  $("lessonTitle").textContent=heading;$("lessonIntro").textContent="Нет обязательного занятия. Можно открыть пропущенный день в календаре и завершить его.";
  $("levelTag").textContent="Английский A1";$("dateTag").textContent=iso();
  $("statTime").textContent="—";$("statSteps").textContent="—";$("statWeek").textContent="A1";
  $("stepTrack").style.width="0%";$("roadmap").innerHTML="";
  $("task").innerHTML='<div class="success-msg"><h3>'+heading+'</h3><p>'+(weekend?"Суббота и воскресенье свободны.":"Новые занятия появятся после добавления следующего блока.")+'</p></div>';
  $("notice").innerHTML="";return false;
 }
 $("lessonTitle").textContent=l.title;$("dateTag").textContent=selectedDate+" · "+l.minutes+" минут";$("statWeek").textContent="A1 · неделя "+l.weekNo;
 $("lessonIntro").textContent="Одна тема недели: "+l.grammarTheme+". Слова и перевод — с опорой на подсказки. В конце взрослый проверяет тетрадь и чтение."+(extraTask()?" Дополнительно в тетради: "+extraTask():"");
 if(!notFuture()){
  $("levelTag").textContent="A1 · подготовка";
  $("statTime").textContent="00:00";
  $("statSteps").textContent="0 / 6";
  $("stepTrack").style.width="0%";
  $("roadmap").innerHTML=STEPS.map(s=>'<span>'+safe(s)+'</span>').join("");
  $("task").innerHTML='<div class="eyebrow">Следующая учебная неделя</div><h3>Старт — 14 декабря 2026 года</h3><p>Сегодня можно подготовить обычную тетрадь: написать на обложке «English Tutor A1», разлиновать первую страницу и познакомиться с планом. Сам урок откроется по расписанию.</p><div class="ref"><b>Первый текст:</b><p>'+l.lines.map(p=>safe(p[0])).join(" ")+'</p><p><b>Что писать:</b> дату, 6 слов с переводом, 5 предложений с переводом, 4 примера на I am / he is / we are.</p></div><p>Тетрадь проверит взрослый в конце урока. Старая история занятий сохранена отдельно.</p>';
  $("notice").innerHTML="";return false;
 }
 let s=current();$("levelTag").textContent=l.type==="review"?"A1 · пятничная проверка":"A1 · обычный урок";
 $("statTime").textContent=seconds(s.activeSeconds)+" / "+seconds(l.minutes*60);
 $("statSteps").textContent=getStepProgress(s,l)+" / 6";
 $("stepTrack").style.width=(getStepProgress(s,l)/6*100)+"%";
 $("roadmap").innerHTML=stepNames(l);
 $("notice").innerHTML="";
 return true;
}
function render(){
 if(!$("studentPanel").classList.contains("hidden")){
  if(!baseRender())return;
  const s=current(),l=lesson();
  if(s.complete){renderDone(l,s);return}
  switch(s.step){
   case 0:renderCards(l,s);break;
   case 1:renderSentences(l,s);break;
   case 2:renderGrammar(l,s);break;
   case 3:renderQuestions(l,s);break;
   case 4:renderVoice(l,s);break;
   case 5:renderNotebook(l,s);break;
   default:renderPractice(l,s);
  }
 }else if(parentOpen)renderParent();
}
function renderCards(l,s){
 s.cardBatch=s.cardBatch||0;s.cardPhase=s.cardPhase||"learn";
 const start=s.cardBatch,end=Math.min(start+4,l.vocab.length);
 if(start>=l.vocab.length){advance();return}
 if(s.cardPhase==="quiz"){
   const i=s.quizIndex||start,p=l.vocab[i];
   if(i>=end){
     s.cardBatch=end;s.card=end;s.quizIndex=end;s.cardPhase="learn";s.flipped=false;save();
     if(end>=l.vocab.length)advance();else render();return;
   }
   const other=l.vocab.filter((_,idx)=>idx!==i).map(x=>x[1]);
   const options=pickOptions(p[1],other,i);
   $("task").innerHTML='<div class="step-p">Этап 1 из 6 · контроль группы слов '+(Math.floor(start/4)+1)+' · '+(i-start+1)+'/'+(end-start)+'</div><h3>Одна попытка: выбери перевод</h3><div class="sentence">'+safe(p[0])+'</div><p>Если ошибёшься, повторим карточки этой группы и начнём проверку заново. Никаких случайных кликов.</p>'+chooseHtml(options)+'<p class="inline-help">Сначала подумай. Ответ можно выбрать только один раз.</p>';
   wireOptions(v=>{
     const ok=clean(v)===clean(p[1]);
     record("vocabulary",p[0],v,p[1],ok);
     if(ok){s.quizIndex=i+1;save();render();message("Правильно!")}
     else{
       s.cardPhase="learn";s.card=start;s.quizIndex=start;s.flipped=false;s.vocabRestarts=(s.vocabRestarts||0)+1;save();render();
       bad("Ошибка. Начни эту небольшую группу карточек заново. После повторения снова будет проверка.");
     }
   });
   return;
 }
 const i=s.card;
 if(i>=end){s.cardPhase="quiz";s.quizIndex=start;save();render();return}
 const p=l.vocab[i];
 $("task").innerHTML='<div class="step-p">Этап 1 из 6 · группа '+(Math.floor(start/4)+1)+' · карточка '+(i-start+1)+'/'+(end-start)+'</div><h3>Сначала выучи — потом проверим</h3><p>Прочитай вслух и переверни карточку. Перепиши слово и перевод в тетрадь. После каждой маленькой группы будет зачёт без второго выбора.</p><button class="flash '+(s.flipped?"flipped":"")+'" id="flip"><strong>'+safe(s.flipped?p[1]:p[0])+'</strong><small>'+(s.flipped?safe(p[0]):"Нажми, чтобы увидеть перевод")+'</small></button><div class="action-row" style="margin-top:15px"><button id="sayWord">🔊 Послушать</button><button class="primary" id="cardSaved" '+(s.flipped?"":"disabled")+'>Записал в тетрадь →</button></div><p class="inline-help">Мама проверит записи в конце урока.</p>';
 $("flip").onclick=()=>{s.flipped=!s.flipped;save();render()};
 $("sayWord").onclick=()=>speak(p[0]);
 $("cardSaved").onclick=()=>{s.card++;s.flipped=false;save();render()};
}
function tokenHints(en){
 return en.split(/(\s+)/).map(token=>{if(/^\s+$/.test(token))return token;
  const key=clean(token);return '<span data-vocab="'+safe(key)+'" title="Нажми для перевода">'+safe(token)+'</span>';
 }).join("");
}
function renderSentences(l,s){
 const line=l.lines[s.sentence];
 if(!line){advance();return}
 const variants=l.lines.filter((p,i)=>i!==s.sentence).map(p=>p[1]);const options=pickOptions(line[1],variants,s.sentence);
 $("task").innerHTML='<div class="step-p">Этап 2 из 6 · предложение '+(s.sentence+1)+'/'+l.lines.length+'</div><h3>Переводим по одному предложению</h3><p>Нажми на непонятное английское слово — появится подсказка. Затем выбери смысл предложения и перепиши перевод от руки.</p><div class="sentence">'+tokenHints(line[0])+'</div><p class="inline-help" id="wordHint">Слова можно нажимать по одному — это не ошибка.</p><button id="showMeaning">Разобрать предложение</button><div id="meaningHelp" class="hidden translation">'+safe(line[1])+'</div><h4>Как перевести предложение?</h4>'+chooseHtml(options)+
 (s.sentenceCorrect?'<div class="success-msg">✓ Перевод понятен. Теперь запиши его в тетрадь.</div><button class="primary" id="sentenceWritten">Я записал перевод →</button>':'');
 $("task").querySelectorAll("[data-vocab]").forEach(b=>b.onclick=()=>{$("wordHint").textContent=b.textContent+": "+(GLOSS[b.dataset.vocab]||"Подсказка для этого слова пока не добавлена; смотри общий смысл предложения.")});
 $("showMeaning").onclick=()=>{$("meaningHelp").classList.remove("hidden");lastActivity=Date.now()};
 if(s.sentenceCorrect){$("task").querySelectorAll("[data-option]").forEach(b=>b.disabled=true);
  $("sentenceWritten").onclick=()=>{s.sentence++;s.sentenceCorrect=false;save();if(s.sentence>=l.lines.length)advance();else render()};
 }else wireOptions(v=>{
  const ok=clean(v)===clean(line[1]);record("translation",line[0],v,line[1],ok);
  if(ok){s.sentenceCorrect=true;save();render();message("Правильно. Теперь запиши перевод предложения от руки.")}
  else bad("Пока не совпадает. Нажми «Разобрать предложение», проверь перевод слов и попробуй снова.");
 });
}
function renderGrammar(l,s){
 const q=l.grammar[s.grammar];if(!q){advance();return}
 const choices=l.weekNo===1?["am","is","are"]:["have","has","is"];
 $("task").innerHTML='<div class="step-p">Этап 3 из 6 · упражнение '+(s.grammar+1)+'/'+l.grammar.length+'</div><h3>Одно правило на всю неделю</h3><div class="rule"><b>'+safe(l.rule)+'</b><table class="rule-table">'+l.table.map(r=>'<tr><td>'+safe(r[0])+'</td><td><b>'+safe(r[1])+'</b></td><td>'+safe(r[2])+'</td></tr>').join("")+'</table></div><p>Вставь правильное слово:</p><div class="sentence">'+safe(q[0])+'</div>'+chooseHtml(choices);
 wireOptions(v=>{const ok=clean(v)===clean(q[1]);record("grammar",q[0],v,q[1],ok);
  if(ok){s.grammar++;save();render();message("Верно!")}
  else bad("Сейчас неверно. Посмотри таблицу: "+q[2]+". Затем выбери ещё раз.");
 });
}
function renderQuestions(l,s){
 const qs=QUESTIONS[l.id]||[];const q=qs[s.question];
 if(!q){advance();return}
 const first=s.qPhase==="meaning";
 const questionRuOptions=pickOptions(q[1],qs.filter((x,i)=>i!==s.question).map(x=>x[1]).concat(["Где находится школа?","Это хорошее утро?"]),s.question);
 $("task").innerHTML='<div class="step-p">Этап 4 из 6 · вопрос '+(s.question+1)+'/'+qs.length+' · '+(first?"переводим вопрос":"отвечаем")+'</div><h3>Сначала понять вопрос, потом ответить</h3><div class="sentence">'+tokenHints(q[0])+'</div><p class="inline-help" id="wordHint">Нажимай незнакомые слова в вопросе, чтобы увидеть смысл.</p>'+
 (first?'<p><b>Что означает этот вопрос по-русски?</b></p>'+chooseHtml(questionRuOptions):
 '<p><b>Подсказка из текста:</b> '+safe(q[4])+'</p><p><b>Выбери ответ по-английски:</b></p>'+chooseHtml(pickOptions(q[2],q[3],s.question)));
 $("task").querySelectorAll("[data-vocab]").forEach(b=>b.onclick=()=>{$("wordHint").textContent=b.textContent+": "+(GLOSS[b.dataset.vocab]||"Посмотри смысл предложения в тексте.")});
 wireOptions(v=>{
  const target=first?q[1]:q[2],ok=clean(v)===clean(target);
  record(first?"question-meaning":"question-answer",q[0],v,target,ok);
  if(ok){if(first)s.qPhase="answer";else{s.qPhase="meaning";s.question++}save();render();message(first?"Верно: теперь можно искать ответ в тексте.":"Правильно!")}
  else bad(first?"Сначала разбери незнакомые слова в вопросе и попробуй ещё раз.":"Прочитай предложенную строку из текста и найди ответ. Угадывание не поможет.");
 });
}
function speak(word){
 try{if(!window.speechSynthesis)throw Error("Нет озвучивания");window.speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(word);u.lang="en-US";u.rate=.72;window.speechSynthesis.speak(u)}
 catch{message("Озвучивание сейчас недоступно. Можно попросить взрослого прочитать слово.",true)}
}
function openPinCheck(kind,word){
 $("task").innerHTML='<div class="step-p">Ручная проверка произношения</div><h3>Проверяет взрослый</h3><p>Послушай, как Святослав произносит <b>'+safe(word)+'</b> по образцу. Если произношение понятное, введи свой PIN. Если PIN ещё не создан, сначала создай его в кабинете родителя.</p><div class="action-row"><input type="password" id="manualPin" placeholder="PIN взрослого" autocomplete="off"><button id="confirmManual" class="primary">Я услышала слово правильно</button><button id="backVoice">Вернуться</button></div>';
 $("backVoice").onclick=()=>render();
 $("confirmManual").onclick=async()=>{
  if(!state.parentPin){bad("Сначала установи родительский PIN в кабинете.");return}
  if(!await checkPin($("manualPin").value)){bad("Неверный PIN");return}
  const ss=current();ss.heard.push({word,mode:"adult",at:new Date().toISOString()});
  record("voice-parent",word,"Проверил взрослый",word,true);ss.voice++;save();
  if(ss.voice>=lesson().oral.length)advance();else render();
 };
}
function renderVoice(l,s){
 const word=l.oral[s.voice];if(!word){advance();return}
 $("task").innerHTML='<div class="step-p">Этап 5 из 6 · произношение '+(s.voice+1)+'/'+l.oral.length+'</div><h3>Слушай и произнеси слово</h3><p>Здесь отвечать можно <b>только голосом</b> (или произнести слово взрослому для проверки). Напечатать ответ нельзя.</p><div class="flash"><strong>'+safe(word)+'</strong><small>Повтори за образцом. Можно прослушать несколько раз.</small></div><div class="action-row" style="margin-top:15px"><button id="audioSample">🔊 Послушать образец</button><button class="primary microphone" id="micStart">🎤 Произнести слово</button><button id="adultVoice">Проверить с мамой</button></div><p class="inline-help" id="voiceHelp">Распознавание может ошибаться: неверно услышанное слово не ухудшает оценку.</p>';
 $("audioSample").onclick=()=>speak(word);
 $("adultVoice").onclick=()=>openPinCheck("voice",word);
 $("micStart").onclick=()=>{
  const E=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!E){$("voiceHelp").textContent="Здесь нет распознавания речи. Попроси маму проверить произношение.";return}
  try{
   closeMic();const mine=++recognizerSerial,r=new E();recognizer=r;r.lang="en-US";r.maxAlternatives=3;r.interimResults=false;r.continuous=false;
   const b=$("micStart");b.disabled=true;b.textContent="🎤 Слушаю…";$("voiceHelp").textContent="Произнеси одно слово.";
   r.onresult=e=>{
    if(mine!==recognizerSerial)return;
    const alternatives=Array.from(e.results[0]||[]).map(x=>x.transcript);
    const heard=alternatives[0]||"",ok=alternatives.some(v=>clean(v)===clean(word));
    if(ok){const ss=current();if(ss.step!==4||ss.voice!==s.voice)return;
      ss.heard.push({word,mode:"speech",at:new Date().toISOString(),recognized:heard});record("voice",word,heard,word,true);
      ss.voice++;save();closeMic();if(ss.voice>=l.oral.length)advance();else render();
      message("Слово распознано: "+word+". Хорошо! Но это не оценка каждого звука.");
    }else{
     $("voiceHelp").textContent="Браузер услышал: «"+heard+"». Возможно, он ошибся. Послушай образец и попробуй ещё раз — без штрафа.";
    }
   };
   r.onerror=e=>{if(mine!==recognizerSerial)return;
    $("voiceHelp").textContent=({"no-speech":"Речь не распознана.","network":"Сервис распознавания сейчас недоступен.","not-allowed":"Разреши доступ к микрофону в браузере.","audio-capture":"Микрофон не найден."}[e.error]||"Сбой микрофона: "+e.error)+". Можно повторить или обратиться к взрослому.";
   };
   r.onend=()=>{if(mine!==recognizerSerial)return;recognizer=null;if(b.isConnected){b.disabled=false;b.textContent="🎤 Произнести слово"}};
   r.start();
  }catch(e){$("voiceHelp").textContent="Не получилось включить микрофон: "+e.message;$("micStart").disabled=false;$("micStart").textContent="🎤 Попробовать снова"}
 };
}
async function hashPin(pin,salt){const data=new TextEncoder().encode(salt+"|"+pin);const bytes=await crypto.subtle.digest("SHA-256",data);return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("")}
async function checkPin(pin){if(!state.parentPin)return false;return (await hashPin(pin,state.parentPin.salt))===state.parentPin.digest}
function renderNotebook(l,s){
 $("task").innerHTML='<div class="step-p">Этап 6 из 6 · проверка взрослым</div><h3>Покажи тетрадь и прочитай текст маме</h3><p>В тетради должны быть дата, '+l.vocab.length+' слов с переводом, '+l.lines.length+' английских предложений с переводом на русский, четыре примера на правило и одна собственная короткая фраза.</p>'+
 '<div class="notebook-box"><b>Текст для чтения вслух с переводом:</b>'+l.lines.map((x,i)=>'<p><b>'+(i+1)+'. '+safe(x[0])+'</b> <span class="muted small">— переведи маме своими словами</span></p>').join("")+'</div>'+
 (extraTask()?'<div class="notebook-box"><b>Дополнительное задание от мамы:</b><p>'+safe(extraTask())+'</p><p class="muted small">Выполни это задание в тетради и покажи вместе с остальными записями.</p></div>':'')+
 '<p>Мама должна лично посмотреть записи и послушать, как Слава читает каждое предложение и переводит его. Только тогда поставь две отметки.</p>'+
 '<div class="checklist"><label><input id="writtenCheck" type="checkbox"> Я проверила записи и перевод в бумажной тетради.</label><label><input id="spokenCheck" type="checkbox"> Я послушала чтение английского текста и перевод вслух.</label></div>'+
 '<div class="action-row"><input id="notebookPin" type="password" placeholder="PIN родителя" autocomplete="off"><button id="acceptNotebook" class="primary">Подтвердить урок</button></div><p class="inline-help">Один чек без другого не засчитывается. PIN устанавливается в кабинете родителя.</p>';
 $("acceptNotebook").onclick=async()=>{
  if(!$("writtenCheck").checked||!$("spokenCheck").checked){bad("Нужны обе проверки: тетрадь и чтение с переводом.");return}
  if(!state.parentPin){bad("Сначала установи PIN в разделе «Для родителя».");return}
  if(!await checkPin($("notebookPin").value)){bad("PIN не подошёл. Подтверждение не записано.");return}
  s.noteSigned=true;s.readSigned=true;s.checkedAt=new Date().toISOString();
  record("parent-notebook","тетрадь и устный перевод","Подтвердил взрослый","2 проверки",true);
  advance();message("Тетрадь и чтение подтверждены. Осталось выполнить норму активного времени, если она ещё не набрана.");
 };
}
function renderPractice(l,s){
 if(s.complete){renderDone(l,s);return}
 if(s.activeSeconds>=l.minutes*60){complete();return}
 const at=(s.practiceCursor||0)%l.vocab.length,p=l.vocab[at];
 $("task").innerHTML='<div class="step-p">Все шесть этапов выполнены ✓</div><h3>Закрепляем материал до конца урока</h3><p>Осталось активного времени: <b>'+seconds(Math.max(0,l.minutes*60-s.activeSeconds))+'</b>. Не нужно сидеть без дела: повтори карточку и произнеси слово.</p><div class="flash"><strong>'+safe(p[0])+'</strong><small>'+safe(p[1])+'</small></div><div class="action-row" style="margin-top:14px"><button id="listenAgain">🔊 Послушать</button><button id="nextAgain" class="primary">Повторил слово →</button></div><p class="inline-help">Таймер считает только активное время во вкладке, а не время ожидания с закрытой программой.</p>';
 $("listenAgain").onclick=()=>speak(p[0]);
 $("nextAgain").onclick=()=>{s.practiceCursor=(s.practiceCursor||0)+1;lastActivity=Date.now();save();render()};
}
function complete(){
 const s=current(),l=lesson();if(!l||s.step<6||s.activeSeconds<l.minutes*60||!s.noteSigned||!s.readSigned)return;
 s.complete=true;s.completedAt=new Date().toISOString();save();render();
}
function renderDone(l,s){
 $("task").innerHTML='<div class="success-msg"><h3>✓ Урок сдан и сохранён</h3><p>Отработано '+seconds(s.activeSeconds)+'. Все письменные задания, чтение и проверки завершены.</p><p>В следующий учебный день откроется новая тема. Суббота и воскресенье — выходные.</p></div>';
}
function showParent(){closeMic();$("studentPanel").classList.add("hidden");$("parentPanel").classList.remove("hidden");renderParent()}
function showStudent(){$("parentPanel").classList.add("hidden");$("studentPanel").classList.remove("hidden");render()}
function renderParentAssignments(){
 const select=$("extraDay");
 if(!select)return;
 const entries=COURSE.calendar().filter(d=>d.lesson);
 const previous=select.value;
 select.innerHTML=entries.map(d=>'<option value="'+d.date+'">'+d.date+' · '+safe(d.label)+'</option>').join("");
 const desired=entries.some(d=>d.date===previous)?previous:(entries.find(d=>d.date>=iso())||entries[0]).date;
 select.value=desired;
 $("extraTask").value=state.parentTasks[desired]||"";
}
function updateExtraField(){
 const date=$("extraDay").value;
 $("extraTask").value=state.parentTasks[date]||"";
 $("extraTaskStatus").textContent="";
}
function renderParent(){
 $("parentAuth").classList.toggle("hidden",parentOpen);
 $("parentDetails").classList.toggle("hidden",!parentOpen);
 if(!parentOpen)return;
 renderParentAssignments();
 const items=COURSE.calendar().filter(x=>x.lesson);
 $("parentReport").innerHTML='<p><b>Сдано:</b> '+oldSessions()+' из '+items.length+' уроков. <b>Всего ошибок:</b> '+state.events.filter(e=>!e.ok).length+'.</p><div class="report-scroll"><table class="report-table"><thead><tr><th>Дата</th><th>Урок</th><th>Время</th><th>Статус</th><th>Ошибок</th></tr></thead><tbody>'+items.map(x=>{
  const s=state.days[x.date],errors=state.events.filter(e=>e.date===x.date&&!e.ok).length;
  return '<tr><td>'+x.date.slice(5)+'</td><td>'+safe(x.label)+'</td><td>'+seconds(s?.activeSeconds||0)+'</td><td>'+(s?.complete?"✓ сдано":s?.step?"В процессе":"Нет")+'</td><td>'+errors+'</td></tr>';
 }).join("")+'</tbody></table></div>'+
 '<h3>Где ошибался Святослав</h3>'+
 '<div class="report-scroll"><table class="report-table"><thead><tr><th>Дата</th><th>Тип задания</th><th>Что проверяли</th><th>Ответ</th><th>Правильно</th></tr></thead><tbody>'+
 (state.events.filter(e=>!e.ok).slice(-30).reverse().map(e=>
 '<tr><td>'+safe(e.date.slice(5))+'</td><td>'+safe(e.kind)+'</td><td>'+safe(e.question)+'</td><td>'+safe(e.given)+'</td><td>'+safe(e.correct)+'</td></tr>').join("")||
 '<tr><td colspan="5">Ошибок пока нет</td></tr>')+
 '</tbody></table></div><p class="muted small">Ответы, ошибки, родительские проверки и результаты устного распознавания сохраняются только в этом браузере.</p>';
}
$("toStudent").onclick=showStudent;$("toParent").onclick=showParent;
$("parentLogin").onclick=async()=>{
 const pin=$("parentPin").value.trim();
 if(pin.length<4){$("parentLoginError").textContent="Нужно хотя бы 4 цифры.";return}
 try{
  if(!state.parentPin){const salt=Array.from(crypto.getRandomValues(new Uint8Array(8))).join("-");
   state.parentPin={salt,digest:await hashPin(pin,salt)};save();parentOpen=true;
  }else if(await checkPin(pin)){parentOpen=true}else{$("parentLoginError").textContent="Неверный PIN";return}
  $("parentPin").value="";$("parentLoginError").textContent="";renderParent();
 }catch(e){$("parentLoginError").textContent="Не получилось открыть PIN. Используй HTTPS или localhost: "+e.message}
};
$("extraDay").onchange=updateExtraField;
$("saveExtraTask").onclick=()=>{
 const date=$("extraDay").value,note=$("extraTask").value.trim();
 const existing=state.days[date];
 const started=existing&&(existing.step>0||existing.card>0||existing.cardBatch>0||existing.activeSeconds>0||existing.events?.length>0);
 if(started){
  $("extraTaskStatus").textContent="Урок уже начат. Чтобы не менять задания посреди прохождения, выбери другой день.";
  return;
 }
 if(note.length>400){$("extraTaskStatus").textContent="Сократи задание до 400 символов.";return}
 if(note)state.parentTasks[date]=note;
 else delete state.parentTasks[date];
 save();
 $("extraTaskStatus").textContent=note?"Дополнительное задание сохранено на "+date+".":"Дополнительное задание для этого дня очищено.";
};
$("parentLogout").onclick=()=>{parentOpen=false;renderParent()};
$("export").onclick=()=>{
 const blob=new Blob([JSON.stringify({createdAt:new Date().toISOString(),days:state.days,events:state.events,parentTasks:state.parentTasks},null,2)],{type:"application/json"});
 const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="english-tutor-a1-report.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
["pointerdown","keydown","scroll"].forEach(ev=>document.addEventListener(ev,()=>lastActivity=Date.now(),{passive:true}));
document.addEventListener("visibilitychange",()=>{lastActivity=Date.now();save()});
window.addEventListener("beforeunload",save);
setInterval(()=>{
 if($("studentPanel").classList.contains("hidden")||!notFuture()||!lesson())return;
 const s=current();if(s.complete)return;
 if(document.visibilityState==="visible"&&document.hasFocus()&&Date.now()-lastActivity<60000){
  s.activeSeconds++;if(Date.now()-lastSave>8000)save();
 }
 $("statTime").textContent=seconds(s.activeSeconds)+" / "+seconds(lesson().minutes*60);
 if(s.step>=6&&s.activeSeconds>=lesson().minutes*60)complete();
},1000);
render();
})();