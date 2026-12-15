/*!
 * Sharing round helper for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. Names stay in this browser; they are only remembered if you tick the box.
 * Usage: <div data-spp-sharing></div> + this script + common.css + sharing.css
 */
(function () {
	'use strict';

	var KEY = 'spp-sharing-v1';
	var PRESETS = [30, 60, 90, 120, 180];

	function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
	function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* ignore */ } }
	function fmt(sec) {
		var neg = sec < 0;
		sec = Math.abs(Math.round(sec));
		var m = Math.floor(sec / 60), s = sec % 60;
		return (neg ? '+' : '') + (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
	}
	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text != null) e.textContent = text;
		return e;
	}
	function btn(cls, text, label) {
		var b = el('button', cls, text);
		b.type = 'button';
		if (label) b.setAttribute('aria-label', label);
		return b;
	}
	function shuffle(a) {
		a = a.slice();
		for (var i = a.length - 1; i > 0; i--) {
			var j = Math.floor(Math.random() * (i + 1)), t = a[i];
			a[i] = a[j]; a[j] = t;
		}
		return a;
	}
	var ctx = null;
	function warm() {
		var A = window.AudioContext || window.webkitAudioContext;
		if (!A) return null;
		ctx = ctx || new A();
		if (ctx.state === 'suspended') ctx.resume();
		return ctx;
	}
	function tone() {
		if (!warm()) return;
		var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
		o.type = 'sine'; o.frequency.value = 784;
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(0.18, t + 0.02);
		g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
		o.connect(g).connect(ctx.destination);
		o.start(t); o.stop(t + 1.3);
	}

	function Round(root) {
		var st = load();
		this.root = root;
		this.seconds = st.seconds > 0 ? st.seconds : 60;
		this.sound = st.sound !== false;
		this.remember = !!st.remember;
		this.namesText = this.remember && st.names ? st.names : '';
		this.order = [];
		this.idx = 0;
		this.done = [];
		this.running = false;
		this.paused = false;
		this.endAt = 0;
		this.left = 0;
		this.signalled = false;
		this.started = 0;
		this.build();
		this.showSetup();
	}

	Round.prototype.persist = function () {
		save({ seconds: this.seconds, sound: this.sound, remember: this.remember, names: this.remember ? this.namesInput.value : '' });
	};

	Round.prototype.build = function () {
		var R = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'sts');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Sharing round helper');

		/* setup */
		var setup = this.setup = el('div', 'sts__setup');
		var names = el('label', 'st-field');
		names.appendChild(el('span', null, 'Who is sharing? One name per line'));
		this.namesInput = el('textarea');
		this.namesInput.rows = 6;
		this.namesInput.placeholder = 'Anna\nBen\nChen\n…';
		this.namesInput.value = this.namesText;
		names.appendChild(this.namesInput);
		var countRow = el('div', 'st-row');
		var countLab = el('label', 'st-check');
		countLab.appendChild(document.createTextNode('No names? Number of people: '));
		this.countInput = el('input');
		this.countInput.type = 'number';
		this.countInput.min = '2';
		this.countInput.max = '200';
		this.countInput.placeholder = 'e.g. 8';
		countLab.appendChild(this.countInput);
		countRow.appendChild(countLab);

		var timeRow = el('div', 'st-row');
		timeRow.appendChild(el('span', 'st-label sts__lab', 'Time each'));
		this.presetBtns = PRESETS.map(function (s) {
			var b = btn('st-chip', s < 60 || s % 60 ? s + ' s' : s / 60 + ' min');
			b.addEventListener('click', function () { R.seconds = s; R.persist(); R.renderSetup(); });
			timeRow.appendChild(b);
			return { b: b, s: s };
		});

		var opts = el('div', 'st-row sts__opts');
		function opt(name, text) {
			var lab = el('label', 'st-check'), cb = el('input');
			cb.type = 'checkbox';
			cb.checked = R[name];
			cb.addEventListener('change', function () { R[name] = cb.checked; R.persist(); });
			lab.appendChild(cb); lab.appendChild(document.createTextNode(text));
			opts.appendChild(lab);
		}
		opt('sound', 'Soft tone when time is up');
		opt('remember', 'Remember names on this device');

		var startRow = el('div', 'st-row');
		this.shuffleBtn = btn('st-btn st-btn--primary st-btn--big', 'Shuffle and start');
		this.orderBtn = btn('st-btn st-btn--big', 'Start in this order');
		startRow.appendChild(this.shuffleBtn); startRow.appendChild(this.orderBtn);
		this.setupMsg = el('p', 'st-small sts__msg');
		this.setupMsg.setAttribute('aria-live', 'polite');

		setup.appendChild(names); setup.appendChild(countRow); setup.appendChild(timeRow); setup.appendChild(opts); setup.appendChild(startRow); setup.appendChild(this.setupMsg);
		setup.appendChild(el('p', 'st-small', 'Names never leave this browser.'));

		/* round */
		var round = this.round = el('div', 'sts__round');
		this.progress = el('p', 'st-label sts__progress');
		this.current = el('p', 'sts__current');
		this.current.setAttribute('aria-live', 'polite');
		this.time = el('p', 'sts__time');
		this.time.setAttribute('role', 'timer');
		this.bar = el('div', 'sts__bar');
		this.bar.appendChild(el('span'));
		this.next = el('p', 'st-small sts__next');
		var ctrl = el('div', 'st-row st-row--center');
		this.backBtn = btn('st-btn', '← Back');
		this.pauseBtn = btn('st-btn', 'Pause');
		this.nextBtn = btn('st-btn st-btn--primary st-btn--big', 'Next →');
		this.skipBtn = btn('st-btn', 'Later', 'Move this person to the end of the round');
		this.fsBtn = btn('st-btn', 'Full screen');
		this.endBtn = btn('st-btn', 'End round');
		[this.backBtn, this.pauseBtn, this.nextBtn, this.skipBtn, this.fsBtn, this.endBtn].forEach(function (b) { ctrl.appendChild(b); });
		this.orderList = el('ol', 'sts__order st-hide-fs');
		round.appendChild(this.progress); round.appendChild(this.current); round.appendChild(this.time); round.appendChild(this.bar); round.appendChild(this.next); round.appendChild(ctrl); round.appendChild(this.orderList);
		round.appendChild(el('p', 'st-keys st-hide-fs', 'Space or → next · ← back · P pause · F full screen'));

		/* finished */
		var fin = this.fin = el('div', 'sts__fin');
		this.finText = el('p', 'sts__current', 'Round complete');
		this.finSmall = el('p', 'st-small');
		var finRow = el('div', 'st-row st-row--center');
		var again = btn('st-btn st-btn--primary st-btn--big', 'New round, new order');
		var same = btn('st-btn st-btn--big', 'Same order again');
		var edit = btn('st-btn', 'Change names');
		finRow.appendChild(again); finRow.appendChild(same); finRow.appendChild(edit);
		fin.appendChild(this.finText); fin.appendChild(this.finSmall); fin.appendChild(finRow);

		r.appendChild(setup); r.appendChild(round); r.appendChild(fin);

		this.shuffleBtn.addEventListener('click', function () { R.start(true); });
		this.orderBtn.addEventListener('click', function () { R.start(false); });
		this.namesInput.addEventListener('input', function () { if (R.remember) R.persist(); });
		this.nextBtn.addEventListener('click', function () { R.go(1); });
		this.backBtn.addEventListener('click', function () { R.go(-1); });
		this.skipBtn.addEventListener('click', function () { R.later(); });
		this.pauseBtn.addEventListener('click', function () { R.pause(); });
		this.fsBtn.addEventListener('click', function () { R.fullscreen(); });
		this.endBtn.addEventListener('click', function () { R.finish(); });
		again.addEventListener('click', function () { R.order = shuffle(R.order); R.begin(); });
		same.addEventListener('click', function () { R.begin(); });
		edit.addEventListener('click', function () { R.stop(); R.showSetup(); });
		document.addEventListener('fullscreenchange', function () {
			var on = document.fullscreenElement === r;
			r.classList.toggle('st-fs', on);
			R.fsBtn.textContent = on ? 'Exit full screen' : 'Full screen';
		});
		document.addEventListener('keydown', function (e) {
			if (!R.running) return;
			var tg = e.target;
			if (e.ctrlKey || e.metaKey || e.altKey) return;
			if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
			if (tg && tg.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
			if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); R.go(1); }
			else if (e.key === 'ArrowLeft') { e.preventDefault(); R.go(-1); }
			else if (e.key === 'p' || e.key === 'P') R.pause();
			else if (e.key === 'f' || e.key === 'F') R.fullscreen();
			else if (e.key === 'Escape' && r.classList.contains('st-fs') && !document.fullscreenElement) R.pageFill(false);
		});
	};

	Round.prototype.renderSetup = function () {
		var R = this;
		this.presetBtns.forEach(function (p) { p.b.setAttribute('aria-pressed', p.s === R.seconds ? 'true' : 'false'); });
	};

	Round.prototype.showSetup = function () {
		this.setup.hidden = false; this.round.hidden = true; this.fin.hidden = true;
		this.renderSetup();
	};

	Round.prototype.people = function () {
		var list = this.namesInput.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
		if (list.length) return list;
		var n = parseInt(this.countInput.value, 10);
		if (n >= 2) {
			n = Math.min(n, 200);
			for (var i = 1; i <= n; i++) list.push('Person ' + i);
		}
		return list;
	};

	Round.prototype.start = function (mix) {
		if (this.sound) warm(); // browsers allow sound only after a click
		var p = this.people();
		if (p.length < 2) {
			this.setupMsg.textContent = 'Add at least two names, or the number of people.';
			this.namesInput.focus();
			return;
		}
		this.setupMsg.textContent = '';
		this.persist();
		this.order = mix ? shuffle(p) : p;
		this.begin();
	};

	Round.prototype.begin = function () {
		this.idx = 0;
		this.done = [];
		this.running = true;
		this.paused = false;
		this.started = Date.now();
		this.setup.hidden = true; this.fin.hidden = true; this.round.hidden = false;
		this.startTurn();
		this.loop();
	};

	Round.prototype.startTurn = function () {
		this.endAt = performance.now() + this.seconds * 1000;
		this.left = this.seconds;
		this.signalled = false;
		this.paused = false;
		this.pauseBtn.textContent = 'Pause';
		this.render();
	};

	Round.prototype.go = function (d) {
		if (!this.running) return;
		if (d > 0) {
			if (this.done.indexOf(this.idx) < 0) this.done.push(this.idx);
			if (this.idx >= this.order.length - 1) return this.finish();
			this.idx++;
		} else {
			if (this.idx === 0) return;
			this.idx--;
		}
		this.startTurn();
	};

	Round.prototype.later = function () {
		if (!this.running || this.idx >= this.order.length - 1) return;
		var p = this.order.splice(this.idx, 1)[0];
		this.order.push(p);
		this.startTurn();
	};

	Round.prototype.pause = function () {
		if (!this.running) return;
		if (this.paused) {
			this.endAt = performance.now() + this.left * 1000;
			this.paused = false;
			this.pauseBtn.textContent = 'Pause';
		} else {
			this.tick();
			this.paused = true;
			this.pauseBtn.textContent = 'Continue';
		}
		this.render();
	};

	Round.prototype.tick = function () {
		if (!this.running || this.paused) return;
		this.left = (this.endAt - performance.now()) / 1000;
		if (!this.signalled && this.left <= 0) {
			this.signalled = true;
			if (this.sound) tone();
		}
	};

	Round.prototype.loop = function () {
		var R = this;
		if (!this.running) return;
		this.tick();
		this.renderTime();
		setTimeout(function () { R.loop(); }, 200);
	};

	Round.prototype.finish = function () {
		var mins = Math.round((Date.now() - this.started) / 60000);
		this.stop();
		this.finSmall.textContent = this.order.length + ' people · ' + (mins < 1 ? 'less than a minute' : 'about ' + mins + (mins === 1 ? ' minute' : ' minutes'));
		this.setup.hidden = true; this.round.hidden = true; this.fin.hidden = false;
	};

	Round.prototype.stop = function () {
		this.running = false;
	};

	Round.prototype.renderTime = function () {
		var shown = this.left < 0 ? fmt(this.left) : fmt(Math.ceil(this.left));
		if (this.time.textContent !== shown) this.time.textContent = shown;
		var frac = Math.max(0, Math.min(1, this.left / this.seconds));
		this.bar.firstChild.style.transform = 'scaleX(' + frac + ')';
		this.root.classList.toggle('sts--over', this.left <= 0);
		this.root.classList.toggle('sts--soon', this.left > 0 && this.left <= 10);
		this.root.classList.toggle('sts--paused', this.paused);
	};

	Round.prototype.render = function () {
		var R = this, n = this.order.length;
		this.progress.textContent = (this.idx + 1) + ' of ' + n;
		this.current.textContent = this.order[this.idx];
		this.next.textContent = this.idx < n - 1 ? 'Next: ' + this.order[this.idx + 1] : 'Last one in this round';
		this.backBtn.disabled = this.idx === 0;
		this.skipBtn.disabled = this.idx >= n - 1;
		this.nextBtn.textContent = this.idx >= n - 1 ? 'Finish' : 'Next →';
		this.orderList.innerHTML = '';
		this.order.forEach(function (name, i) {
			var li = el('li', i === R.idx ? 'is-current' : (R.done.indexOf(i) > -1 || i < R.idx ? 'is-done' : ''), name);
			R.orderList.appendChild(li);
		});
		this.renderTime();
	};

	Round.prototype.fullscreen = function () {
		var r = this.root, R = this;
		if (document.fullscreenElement === r) document.exitFullscreen();
		else if (r.classList.contains('st-fs')) this.pageFill(false);
		else if (r.requestFullscreen) r.requestFullscreen().catch(function () { R.pageFill(true); });
		else this.pageFill(true);
	};

	Round.prototype.pageFill = function (on) {
		this.root.classList.toggle('st-fs', on);
		this.fsBtn.textContent = on ? 'Exit full screen' : 'Full screen';
	};

	function init() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-sharing]'), function (r) {
			if (!r.__spp) r.__spp = new Round(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
