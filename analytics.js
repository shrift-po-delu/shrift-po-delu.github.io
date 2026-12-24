// Optional campaign attribution. Do not initialize the tag without opt-in.
const counter = 113734448;
const key = 'shrift-analytics-choice-v1';
const notice = document.getElementById('analytics-notice');
const allow = document.getElementById('analytics-allow');
const deny = document.getElementById('analytics-deny');
const settings = document.getElementById('analytics-settings');

function readChoice() {
  try { return localStorage.getItem(key); } catch { return null; }
}

let choice = readChoice();
let initialized = false;
function startAnalytics() {
  if (initialized) return;
  initialized = true;
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + counter;
  window.ym = window.ym || function () {
    (window.ym.a = window.ym.a || []).push(arguments);
  };
  window.ym.l = Date.now();
  window.ym(counter, 'init', {
    ssr: true,
    webvisor: false,
    clickmap: false,
    trackLinks: false,
    ecommerce: false,
    accurateTrackBounce: false,
    referrer: document.referrer,
    url: location.href,
  });
  document.head.append(tag);
}

function setChoice(value) {
  choice = value;
  let stored = false;
  try { localStorage.setItem(key, value); stored = true; } catch {}
  notice.hidden = true;
  if (value === 'allow') startAnalytics();
  if (value === 'deny' && initialized) {
    if (stored) location.reload();
    else window.ym(counter, 'destruct');
  }
  if (document.activeElement === allow || document.activeElement === deny) settings.focus({preventScroll:true});
}

settings.hidden = false;
notice.hidden = choice === 'allow' || choice === 'deny';
settings.addEventListener('click', () => { notice.hidden = false; allow.focus(); });
allow.addEventListener('click', () => setChoice('allow'));
deny.addEventListener('click', () => setChoice('deny'));
if (choice === 'allow') startAnalytics();
