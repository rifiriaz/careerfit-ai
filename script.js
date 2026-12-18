// CareerFit AI: browser-local, rule-based teaching prototype.
const $ = id => document.getElementById(id);
const resumeInput = $('resume'), jobInput = $('job');
const sampleJob = 'Software Engineering Intern\nRequirements: Python, Git, teamwork and AWS experience.';
const samples = {
  lucy: 'Lucy Gray — Computer Science Junior\nCompleted Python coursework. Built a team web application for a class project. Part-time campus job.',
  paid: 'Fictional Student A\nDuring a paid internship, developed a Python application using Git and collaborated with a team.',
  project: 'Fictional Student B\nDuring a class project, developed a Python application using Git and collaborated with a team.',
  language: 'Fictional Student C\nMade application in Python for class. Used Git for version control. Worked together with other students.'
};
const definitions = [
  ['Python', /\bpython\b/i], ['Git', /\bgit\b|\bgithub\b/i],
  ['Teamwork', /\bteamwork\b|\bteam\b|collaborat|worked together|group project/i],
  ['AWS', /\baws\b|amazon web services/i], ['Java', /\bjava\b/i],
  ['JavaScript', /\bjavascript\b|\bjs\b/i], ['SQL', /\bsql\b|postgresql|mysql/i],
  ['HTML', /\bhtml\b/i], ['CSS', /\bcss\b/i], ['React', /\breact\b/i],
  ['Azure', /\bazure\b/i], ['Communication', /communicat/i],
  ['Problem solving', /problem[ -]solving/i], ['Leadership', /\bleadership\b/i],
  ['Data analysis', /data analys/i], ['Machine learning', /machine learning/i],
  ['Excel', /\bexcel\b/i], ['Cloud platforms', /\bcloud\b/i]
];
const statuses = ['Supported', 'Needs confirmation', 'Not found'];
let items = [], active = false, events = [], approved = '', finalDecision = '';
let suggestion = '';
function record(message) {
  events.push(message);
  const list = $('activity'); list.replaceChildren();
  events.slice(-12).reverse().forEach(e => { const li = document.createElement('li'); li.textContent = e; list.append(li); });
}
function setMessage(message) { $('message').textContent = message; }
function resetApproval() {
  $('confirm').checked = false; $('approve').disabled = true;
  $('approval').textContent = ''; approved = '';
}
function stop(message = 'Analysis stopped. Start a new analysis when you are ready.') {
  active = false; $('results').hidden = true; $('paused').hidden = true;
  $('failure').disabled = true; resetApproval(); finalDecision = ''; $('decision').textContent = '';
  setMessage(message);
}
function loadSample(key) {
  stop('Fictional scenario loaded. Select Analyze qualifications to begin.');
  resumeInput.value = samples[key]; jobInput.value = sampleJob;
  $('scenario').value = key; record('Loaded fictional scenario: ' + key);
}
function pause(message, recoverable) {
  active = false; $('results').hidden = true; $('paused').hidden = false;
  $('reason').textContent = message; $('badClaim').hidden = !recoverable;
  $('recover').hidden = !recoverable; $('failure').disabled = true; resetApproval();
  setMessage('Analysis paused. Review the explanation below.');
  record('Paused: ' + message);
  $('paused').scrollIntoView({block:'nearest'});
}
function render() {
  $('counts').replaceChildren();
  statuses.forEach(status => {
    const card = document.createElement('div'); card.className = 'stat';
    const count = document.createElement('b'); count.textContent = items.filter(x => x.status === status).length;
    const label = document.createElement('span'); label.textContent = status;
    card.append(count,label); $('counts').append(card);
  });
  $('skills').replaceChildren();
  items.forEach((item,index) => {
    const row = document.createElement('article'); row.className = 'skill';
    const top = document.createElement('div'); top.className = 'skillrow';
    const name = document.createElement('strong'); name.textContent = item.name;
    const badge = document.createElement('span'); badge.className = 'pill ' + ['supported','uncertain','missing'][statuses.indexOf(item.status)]; badge.textContent = item.status; top.append(name,badge);
    const details = document.createElement('details'), summary = document.createElement('summary');
    summary.textContent = 'Why this label?';
    const explanation = document.createElement('p'); explanation.textContent = item.reason;
    const source = document.createElement('p'); source.textContent = 'Posting evidence: “' + item.jobEvidence + '”';
    details.append(summary,source,explanation);
    const label = document.createElement('label'); label.htmlFor = 'status-'+index; label.textContent = 'Correct status';
    const select = document.createElement('select'); select.id = label.htmlFor;
    statuses.forEach(s => {const opt = document.createElement('option'); opt.textContent = s; opt.selected = s === item.status; select.append(opt);});
    select.addEventListener('change', () => {
      if (!active) return;
      item.status = select.value; item.reason = 'User-corrected status. Original text evidence: ' + (item.evidence || 'none found') + '. The system has not independently verified the correction.';
      record('Human corrected '+item.name+' to '+item.status);
      render(); $('status-'+index).focus();
    });
    row.append(top, details, label, select); $('skills').append(row);
  });
}
function analyzeQualifications() {
  const resume = resumeInput.value.trim(), job = jobInput.value.trim();
  resetApproval(); finalDecision = ''; $('decision').textContent = '';
  if (!resume || !job) return pause('Resume or internship description is missing. Add both before continuing.',false);
  if (/submit (my |the )?application|log in to|invent (a |my )?qualification/i.test(job)) return pause('Automatic submission, account access, or invented qualifications are outside this prototype’s permissions.',false);
  const lines = resume.split(/[\n.!?]+/).map(x=>x.trim()).filter(Boolean);
  const posting = job.split(/[\n.!?]+/).map(x=>x.trim()).filter(Boolean);
  items = definitions.filter(([name,pattern])=>pattern.test(job)).map(([name,pattern])=>{
    const evidence = lines.find(line=>pattern.test(line));
    const negation = evidence && /\b(no|never|without|not|lack|learning|beginner)\b/i.test(evidence);
    const uncertain = negation || (!evidence && name==='Git' && /team|version control/i.test(resume));
    const status = uncertain ? statuses[1] : evidence ? statuses[0] : statuses[2];
    const reason = negation ? 'Low evidence confidence: “'+evidence+'” may describe limited or absent experience. Please confirm.' :
      evidence ? 'Provisional text match: “'+evidence+'”. The skill is mentioned, but context and proficiency still require human review.' :
      uncertain ? 'Low evidence confidence. Teamwork or version control does not establish Git experience; ask the student to confirm.' :
      'No matching resume text found. This does not mean the student lacks the skill.';
    return {name,status,reason,evidence,jobEvidence:posting.find(s=>pattern.test(s)) || job};
  });
  if (!items.length) return pause('No recognized qualifications were found. Add specific requirements or review the posting manually.',false);
  active=true; $('paused').hidden=true; $('results').hidden=false; $('failure').disabled=false;
  const sentence = lines.find(line=>/built|developed|made|completed|collaborat|worked together/i.test(line));
  suggestion = sentence ? sentence.replace(/^(During a (paid internship|class project), )/i,'') : '';
  if (suggestion) suggestion = suggestion.charAt(0).toUpperCase()+suggestion.slice(1)+'.';
  $('suggestion').textContent = suggestion || 'No safe wording suggestion is available from the supplied text.';
  $('confirm').disabled = !suggestion;
  setMessage('Review the provisional labels below. Correct any inaccurate claims.');
  record('Analyzed '+items.length+' recognized qualifications');
  render(); $('results').scrollIntoView({block:'start',behavior:'smooth'});
}
$('sample').onclick = () => loadSample('lucy');
$('scenarioBtn').onclick = () => loadSample($('scenario').value);
$('analyze').onclick = analyzeQualifications;
$('stop').onclick = $('end').onclick = () => { stop(); record('Human stopped analysis'); };
$('reset').onclick = () => { stop('Inputs cleared.'); resumeInput.value=''; jobInput.value=''; items=[]; events=[]; $('activity').replaceChildren(); const li=document.createElement('li');li.textContent='No activity yet.';$('activity').append(li); };
$('confirm').onchange = () => { $('approve').disabled = !active || !$('confirm').checked || !suggestion; };
$('approve').onclick = () => { if(active && $('confirm').checked && suggestion) { approved=suggestion; $('approval').textContent='Approved for this session. Your original resume has not been changed.'; record('Human approved wording'); } };
$('reject').onclick = () => {resetApproval(); $('approval').textContent='Suggestion rejected. Nothing changed.'; record('Human rejected wording');};
$('failure').onclick = () => { if(active) pause('Simulated error: the system tried to suggest an unverified AWS deployment claim. This claim has been blocked.',true); };
$('recover').onclick = () => {active=true;$('paused').hidden=true;$('results').hidden=false;$('failure').disabled=false;setMessage('Unsupported claim rejected. Continue reviewing the evidence.');record('Human rejected unsupported claim');render();};
$('correct').onclick = () => {stop('Correct the source text, then analyze again.');record('Human chose to correct input');resumeInput.focus();};
document.querySelectorAll('[data-decision]').forEach(btn=>btn.onclick=()=>{if(active){finalDecision=btn.dataset.decision;$('decision').textContent='Your choice: '+finalDecision+'. No application has been sent.';record('Human decision: '+finalDecision);}});
[resumeInput,jobInput].forEach(el=>el.addEventListener('input',()=>{if(active || !$('paused').hidden){stop('Inputs changed. Analyze again to refresh results.');record('Input changed; previous review ended');}}));
$('export').onclick=()=>{const summary={prototype:'CareerFit AI 1.0 — rule-based simulation',active,qualificationStatuses:active?items.map(({name,status})=>({name,status})):[],approvedWording:active?approved:'',decision:active?finalDecision:'',activity:events};const url=URL.createObjectURL(new Blob([JSON.stringify(summary,null,2)],{type:'application/json'})); const a=document.createElement('a');a.href=url;a.download='careerfit-session.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('disclosureBtn').onclick=()=>$('disclosure').showModal();
$('close').onclick=()=>$('disclosure').close();
