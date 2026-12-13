'use strict';
// Standalone example. Only the six fictional shares printed on this page are used.
const el = id => document.getElementById(id);
const sheet = el('example');
const plot = sheet.querySelector('.columns');
const bars = [...plot.querySelectorAll('button')];
const trips = bars.map(bar => ({
  year: bar.querySelector('b').textContent,
  share: Number.parseInt(bar.querySelector('span').textContent,10)
}));
const change = el('change'), reset = el('reset'), goal = el('goal');
const labels = el('labels'), highlight = el('highlight'), gridlines = el('gridlines');
const defaultFirst = 2, defaultSecond = 5;
let first = defaultFirst, second = defaultSecond, pending = null, studio = false;

function describe(headline, detail) {
  el('question').textContent = headline;
  el('answer').textContent = detail;
}

function relativeGap(gap, base) {
  const rounded = Number((100*gap/base).toFixed(1));
  return {value:rounded+'%', exact:(gap*100)%base===0};
}

function equation(gap, trip) {
  const rate = relativeGap(gap,trip.share);
  return trip.year+' base · '+gap+' ÷ '+trip.share+(rate.exact?' = ':' ≈ ')+rate.value;
}

function compare() {
  const choosing = pending !== null;
  const base = trips[pending ?? first];
  const other = trips[second];
  sheet.classList.toggle('choosing',choosing);
  el('hint').textContent = choosing
    ? base.year+' selected. Pick another year.'
    : base.year+' is the base. Pick any two bars.';
  plot.setAttribute('role','group');
  plot.setAttribute('aria-label','Share of trips by year');
  plot.setAttribute('aria-describedby','hint keys');
  bars.forEach((bar,i) => {
    const from = i === (pending ?? first);
    const to = !choosing && i === second;
    bar.disabled = false;
    bar.className = from ? 'first' : to ? 'second' : '';
    bar.querySelector('small').textContent = from ? 'From' : to ? 'To' : '';
    bar.setAttribute('aria-label',trips[i].year+', '+trips[i].share+'%'+(from?', starting year':to?', comparison year':''));
    bar.setAttribute('aria-pressed',String(from||to));
  });
  reset.hidden = choosing || (first===defaultFirst && second===defaultSecond);
  change.hidden = false;
  change.textContent = choosing ? 'Cancel selection' : 'Swap years ⇄';
  el('reason').hidden = choosing;
  if (choosing) {
    describe(base.year+' · '+base.share+'%', 'Pick another bar to compare it with '+base.year+'.');
    return;
  }
  const gap = Math.abs(other.share-base.share);
  const rate = relativeGap(gap,base.share);
  const direction = other.share>base.share ? 'higher' : 'lower';
  const units = gap===1 ? 'percentage point' : 'percentage points';
  describe((rate.exact?'':'About ')+rate.value+' '+direction,
    other.share+'% in '+other.year+' compared with '+base.share+'% in '+base.year+'.\nA gap of '+gap+' '+units+'.');
  // The same magnitude is measured against a different denominator after swapping.
  const low=Math.min(base.share,other.share), high=Math.max(base.share,other.share);
  el('why').textContent = 'A gap of '+gap+(gap===1?' point':' points')+' makes up more of '+low+'% than of '+high+'%.';
  const equations = el('math').children;
  equations[0].textContent = equation(gap,base);
  equations[1].textContent = equation(gap,other);
}

// These prompts illustrate design trade-offs. They make no predictions about readers.
function reviewDesign() {
  const marked = highlight.checked, guides = gridlines.checked, numbers = labels.checked;
  if (goal.value==='year') {
    el('hint').textContent = 'How quickly can you find 2022?';
    if (!marked) return 'All six bars have the same colour. Highlight 2022 to make it stand out.';
    return numbers ? 'The highlight marks 2022. Its label gives the exact share, 27%.'
      : 'The highlight draws attention to 2022. Add labels if the exact share matters too.';
  }
  if (goal.value==='trend') {
    el('hint').textContent = 'Where does the trend change direction?';
    if (marked) return 'The share peaks in 2021. Highlighting 2022 draws attention away from that peak.';
    if (numbers) return 'Labels help with individual values. Hide them to see the rise and fall more clearly.';
    return guides ? 'The bars rise to 2021 and then fall. Gridlines help compare heights across years.'
      : 'The rise and fall stand out. Restore gridlines if readers need to estimate the size of the change.';
  }
  el('hint').textContent = 'Can you read the 2022 share exactly?';
  if (numbers) return 'The 2022 label gives the exact share, 27%.'+
    (marked?' The highlight helps you find it.':guides?' Try hiding gridlines to simplify the view.':' The number stays clear without gridlines.');
  if (!guides) return (marked?'The highlight marks the year. ':'')+'With no labels or gridlines, the share is hard to estimate. Turn on labels to check it.';
  return marked ? 'The highlight locates 2022. Turn on labels to read its exact value.'
    : 'Gridlines help you estimate. Turn on labels to check the exact value.';
}

