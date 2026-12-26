import { BACKGROUNDS, SHAPES, clock, paint } from './core.js';

const $ = (id) => document.getElementById(id);
const canvas = $('stage'), ctx = canvas.getContext('2d');
const look = { source: null, camera: null, background: 'ember', margin: 0.07, radius: 0.022 };
let session = null, result = null, busy = false;

const say = (text, bad) => { $('status').textContent = text; $('status').className = bad ? 'status bad' : 'status'; };
const draw = () => paint(ctx, look);

function choice(target, names, current, pick) {
  $(target).replaceChildren(...names.map((name) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', name === current);
    b.onclick = () => { for (const o of $(target).children) o.setAttribute('aria-pressed', o === b); pick(name); draw(); };
    return b;
  }));
  return [...$(target).children];
}
for (const [i, b] of choice('shapes', Object.keys(SHAPES), '16:9', (s) => { [canvas.width, canvas.height] = SHAPES[s]; }).entries()) b.textContent = Object.keys(SHAPES)[i];
for (const [i, b] of choice('backs', Object.keys(BACKGROUNDS), 'ember', (s) => { look.background = s; }).entries()) {
  const name = Object.keys(BACKGROUNDS)[i];
  b.setAttribute('aria-label', name); b.title = name; b.style.background = `linear-gradient(135deg, ${BACKGROUNDS[name].join(', ')})`;
}
$('margin').oninput = (e) => { look.margin = Number(e.target.value); draw(); };

/** Switches the buttons between: idle, waiting (for permission), recording, done. */
function mode(name) {
  const locked = name === 'waiting' || name === 'recording';
  busy = locked;
  $('record').hidden = $('shot').parentElement.hidden = name !== 'idle';
  $('stop').hidden = name !== 'recording';
  $('save').hidden = $('again').hidden = name !== 'done';
  $('replay').hidden = !(name === 'done' && result?.video); canvas.hidden = !$('replay').hidden;
  for (const b of $('shapes').children) b.disabled = locked || !!(name === 'done' && result?.video);
  for (const id of ['mic', 'cam']) $(id).disabled = locked;
}

function offer(blob, name, video) {
  if (result) URL.revokeObjectURL(result.url);
  result = { url: URL.createObjectURL(blob), video };
  $('save').href = result.url; $('save').download = name;
  if (video) $('replay').src = result.url;
  mode('done');
}

const play = async (stream) => { const v = document.createElement('video'); v.srcObject = stream; v.muted = true; v.playsInline = true; await v.play(); return v; };

async function record() {
  const streams = [];
  mode('waiting'); say('Choose what to record.');
  const end = () => streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  try {
    const screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true });
    streams.push(screen);
    let extra;
    if ($('mic').checked || $('cam').checked) {
      extra = await navigator.mediaDevices.getUserMedia({ audio: $('mic').checked, video: $('cam').checked && { width: 640, height: 480 } });
      streams.push(extra);
    }
    const el = await play(screen);
    look.source = { el, get w() { return el.videoWidth; }, get h() { return el.videoHeight; } };
    look.camera = extra?.getVideoTracks().length ? await play(new MediaStream(extra.getVideoTracks())) : null;

    const out = canvas.captureStream(30), audio = streams.filter((s) => s.getAudioTracks().length);
    let mixer;
    if (audio.length) {
      mixer = new AudioContext();
      const to = mixer.createMediaStreamDestination();
      audio.forEach((s) => mixer.createMediaStreamSource(new MediaStream(s.getAudioTracks())).connect(to));
      out.addTrack(to.stream.getAudioTracks()[0]);
    }
    const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(out, { mimeType: type, videoBitsPerSecond: 10e6 }), chunks = [], started = performance.now();
    const ticker = new Worker('tick.js');
    ticker.onmessage = () => { draw(); if (recorder.state === 'recording') { const t = `Recording ${clock((performance.now() - started) / 1000)}`; if ($('status').textContent !== t) say(t); } };
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      ticker.terminate(); end(); mixer?.close(); session = null; look.source = look.camera = null;
      const blob = new Blob(chunks, { type: type.split(';')[0] });
      if (!blob.size) { mode('idle'); draw(); return say('Nothing was recorded. Try again.', true); }
      offer(blob, `recording.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`, true);
      say('Done. Watch it, then save it.');
    };
    session = recorder;
    screen.getVideoTracks()[0].onended = () => stop(); // the browser's own "Stop sharing" button
    draw(); recorder.start(1000); mode('recording');
  } catch (e) {
    end(); look.source = look.camera = null; mode('idle'); draw();
    say(e.name === 'NotAllowedError' ? 'No permission, so nothing was recorded.' : e.name === 'NotFoundError' ? 'No camera or microphone was found.' : `Recording did not start: ${e.message}`, true);
  }
}
const stop = () => { if (session?.state === 'recording') session.stop(); };

async function picture(file) {
  if (!file?.type.startsWith('image/') || busy) return;
  try {
    const el = await createImageBitmap(file);
    look.source = { el, w: el.width, h: el.height };
    draw(); await exportPicture();
    say('Change shape, background and margin, then save.');
  } catch { say('This browser cannot open that picture.', true); }
}
const exportPicture = () => new Promise((done) => canvas.toBlob((b) => { offer(b, 'screenshot.png', false); done(); }, 'image/png'));

$('record').onclick = record;
$('stop').onclick = stop;
$('save').addEventListener('click', async (e) => {
  if (result.video || e.detail === -1) return;
  // The look may have changed since the picture was opened, so save what is on the stage now.
  e.preventDefault(); await exportPicture();
  $('save').dispatchEvent(new MouseEvent('click', { detail: -1, bubbles: true, cancelable: true }));
});
$('again').onclick = () => { $('replay').pause(); $('replay').removeAttribute('src'); look.source = null; mode('idle'); draw(); say(''); };
$('shot').onchange = (e) => { picture(e.target.files[0]); e.target.value = ''; };
addEventListener('paste', (e) => picture(e.clipboardData.files[0]));
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); picture(e.dataTransfer.files[0]); });

mode('idle'); draw();
if (!navigator.mediaDevices?.getDisplayMedia) { $('record').disabled = true; say('This browser cannot record the screen. Screenshots work.'); }
