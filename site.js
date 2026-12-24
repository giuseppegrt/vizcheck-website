'use strict';
const el = id => document.getElementById(id);

const menu = document.querySelector('header');
const about = menu.querySelector('nav button');
const panel = el('about-project');
function showAbout(open) {
  about.setAttribute('aria-expanded',String(open));
  panel.hidden = !open;
}
about.hidden = false;
about.addEventListener('click',()=>showAbout(panel.hidden));
menu.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && !panel.hidden) {
    showAbout(false);
    about.focus();
  }
});
menu.addEventListener('click',event=>{
  if (event.target.closest('a')) showAbout(false);
});

// BEVNAT, Table T1. Use the printed counts for both the bar heights and the arithmetic.
const sheet = el('chart');
const plot = sheet.querySelector('.columns');
const series = [...plot.children].map(bar=>({
  bar,
  label:bar.querySelector('span'),
  tick:bar.querySelector('b'),
  year:bar.querySelector('b').textContent,
  count:Number(bar.querySelector('span').textContent.replaceAll(',',''))
}));
const latest = series.at(-1);
const headlineBase = series.find(row=>row.year === '2021');
const readout = sheet.querySelector('.readout');
const years = document.querySelectorAll('[data-year]');
const highlight = el('highlight'), labels = el('labels');
const format = value=>value.toLocaleString('en-US');
let base = headlineBase;
let studio = false;

function readerQuestion(marked,showCounts,percent) {
  if (!showCounts) {
    return marked
      ? 'Could a reader verify the '+percent+' decline from the chart alone?'
      : 'You chose '+base.year+'. Which year would a reader compare with '+latest.year+'?';
  }
  if (base !== headlineBase) {
    const cue = marked ? 'The highlighted years' : 'The two values';
    return cue+' show a '+percent+' decline. Does that match the headline?';
  }
  return marked
    ? 'Does the chart draw attention to the years behind the headline?'
    : 'Do the values alone draw your eye to '+base.year+' and '+latest.year+'?';
}

// Measure the actual type, including browser minimum font sizes and text spacing.
// Keep moved labels measurable so resizing back restores the inline layout.
function fitLabels() {
  const slot = plot.clientWidth / series.length;
  const separate = series.some(row=>row.label.offsetWidth + 5 > slot);
  const stagger = series.some(row=>row.tick.offsetWidth + 6 > slot);
  const lineHeight = Math.max(...series.map(row=>row.tick.offsetHeight));
  plot.style.setProperty('--tick-height',lineHeight+'px');
  plot.classList.toggle('stagger-years',stagger);
  plot.classList.toggle('separate-values',separate);
  readout.hidden = !separate || base.label.hidden;
}

function renderExample() {
  const difference = base.count - latest.count;
  const percent = (100 * difference / base.count).toFixed(1) + '%';
  const marked = !studio || highlight.checked;
  const showCounts = !studio || labels.checked;
  el('quick-result').textContent = studio
    ? 'Comparing '+base.year+' and '+latest.year
    : percent+' fewer births from '+base.year+' to '+latest.year;
  for (const button of years) button.setAttribute('aria-pressed',String(button.dataset.year === base.year));
  el('studio').setAttribute('aria-pressed',String(studio));
  el('explore').setAttribute('aria-pressed',String(!studio));
  el('comparison').hidden = studio;
  el('design-tools').hidden = !studio;
  for (const row of series) {
    const selected = row === base || row === latest;
    row.bar.classList.toggle('focus',selected && marked);
    row.label.hidden = !(selected && showCounts);
  }
  readout.firstElementChild.textContent = base.year+': '+format(base.count);
  readout.lastElementChild.textContent = latest.year+': '+format(latest.count);
  fitLabels();
  const pair = base.year + ' and ' + latest.year;
  plot.setAttribute('aria-label',series.map(row=>row.year+': '+format(row.count)).join('; ')+'. '+
    (marked ? 'Highlighted years: '+pair+'. ' : 'All years have equal emphasis. ')+
    (showCounts ? 'Values shown for '+pair+'.' : 'Value labels hidden.'));
  if (studio) {
    el('prompt').textContent = readerQuestion(marked,showCounts,percent);
    return;
  }
  el('question').textContent = percent+' fewer births';
  el('answer').textContent = 'From '+base.year+' to '+latest.year+', births fell by '+format(difference)+'. '+
    (base===headlineBase ? 'That’s the comparison behind the headline.' : 'The headline uses '+headlineBase.year+' as its starting point.');
  const [gap,rate] = el('math').children;
  gap.textContent = format(base.count)+' − '+format(latest.count)+' = '+format(difference)+' fewer births';
  rate.textContent = format(difference)+' ÷ '+format(base.count)+' × 100 ≈ '+percent;
}

for (const row of series) row.bar.style.setProperty('--height',row.count/1000+'%');
plot.setAttribute('role','img');
plot.classList.add('plotted');
for (const button of years) {
  button.addEventListener('click',()=>{
    base = series.find(row=>row.year === button.dataset.year);
    renderExample();
  });
}
for (const input of [highlight,labels]) input.addEventListener('change',renderExample);
for (const id of ['explore','studio']) {
  el(id).addEventListener('click',()=>{
    studio = id === 'studio';
    renderExample();
  });
}
renderExample();
document.querySelector('.compare').hidden = false;
sheet.querySelector('.toggle').hidden = false;
// Keep the chart in view alongside the question when the two columns sit side by side.
const question = el('example');
function alignExample() {
  const offset = question.getBoundingClientRect().top - sheet.getBoundingClientRect().top;
  question.style.scrollMarginTop = Math.max(0,offset)+'px';
}
alignExample();
const chartResize = new ResizeObserver(()=>{
  fitLabels();
  alignExample();
});
chartResize.observe(document.querySelector('.pitch'));
chartResize.observe(plot);
for (const label of plot.querySelectorAll('b,span')) chartResize.observe(label);