function design() {
  const detail = [labels.checked?'Labels shown.':'Labels hidden.',
    highlight.checked?'2022 highlighted.':'',gridlines.checked?'Gridlines visible.':'Gridlines hidden.'];
  plot.setAttribute('role','img');
  plot.setAttribute('aria-describedby','hint');
  plot.setAttribute('aria-label',detail.filter(Boolean).join(' ')+' Share of trips by year. '+
    trips.map(d=>d.year+', '+d.share+'%').join('. ')+'.');
  sheet.classList.toggle('hide-values',!labels.checked);
  sheet.classList.toggle('minimal',!gridlines.checked);
  sheet.classList.toggle('highlight',highlight.checked);
  sheet.classList.remove('choosing');
  bars.forEach(bar=>{
    bar.disabled=true;
    bar.className='';
    bar.querySelector('small').textContent='';
    bar.removeAttribute('aria-label');
    bar.removeAttribute('aria-pressed');
  });
  el('reason').hidden=true;
  change.hidden=true;
  reset.hidden=goal.value==='values' && !labels.checked && !highlight.checked && gridlines.checked;
  describe('Design review',reviewDesign());
}

function resetDesign(){
  goal.value='values';
  labels.checked=highlight.checked=false;
  gridlines.checked=true;
}
function view(name) {
  studio=name==='studio';
  for(const id of ['studio','explore']) el(id).setAttribute('aria-pressed',String(name===id));
  sheet.classList.toggle('studio',studio);
  el('design-tools').hidden=!studio;
  if (studio) design();
  else {
    sheet.classList.remove('minimal','highlight','hide-values');
    compare();
  }
}
for (const name of ['studio','explore']) el(name).addEventListener('click',()=>view(name));
bars.forEach((bar,i)=>bar.addEventListener('click',()=>{
  if (studio) return;
  if (pending===null) pending=i;
  else if (pending===i) {
    el('answer').textContent='You chose '+trips[i].year+' again. Pick another year or cancel.';
    return;
  } else { first=pending; second=i; pending=null; }
  compare();
}));
plot.addEventListener('keydown',event=>{
  const i=bars.indexOf(event.target);
  if(i<0 || studio || event.altKey || event.metaKey || event.ctrlKey)return;
  const next={ArrowLeft:Math.max(i-1,0),ArrowRight:Math.min(i+1,bars.length-1),Home:0,End:bars.length-1};
  if(!Object.hasOwn(next,event.key))return;
  event.preventDefault();
  bars[next[event.key]].focus();
});
sheet.addEventListener('keydown',event=>{
  if(!studio && event.key==='Escape' && pending!==null){
    event.preventDefault();
    pending=null;
    compare();
  }
});
change.addEventListener('click',()=>{
  if(pending!==null) pending=null;
  else [first,second]=[second,first];
  compare();
});
reset.addEventListener('click',()=>{
  if(studio){
    resetDesign();
    design();
    goal.focus({preventScroll:true});
  }else{
    first=defaultFirst;second=defaultSecond;pending=null;
    compare();
    change.focus({preventScroll:true});
  }
});
for(const input of [goal,labels,highlight,gridlines])input.addEventListener('change',design);
for(const link of document.querySelectorAll('[data-view]')){
  link.addEventListener('click',()=>{
    if(link.dataset.view==='studio')resetDesign();
    else pending=null;
    view(link.dataset.view);
    el(link.dataset.view).focus({preventScroll:true});
    sheet.scrollIntoView({block:'start'});
  });
}
resetDesign();
view('explore');

