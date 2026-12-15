/*!
 * Build timer for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. No data leaves the browser; settings are kept in this browser only.
 * Usage: <div data-spp-timer></div> + this script + timer.css
 */
(function () {
	'use strict';

	var KEY = 'spp-timer-v1';
	var PRESETS = [30, 60, 120, 180, 300, 600];
	var LABELS = ['Build', 'Share', 'Reflect', 'Break'];
	var STEP = 15;

	function load() {
		try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
	}
	function save(s) {
		try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode etc. */ }
	}
	function fmt(sec) {
		sec = Math.max(0, Math.round(sec));
		var m = Math.floor(sec / 60), s = sec % 60;
		return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
	}
	function presetLabel(sec) {
		return sec < 60 ? sec + ' s' : (sec / 60) + ' min';
	}
	function parseTime(v) {
		v = String(v || '').trim().replace(',', '.');
		if (!v) return 0;
		if (v.indexOf(':') > -1) {
			var p = v.split(':');
			return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
		}
		return Math.round(parseFloat(v) * 60) || 0; // plain number = minutes
	}
	function el(tag, cls, html) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (html != null) e.innerHTML = html;
		return e;
	}
	function btn(cls, text, label) {
		var b = el('button', 'spt-btn ' + (cls || ''), text);
		b.type = 'button';
		if (label) b.setAttribute('aria-label', label);
		return b;
	}

	/* ---- sound: soft chimes made with Web Audio (no files) ---- */
	var ctx = null;
	function audio() {
		if (!ctx) {
			var A = window.AudioContext || window.webkitAudioContext;
			if (A) ctx = new A();
		}
		if (ctx && ctx.state === 'suspended') ctx.resume();
		return ctx;
	}
	function tone(freq, start, dur, vol) {
		var a = audio();
		if (!a) return;
		var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + start;
		o.type = 'sine';
		o.frequency.value = freq;
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		o.connect(g).connect(a.destination);
		o.start(t);
		o.stop(t + dur + 0.05);
	}
	function chimeEnd() { tone(659, 0, 1.6, 0.25); tone(880, 0.35, 1.6, 0.22); tone(1319, 0.7, 2.2, 0.18); }
	function chimeMinute() { tone(880, 0, 1.0, 0.15); }

	function Timer(root) {
		var st = load();
		this.root = root;
		this.duration = st.duration > 0 ? st.duration : 120;
		this.label = typeof st.label === 'string' ? st.label : 'Build';
		this.round = 1;
		this.sound = st.sound !== false;
		this.overtime = st.overtime !== false;
		this.wake = st.wake !== false;
		this.state = 'idle'; // idle | running | paused | done
		this.remaining = this.duration;
		this.endAt = 0;
		this.minuteSignalled = false;
		this.lock = null;
		this.title = document.title;
		this.build();
		this.render();
	}

	Timer.prototype.persist = function () {
		save({ duration: this.duration, label: this.label, sound: this.sound, overtime: this.overtime, wake: this.wake });
	};

	Timer.prototype.build = function () {
		var t = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('spt');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Build timer');

		var stage = el('div', 'spt__stage');
		this.labelInput = el('input', 'spt__label');
		this.labelInput.type = 'text';
		this.labelInput.maxLength = 40;
		this.labelInput.value = this.label;
		this.labelInput.setAttribute('aria-label', 'What is happening now (shown above the time)');
		this.time = el('div', 'spt__time');
		this.time.setAttribute('role', 'timer');
		this.time.setAttribute('aria-live', 'off');
		this.bar = el('div', 'spt__bar', '<span></span>');
		this.bar.setAttribute('aria-hidden', 'true');
		var round = el('div', 'spt__round');
		var rMinus = btn('spt-btn--icon', '−', 'Previous round');
		var rPlus = btn('spt-btn--icon', '+', 'Next round');
		this.roundOut = el('span', 'spt__roundnum');
		round.appendChild(rMinus); round.appendChild(this.roundOut); round.appendChild(rPlus);
		stage.appendChild(this.labelInput); stage.appendChild(this.time); stage.appendChild(this.bar); stage.appendChild(round);

		var controls = el('div', 'spt__controls');
		this.startBtn = btn('spt-btn--primary spt-btn--big', 'Start');
		this.resetBtn = btn('spt-btn--big', 'Reset');
		var minus = btn('', '−15 s', 'Remove 15 seconds');
		var plus = btn('', '+15 s', 'Add 15 seconds');
		this.fsBtn = btn('', 'Full screen');
		[this.startBtn, this.resetBtn, minus, plus, this.fsBtn].forEach(function (b) { controls.appendChild(b); });

		var setup = el('div', 'spt__setup');
		var presets = el('div', 'spt__group');
		presets.appendChild(el('span', 'spt__grouplabel', 'Time'));
		this.presetBtns = PRESETS.map(function (sec) {
			var b = btn('spt-chip', presetLabel(sec));
			b.addEventListener('click', function () { t.set(sec); });
			presets.appendChild(b);
			return { b: b, sec: sec };
		});
		var custom = el('form', 'spt__custom');
		this.customInput = el('input');
		this.customInput.type = 'text';
		this.customInput.inputMode = 'decimal';
		this.customInput.placeholder = 'mm:ss';
		this.customInput.setAttribute('aria-label', 'Custom time, minutes or mm:ss');
		var setBtn = btn('spt-chip', 'Set');
		setBtn.type = 'submit';
		custom.appendChild(this.customInput); custom.appendChild(setBtn);
		presets.appendChild(custom);

		var labels = el('div', 'spt__group');
		labels.appendChild(el('span', 'spt__grouplabel', 'Label'));
		this.labelBtns = LABELS.map(function (l) {
			var b = btn('spt-chip', l);
			b.addEventListener('click', function () { t.setLabel(l); });
			labels.appendChild(b);
			return { b: b, l: l };
		});

		var opts = el('div', 'spt__group spt__opts');
		function opt(name, text) {
			var lab = el('label', 'spt-opt');
			var cb = el('input');
			cb.type = 'checkbox';
			cb.checked = t[name];
			cb.addEventListener('change', function () {
				t[name] = cb.checked;
				t.persist();
				if (name === 'wake') t.updateWake();
				if (name === 'sound' && cb.checked) audio();
			});
			lab.appendChild(cb);
			lab.appendChild(document.createTextNode(' ' + text));
			opts.appendChild(lab);
		}
		opt('sound', 'Sound');
		opt('overtime', 'Count on after zero');
		if ('wakeLock' in navigator) opt('wake', 'Keep screen on');

		setup.appendChild(presets); setup.appendChild(labels); setup.appendChild(opts);

		var keys = el('p', 'spt__keys', '<kbd>Space</kbd> start / pause · <kbd>R</kbd> reset · <kbd>F</kbd> full screen · <kbd>↑</kbd> <kbd>↓</kbd> ±15 s · <kbd>1</kbd>–<kbd>6</kbd> presets');
		this.sr = el('div', 'spt__sr');
		this.sr.setAttribute('aria-live', 'polite');

		r.appendChild(stage); r.appendChild(controls); r.appendChild(setup); r.appendChild(keys); r.appendChild(this.sr);

		this.startBtn.addEventListener('click', function () { t.toggle(); });
		this.resetBtn.addEventListener('click', function () { t.reset(); });
		minus.addEventListener('click', function () { t.adjust(-STEP); });
		plus.addEventListener('click', function () { t.adjust(STEP); });
		this.fsBtn.addEventListener('click', function () { t.fullscreen(); });
		rMinus.addEventListener('click', function () { t.round = Math.max(1, t.round - 1); t.render(); });
		rPlus.addEventListener('click', function () { t.round += 1; t.render(); });
		custom.addEventListener('submit', function (e) {
			e.preventDefault();
			var s = parseTime(t.customInput.value);
			if (s > 0) { t.set(Math.min(s, 359999)); t.customInput.value = ''; }
		});
		this.labelInput.addEventListener('input', function () { t.label = t.labelInput.value; t.persist(); t.renderChips(); });

		document.addEventListener('fullscreenchange', function () {
			r.classList.toggle('spt--fs', document.fullscreenElement === r);
			t.fsBtn.textContent = document.fullscreenElement === r ? 'Exit full screen' : 'Full screen';
		});
		var idle;
		r.addEventListener('mousemove', function () {
			r.classList.remove('spt--quiet');
			clearTimeout(idle);
			idle = setTimeout(function () { if (t.state === 'running') r.classList.add('spt--quiet'); }, 2500);
		});
		document.addEventListener('visibilitychange', function () {
			if (document.visibilityState === 'visible') { t.tick(); t.updateWake(); }
		});
	};

	Timer.prototype.announce = function (msg) {
		this.sr.textContent = '';
		var sr = this.sr;
		setTimeout(function () { sr.textContent = msg; }, 50);
	};

	Timer.prototype.set = function (sec) {
		this.duration = sec;
		this.remaining = sec;
		this.minuteSignalled = sec <= 60;
		if (this.state === 'running') {
			this.endAt = performance.now() + sec * 1000;
		} else {
			this.state = 'idle';
		}
		this.persist();
		this.render();
	};

	Timer.prototype.setLabel = function (l) {
		this.label = l;
		this.labelInput.value = l;
		this.persist();
		this.render();
	};

	Timer.prototype.toggle = function () {
		if (this.sound) audio(); // browsers allow audio only after a click
		if (this.state === 'running') return this.pause();
		if (this.state === 'done') this.reset();
		this.state = 'running';
		this.endAt = performance.now() + this.remaining * 1000;
		if (this.remaining > 60) this.minuteSignalled = false;
		this.announce((this.label ? this.label + ': ' : '') + fmt(this.remaining) + ' started');
		this.loop();
		this.updateWake();
		this.render();
	};

	Timer.prototype.pause = function () {
		this.tick();
		this.state = 'paused';
		this.announce('Paused at ' + fmt(this.remaining));
		this.updateWake();
		this.render();
	};

	Timer.prototype.reset = function () {
		this.state = 'idle';
		this.remaining = this.duration;
		this.minuteSignalled = this.duration <= 60;
		this.root.classList.remove('spt--quiet');
		this.updateWake();
		document.title = this.title;
		this.render();
	};

	Timer.prototype.adjust = function (d) {
		if (this.state === 'running') {
			this.endAt = Math.max(performance.now(), this.endAt + d * 1000);
			this.tick();
		} else if (this.state === 'done') {
			if (d > 0) { this.remaining = d; this.state = 'paused'; }
		} else {
			this.remaining = Math.max(STEP, Math.min(359999, this.remaining + d));
			if (this.state === 'idle') this.duration = this.remaining;
			this.persist();
		}
		if (this.remaining > 60) this.minuteSignalled = false;
		this.render();
	};

	Timer.prototype.tick = function () {
		if (this.state !== 'running' && this.state !== 'done') return;
		var left = (this.endAt - performance.now()) / 1000;
		if (this.state === 'running') {
			if (!this.minuteSignalled && left <= 60 && this.duration >= 180) {
				this.minuteSignalled = true;
				if (this.sound) chimeMinute();
				this.announce('One minute left');
			}
			if (left <= 0) {
				this.state = 'done';
				if (this.sound) chimeEnd();
				this.announce('Time is up');
				this.root.classList.add('spt--flash');
				var r = this.root;
				setTimeout(function () { r.classList.remove('spt--flash'); }, 2400);
				if (!this.overtime) { this.remaining = 0; this.updateWake(); this.render(); return; }
			}
		}
		this.remaining = left;
		this.render();
	};

	Timer.prototype.loop = function () {
		var t = this;
		if (this.state !== 'running' && !(this.state === 'done' && this.overtime)) return;
		this.tick();
		setTimeout(function () { t.loop(); }, 200);
	};

	Timer.prototype.updateWake = function () {
		var t = this;
		var want = this.wake && (this.state === 'running' || (this.state === 'done' && this.overtime)) && document.visibilityState === 'visible';
		if (want && !this.lock && navigator.wakeLock) {
			navigator.wakeLock.request('screen').then(function (l) {
				t.lock = l;
				l.addEventListener('release', function () { t.lock = null; });
			}).catch(function () { /* not allowed — fine */ });
		} else if (!want && this.lock) {
			this.lock.release();
			this.lock = null;
		}
	};

	Timer.prototype.fullscreen = function () {
		var r = this.root;
		if (document.fullscreenElement === r) {
			document.exitFullscreen();
		} else if (r.classList.contains('spt--fs')) {
			this.pageFill(false);
		} else if (r.requestFullscreen) {
			var t = this;
			r.requestFullscreen().catch(function () { t.pageFill(true); });
		} else {
			this.pageFill(true); // e.g. iPhone: fill the page instead
		}
	};

	Timer.prototype.pageFill = function (on) {
		this.root.classList.toggle('spt--fs', on);
		this.fsBtn.textContent = on ? 'Exit full screen' : 'Full screen';
	};

	Timer.prototype.renderChips = function () {
		var t = this;
		this.presetBtns.forEach(function (p) { p.b.setAttribute('aria-pressed', p.sec === t.duration ? 'true' : 'false'); });
		this.labelBtns.forEach(function (p) { p.b.setAttribute('aria-pressed', p.l === t.label ? 'true' : 'false'); });
	};

	Timer.prototype.render = function () {
		var over = this.remaining < 0;
		var shown = over ? '+' + fmt(-this.remaining) : fmt(Math.ceil(this.remaining));
		if (this.time.textContent !== shown) this.time.textContent = shown;
		var frac = this.duration > 0 ? Math.max(0, Math.min(1, this.remaining / this.duration)) : 0;
		this.bar.firstChild.style.transform = 'scaleX(' + frac + ')';
		this.roundOut.textContent = 'Round ' + this.round;
		var r = this.root;
		r.classList.toggle('spt--running', this.state === 'running');
		r.classList.toggle('spt--paused', this.state === 'paused');
		r.classList.toggle('spt--done', this.state === 'done');
		r.classList.toggle('spt--soon', this.state === 'running' && this.remaining <= 30 && this.duration > 30);
		r.classList.toggle('spt--over', over);
		this.startBtn.textContent = this.state === 'running' ? 'Pause' : (this.state === 'paused' ? 'Continue' : 'Start');
		if (this.state === 'running' || this.state === 'done') {
			document.title = shown + (this.label ? ' · ' + this.label : '') + ' — timer';
		}
		this.renderChips();
	};

	function init() {
		var roots = document.querySelectorAll('[data-spp-timer]');
		var first = null;
		Array.prototype.forEach.call(roots, function (r) {
			if (r.__sppTimer) return;
			r.__sppTimer = new Timer(r);
			first = first || r.__sppTimer;
		});
		if (!first) return;
		document.addEventListener('keydown', function (e) {
			var tg = e.target;
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
			if (tg && tg.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return; // let the button act
			var k = e.key;
			if (k === ' ' || k === 'Spacebar') { e.preventDefault(); first.toggle(); }
			else if (k === 'r' || k === 'R') first.reset();
			else if (k === 'f' || k === 'F') first.fullscreen();
			else if (k === 'Escape' && first.root.classList.contains('spt--fs') && !document.fullscreenElement) first.pageFill(false);
			else if (k === 'ArrowUp') { e.preventDefault(); first.adjust(STEP); }
			else if (k === 'ArrowDown') { e.preventDefault(); first.adjust(-STEP); }
			else if (/^[1-6]$/.test(k)) first.set(PRESETS[parseInt(k, 10) - 1]);
		});
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
