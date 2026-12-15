/*!
 * Question bank for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence (code). Questions in questions-data.js: CC BY-SA 4.0.
 * Usage: <div data-spp-questions></div> + questions-data.js + this script + common.css + questions.css
 */
(function () {
	'use strict';

	var TYPES = [
		{ k: '', l: 'All' },
		{ k: 'skills', l: 'Skills building' },
		{ k: 'individual', l: 'Individual model' },
		{ k: 'shared', l: 'Shared model / landscape' }
	];
	var TYPE_LABEL = { skills: 'Skills building', individual: 'Individual model', shared: 'Shared model / landscape' };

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
	function copy(text, done) {
		function fallback() {
			var ta = document.createElement('textarea');
			ta.value = text;
			ta.style.position = 'fixed';
			ta.style.opacity = '0';
			document.body.appendChild(ta);
			ta.select();
			try { document.execCommand('copy'); done(true); } catch (e) { done(false); }
			document.body.removeChild(ta);
		}
		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
		} else {
			fallback();
		}
	}

	function Bank(root, data) {
		this.root = root;
		this.data = data.map(function (q, i) { q.i = i; return q; });
		this.topic = '';
		this.type = '';
		this.q = '';
		this.current = null;
		this.build();
		this.update();
	}

	Bank.prototype.filtered = function () {
		var t = this, q = this.q.toLowerCase();
		return this.data.filter(function (x) {
			return (!t.topic || x.topic === t.topic) && (!t.type || x.type === t.type) && (!q || x.t.toLowerCase().indexOf(q) > -1);
		});
	};

	Bank.prototype.build = function () {
		var b = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'stq');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Question bank');

		// Featured question (random pick / chosen one)
		this.card = el('div', 'stq__card');
		this.cardMeta = el('p', 'st-label stq__meta');
		this.cardText = el('p', 'stq__text', 'Press “Random question” or pick one from the list.');
		this.cardText.setAttribute('aria-live', 'polite');
		var cardActions = el('div', 'st-row st-row--center stq__actions');
		this.randBtn = btn('st-btn st-btn--primary st-btn--big', 'Random question');
		this.copyBtn = btn('st-btn', 'Copy');
		this.fsBtn = btn('st-btn', 'Show on screen');
		cardActions.appendChild(this.randBtn); cardActions.appendChild(this.copyBtn); cardActions.appendChild(this.fsBtn);
		this.card.appendChild(this.cardMeta); this.card.appendChild(this.cardText); this.card.appendChild(cardActions);

		// Filters
		var filters = el('div', 'stq__filters st-hide-fs');
		var topics = [];
		this.data.forEach(function (x) { if (topics.indexOf(x.topic) < 0) topics.push(x.topic); });
		var topicWrap = el('label', 'st-field');
		topicWrap.appendChild(el('span', null, 'Topic'));
		this.topicSel = el('select');
		this.topicSel.appendChild(new Option('All topics', ''));
		topics.forEach(function (t) { b.topicSel.appendChild(new Option(t, t)); });
		topicWrap.appendChild(this.topicSel);
		var searchWrap = el('label', 'st-field');
		searchWrap.appendChild(el('span', null, 'Search'));
		this.search = el('input');
		this.search.type = 'search';
		this.search.placeholder = 'e.g. customer, trust, change';
		searchWrap.appendChild(this.search);
		var typeRow = el('div', 'st-row stq__types');
		typeRow.setAttribute('role', 'group');
		typeRow.setAttribute('aria-label', 'Type of build');
		this.typeBtns = TYPES.map(function (t) {
			var c = btn('st-chip', t.l);
			c.addEventListener('click', function () { b.type = t.k; b.update(); });
			typeRow.appendChild(c);
			return { b: c, k: t.k };
		});
		filters.appendChild(topicWrap); filters.appendChild(searchWrap); filters.appendChild(typeRow);

		// List
		this.count = el('p', 'st-small stq__count st-hide-fs');
		this.count.setAttribute('aria-live', 'polite');
		this.list = el('ul', 'stq__list st-hide-fs');

		r.appendChild(this.card); r.appendChild(filters); r.appendChild(this.count); r.appendChild(this.list);

		this.randBtn.addEventListener('click', function () { b.random(); });
		this.copyBtn.addEventListener('click', function () {
			if (!b.current) return;
			copy(b.current.t, function (ok) { b.flash(b.copyBtn, ok ? 'Copied' : 'Copy failed'); });
		});
		this.fsBtn.addEventListener('click', function () { b.fullscreen(); });
		this.topicSel.addEventListener('change', function () { b.topic = b.topicSel.value; b.update(); });
		this.search.addEventListener('input', function () { b.q = b.search.value.trim(); b.update(); });
		document.addEventListener('fullscreenchange', function () {
			var on = document.fullscreenElement === r;
			r.classList.toggle('st-fs', on);
			b.fsBtn.textContent = on ? 'Exit full screen' : 'Show on screen';
		});
		document.addEventListener('keydown', function (e) {
			if (!r.classList.contains('st-fs')) return;
			if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); b.random(); }
			else if (e.key === 'Escape' && !document.fullscreenElement) { b.pageFill(false); }
		});
	};

	Bank.prototype.flash = function (button, text) {
		var old = button.textContent;
		button.textContent = text;
		setTimeout(function () { button.textContent = old; }, 1400);
	};

	function tagOf(q) { return q.topic === TYPE_LABEL[q.type] ? q.topic : q.topic + ' · ' + TYPE_LABEL[q.type]; }

	Bank.prototype.show = function (q) {
		this.current = q;
		this.cardMeta.textContent = tagOf(q);
		this.cardText.textContent = q.t;
		this.card.classList.add('is-set');
		var items = this.list.querySelectorAll('li');
		Array.prototype.forEach.call(items, function (li) { li.classList.toggle('is-current', +li.dataset.i === q.i); });
	};

	Bank.prototype.random = function () {
		var pool = this.filtered();
		if (!pool.length) return;
		if (pool.length > 1 && this.current) {
			var cur = this.current;
			pool = pool.filter(function (x) { return x !== cur; });
		}
		this.show(pool[Math.floor(Math.random() * pool.length)]);
	};

	Bank.prototype.update = function () {
		var b = this, rows = this.filtered();
		this.typeBtns.forEach(function (t) { t.b.setAttribute('aria-pressed', t.k === b.type ? 'true' : 'false'); });
		this.count.textContent = rows.length === 1 ? '1 question' : rows.length + ' questions';
		this.list.innerHTML = '';
		if (!rows.length) {
			this.list.appendChild(el('li', 'stq__empty', 'No questions match. Try another topic or word.'));
			return;
		}
		rows.forEach(function (q) {
			var li = el('li', 'stq__item');
			li.dataset.i = q.i;
			if (b.current && b.current.i === q.i) li.classList.add('is-current');
			var text = el('div', 'stq__itemtext');
			text.appendChild(el('span', null, q.t));
			text.appendChild(el('span', 'stq__tag', tagOf(q)));
			var actions = el('div', 'st-row stq__itemactions');
			var use = btn('st-btn st-btn--small', 'Use', 'Use this question: ' + q.t);
			var cp = btn('st-btn st-btn--small', 'Copy', 'Copy: ' + q.t);
			use.addEventListener('click', function () { b.show(q); b.card.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
			cp.addEventListener('click', function () { copy(q.t, function (ok) { b.flash(cp, ok ? 'Copied' : 'Failed'); }); });
			actions.appendChild(use); actions.appendChild(cp);
			li.appendChild(text); li.appendChild(actions);
			b.list.appendChild(li);
		});
	};

	Bank.prototype.fullscreen = function () {
		var r = this.root, b = this;
		if (!this.current) this.random();
		if (document.fullscreenElement === r) document.exitFullscreen();
		else if (r.classList.contains('st-fs')) this.pageFill(false);
		else if (r.requestFullscreen) r.requestFullscreen().catch(function () { b.pageFill(true); });
		else this.pageFill(true);
	};

	Bank.prototype.pageFill = function (on) {
		this.root.classList.toggle('st-fs', on);
		this.fsBtn.textContent = on ? 'Exit full screen' : 'Show on screen';
	};

	function init() {
		var data = window.SPP_QUESTIONS || [];
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-questions]'), function (r) {
			if (!r.__spp) r.__spp = new Bank(r, data);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