const screenshots = document.querySelector('.pair');
screenshots.addEventListener('keydown',event=>{
  const disclosure = event.target.closest('details[open]');
  if (event.key === 'Escape' && disclosure) {
    disclosure.open = false;
    disclosure.querySelector('summary').focus();
  }
});

// Pixel bounds in the two verified originals. Fit and actual size retain the whole image.
const viewer=el('viewer'),full=el('full'),pan=viewer.querySelector('.pan');
const screenInfo={
  explore:{
    title:'Explore screenshot',detail:[858,73,405,134],anchor:[869,140],
    description:'The chart shows 89,644 live births in 2021 and 78,256 in 2024. The difference is 11,388. Dividing by the 2021 figure gives a decrease of 12.7%.'
  },
  studio:{
    title:'Studio screenshot',detail:[282,460,802,148],anchor:[298,546],
    description:el('studio-finding').textContent
  }
};
const fitView=el('fit'),actualView=el('scale');
const excerpt=el('excerpt'),description=el('view-description');
let selectedScreen,displayMode;
function showScreenshot(mode){
  displayMode=mode;
  viewer.dataset.view=mode;
  fitView.textContent=mode==='detail'?'View full image':'Back to detail';
  actualView.hidden=mode==='detail';
  actualView.textContent=mode==='scale'?'Fit image':'Actual size';
  const {img,info}=selectedScreen;
  const width=Number(img.getAttribute('width')),height=Number(img.getAttribute('height'));
  pan.hidden=false;
  excerpt.hidden=true;
  description.hidden=false;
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
    // Below this scale the original 13px text would be too small. Reflow it instead.
    if(factor<1.2){
      pan.hidden=true;
      description.hidden=true;
      excerpt.hidden=false;
      return;
    }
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
  shot.hidden=false;
  shot.addEventListener('click',()=>{
    const img=shot.querySelector('img'),info=screenInfo[shot.dataset.screen];
    selectedScreen={img,info};
    el('view-title').textContent=info.title;
    full.src=img.src;
    description.textContent=info.description;
    el('explore-text').hidden=shot.dataset.screen!=='explore';
    el('studio-text').hidden=shot.dataset.screen!=='studio';
    viewer.showModal();
    viewer.scrollTop=0;
    showScreenshot('detail');
  });
}
window.addEventListener('resize',()=>{if(viewer.open)showScreenshot(displayMode)});
// A normal click opens the linkable notice without leaving the draft.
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

// Discard late clipboard replies after editing or closing the draft.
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
      if(turn===revision)notice.textContent='Draft copied with the recipient and subject. Paste it into your email app.';
    }catch{
      if(turn!==revision)return;
      manual.value=draft;
      manual.hidden=false;
      manual.focus();
      manual.select();
      notice.textContent='Copy the selected text into your email app. The recipient is on the first line.';
    }
  });
  return clear;
}

// Only an explicit action prepares a draft. No message content goes in the page URL.
const start=el('start'),compose=el('compose'),message=el('message'),mail=el('mail');
const clearCopy=enableCopy(mail,el('copy'),el('notice'),el('manual'));
const address=mail.getAttribute('href');
const subject=encodeURIComponent(el('subject').textContent);
const remaining=el('remaining'),messageStatus=el('message-status');
message.addEventListener('paste',event=>{
  if(!event.clipboardData)return;
  const available=message.maxLength-message.value.length+message.selectionEnd-message.selectionStart;
  const pasted=event.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n');
  if(pasted.length>available){
    event.preventDefault();
    messageStatus.classList.remove('sr-only');
    messageStatus.textContent='Nothing pasted. Shorten the text or add it in your email app. This draft holds '+message.maxLength+' characters.';
  }
});
function prepareDraft(){
  clearCopy();
  const left=message.maxLength-message.value.length;
  remaining.textContent=left<=80 ? left+' left' : '';
  messageStatus.classList.add('sr-only');
  // Announce milestones, not every keystroke.
  messageStatus.textContent=left===0 ? 'Character limit reached.' :
    [80,40,10].includes(left) ? left+' characters left.' : '';
  const body=['Hello Giuseppe,',message.value.trim()].filter(Boolean).join('\n\n');
  mail.href=address+'?subject='+subject+'&body='+encodeURIComponent(body);
}
function showDraft(open){
  compose.hidden=!open;
  start.setAttribute('aria-expanded',String(open));
  start.firstElementChild.textContent=open?'Close draft':'Start a conversation';
  start.lastElementChild.textContent=open?'↑':'↓';
  if(open){
    prepareDraft();
    message.focus();
  }else{
    clearCopy();
    mail.href=address;
  }
}
start.hidden=false;
start.addEventListener('click',()=>showDraft(compose.hidden));
message.addEventListener('input',prepareDraft);
el('contact').addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!compose.hidden){
    showDraft(false);
    start.focus();
  }
});
window.addEventListener('hashchange',()=>{
  if(el(location.hash.slice(1))?.classList.contains('intent'))showDraft(false);
});
window.addEventListener('pagehide',()=>{
  showDraft(false);
  message.value='';
});