// Pixel bounds in the two verified originals. Fit and actual size retain the whole image.
const viewer=el('viewer'),full=el('full'),pan=viewer.querySelector('.pan');
const screenInfo={
  explore:{
    title:'Explore screenshot',detail:[858,73,405,134],anchor:[869,140],
    description:'The chart shows 89,644 live births in 2021 and 78,256 in 2024. The difference is 11,388. Dividing by the 2021 figure gives a decrease of 12.7%.'
  },
  studio:{
    title:'Studio screenshot',detail:[282,460,802,148],anchor:[298,546],
    description:'The study found no consistent link between the amount of information and perceived clarity. Studio suggests asking a reader to point to the main comparison and explain how they found it.'
  }
};
const fitView=el('fit'),actualView=el('scale');
let selectedScreen,displayMode;
function showScreenshot(mode){
  displayMode=mode;
  viewer.dataset.view=mode;
  fitView.textContent=mode==='detail'?'View full image':'Back to detail';
  actualView.hidden=mode==='detail';
  actualView.textContent=mode==='scale'?'Fit image':'Actual size';
  const {img,info}=selectedScreen;
  const width=Number(img.getAttribute('width')),height=Number(img.getAttribute('height'));
  pan.className='pan'+(mode==='scale'?' actual':mode==='detail'?' detail':'');
  pan.removeAttribute('tabindex');
  pan.setAttribute('aria-label','Screenshot');
  pan.style.height='';
  full.style.width='';
  full.style.transform='';
  full.style.clipPath='';
  pan.scrollTo(0,0);
  if(mode==='detail'){
    const [x,y,w,h]=info.detail;
    const factor=Math.min(2,pan.clientWidth/w,(parseFloat(getComputedStyle(pan).maxHeight)-2)/h);
    pan.style.height=(Math.ceil(h*factor)+2)+'px';
    full.style.width=(width*factor)+'px';
    const crop=[y/height,(width-x-w)/width,(height-y-h)/height,x/width];
    full.style.clipPath='inset('+crop.map(v=>(v*100)+'%').join(' ')+')';
    full.style.transform='translate('+((pan.clientWidth-w*factor)/2-x*factor)+'px,'+(-y*factor)+'px)';
  }else if(mode==='scale'){
    pan.tabIndex=0;
    pan.setAttribute('aria-label','Actual size. Scroll to inspect the rest of the screenshot.');
    const [x,y,w,h]=info.detail;
    const [left,top]=info.anchor;
    // If an entire line cannot fit, start at its first word rather than its centre.
    pan.scrollTo(pan.clientWidth<w?left-8:x+(w-pan.clientWidth)/2,
                 pan.clientHeight<h?top-8:y+(h-pan.clientHeight)/2);
  }
}
fitView.addEventListener('click',()=>showScreenshot(displayMode==='detail'?'fit':'detail'));
actualView.addEventListener('click',()=>showScreenshot(displayMode==='scale'?'fit':'scale'));
for(const shot of document.querySelectorAll('.shot')){
  shot.addEventListener('click',()=>{
    const img=shot.querySelector('img'),info=screenInfo[shot.dataset.screen];
    selectedScreen={img,info};
    el('view-title').textContent=info.title;
    full.src=img.src;
    el('view-description').textContent=info.description;
    viewer.showModal();
    viewer.scrollTop=0;
    showScreenshot('detail');
  });
}
window.addEventListener('resize',()=>{if(viewer.open)showScreenshot(displayMode)});
// Keep a single, linkable notice. A normal click opens it without changing the selected topic.
const privacyDialog=el('privacy-info'),privacyNotice=el('privacy-notice');
let privacyOpener;
if(typeof privacyDialog.showModal==='function'){
  for(const link of document.querySelectorAll('a[href="#privacy-notice"]')){
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      privacyOpener=link;
      privacyDialog.append(privacyNotice);
      privacyDialog.showModal();
      privacyDialog.scrollTop=0;
      privacyNotice.querySelector('.close').focus({preventScroll:true});
    });
  }
  privacyDialog.addEventListener('close',()=>{
    if(privacyDialog.open)return;
    privacyDialog.after(privacyNotice);
    privacyOpener?.focus({preventScroll:true});
    privacyOpener=null;
  });
}
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{
    if(e.target.closest('.close')){dialog.close();return;}
    const rect=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))dialog.close();
  });
}

// Keep copy feedback local to each request and discard late clipboard replies.
function enableCopy(link,button,notice,manual){
  let revision=0;
  function clear(){
    revision++;
    notice.textContent='';
    manual.hidden=true;
    manual.value='';
  }
  button.hidden=false;
  button.addEventListener('click',async()=>{
    clear();
    const turn=revision;
    const url=new URL(link.href);
    const draft=['To: '+url.pathname,'Subject: '+url.searchParams.get('subject'),'',url.searchParams.get('body')].join('\n');
    try{
      await navigator.clipboard.writeText(draft);
      if(turn===revision)notice.textContent='Request copied with the recipient and subject. Paste it into your email app.';
    }catch{
      if(turn!==revision)return;
      manual.value=draft;
      manual.hidden=false;
      manual.focus();
      manual.select();
      notice.textContent='Copy the selected text into your email app. The recipient is on the first line.';
    }
  });
  window.addEventListener('pagehide',clear);
  return clear;
}
// The page prepares an email locally. Only the three active topics can open the composer.
const topics={
 demo:{
   title:'Request a demo',
   help:'For Swiss institutions and media organisations. Tell us what you’d like to see. A demo carries no commitment.',
   placeholder:'Your organisation and an example of a chart your team uses',
   body:'Could we see a demonstration of VizCheck? We’d like to understand how our team could use it.'
 },
 partnership:{
   title:'Discuss a partnership',
   help:'For Swiss institutions and media organisations interested in developing and using VizCheck with us.',
   placeholder:'Your organisation and what you’d like to work on together',
   body:'Could we discuss a potential partnership? We’d like to explore how our organisation could use VizCheck and help shape its development.'
 },
 ask:{
   title:'Ask a question',
   help:'You can ask about VizCheck or the research behind it without signing up for anything.',
   placeholder:'What would you like to know?',
   body:''
 }
};
const aliases=new Map(['partner-demo','walkthrough','walkthrough-studio','walkthrough-explore'].map(id=>[id,'demo']));
const choices=el('choices'),compose=el('compose'),message=el('message'),mail=el('mail');
const address=mail.getAttribute('href');
// Without JavaScript each link opens a subject-only draft directly.
for(const link of choices.querySelectorAll('a[data-topic]')){
  const key=link.dataset.topic;
  topics[key].subject=new URL(link.href).searchParams.get('subject');
  link.href='#'+key;
}
const clearCopy=enableCopy(mail,el('copy'),el('notice'),el('manual'));
const notes=new Map();
let purpose='';
function prepareRequest(){
  clearCopy();
  const intent=topics[purpose];
  if(!intent)return;
  const body=['Hello Giuseppe,',intent.body,message.value.trim()].filter(Boolean).join('\n\n');
  mail.href=address+'?subject='+encodeURIComponent(intent.subject)+'&body='+encodeURIComponent(body);
}
function chooseTopic(navigating=false){
  const hash=location.hash.slice(1);
  // Old testing and feedback links always return to the choices, even from an open draft.
  const key=aliases.get(hash)||hash;
  clearCopy();
  const previous=purpose;
  if(previous)notes.set(previous,message.value);
  purpose=Object.hasOwn(topics,key)?key:'';
  choices.hidden=!!purpose;
  compose.hidden=!purpose;
  if(!purpose){
    message.value='';
    mail.href=address;
    el('request-heading').textContent='';
    el('description').textContent='';
    if(navigating&&previous&&key==='contact')choices.querySelector('a[href="#'+previous+'"]').focus({preventScroll:true});
    return;
  }
  const intent=topics[purpose];
  el('request-heading').textContent=intent.title;
  el('description').textContent=intent.help;
  el('message-title').textContent=purpose==='ask'?'Your question':'Message (optional)';
  message.placeholder=intent.placeholder;
  message.value=notes.get(purpose)||'';
  prepareRequest();
  if(navigating)el('request-heading').focus({preventScroll:true});
}
message.addEventListener('input',prepareRequest);
window.addEventListener('hashchange',()=>chooseTopic(true));
window.addEventListener('pageshow',()=>chooseTopic());
chooseTopic();
