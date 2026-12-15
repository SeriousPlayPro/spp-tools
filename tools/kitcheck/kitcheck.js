/*!
 * Kit check-in list for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. Ticks and notes are kept in this browser only.
 * Usage: <div data-spp-kitcheck></div> + this script + common.css + kitcheck.css
 */
(function () {
	'use strict';

	var KEY = 'spp-kitcheck-v1';
	var KITS = [
		{ k: 'web', l: 'Window Exploration Bags' },
		{ k: 'starter', l: 'Starter Kits' },
		{ k: 'identity', l: 'Identity and Landscape Kits' },
		{ k: 'connections', l: 'Connections Kits' },
		{ k: 'other', l: 'Other boxes or bags' }
	];
	var STEPS = [
		{ h: 'In the room', items: [
			{ t: 'Photograph the models before anyone takes them apart.', a: 'Use the model capture tool.' },
			{ t: 'Ask participants to take their own model apart and put the bricks back in their bag or box.' },
			{ t: 'Check the tables, chairs and the floor — and under the shared model.' },
			{ t: 'Put special elements (figures, wheels, flags, strings and other special pieces) back in their own compartments.', only: ['identity', 'connections'] },
			{ t: 'Sort group-kit bricks back into their trays and close the lids.', only: ['identity', 'connections'] },
			{ t: 'Put the booklet back in each Starter Kit box.', only: ['starter'] },
			{ t: 'Decide whether participants keep their Window Exploration Bags; if not, collect and count them.', only: ['web'] }
		] },
		{ h: 'Back at base', items: [
			{ t: 'Wash bricks only if needed: by hand in lukewarm water (max. 40 °C) with a little mild soap. Never in a dishwasher or washing machine.' },
			{ t: 'Let washed bricks dry completely on a towel, away from heaters and direct sun, before packing them.' },
			{ t: 'Write down missing or broken pieces below and reorder what you need for the next session.' },
			{ t: 'Store the kits dry, out of direct sunlight, with a note of the date and what was checked.' }
		] }
	];

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text != null) e.textContent = text;
		return e;
	}
	function btn(cls, text) {
		var b = el('button', cls, text);
		b.type = 'button';
		return b;
	}
	function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }

	function Check(root) {
		this.root = root;
		this.s = load() || this.blank();
		this.build();
		this.render();
	}

	Check.prototype.blank = function () {
		var out = {}, back = {};
		KITS.forEach(function (k) { out[k.k] = 0; back[k.k] = ''; });
		return { out: out, back: back, done: {}, notes: '', other: '' };
	};

	Check.prototype.save = function () { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch (e) { /* ignore */ } };

	Check.prototype.build = function () {
		var C = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'stk');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Kit check-in list');

		r.appendChild(el('h3', null, '1. What went out, what came back'));
		var table = el('div', 'stk__kits');
		var hdr = el('div', 'stk__kitrow stk__kitrow--head');
		hdr.appendChild(el('span', null, 'Kit'));
		hdr.appendChild(el('span', null, 'Taken'));
		hdr.appendChild(el('span', null, 'Returned'));
		hdr.appendChild(el('span', null, ''));
		table.appendChild(hdr);
		this.kitRows = {};
		KITS.forEach(function (k) {
			var row = el('div', 'stk__kitrow');
			var name = el('span', 'stk__kitname', k.l);
			if (k.k === 'other') {
				name = el('input', 'stk__othername');
				name.type = 'text';
				name.placeholder = 'Other boxes or bags';
				name.setAttribute('aria-label', 'Other kit name');
				name.value = C.s.other || '';
				name.addEventListener('input', function () { C.s.other = name.value; C.save(); });
			}
			var out = el('input');
			out.type = 'number'; out.min = '0'; out.max = '999';
			out.setAttribute('aria-label', k.l + ' taken');
			var back = el('input');
			back.type = 'number'; back.min = '0'; back.max = '999';
			back.setAttribute('aria-label', k.l + ' returned');
			var st = el('span', 'stk__state');
			out.addEventListener('input', function () { C.s.out[k.k] = Math.max(0, parseInt(out.value, 10) || 0); C.save(); C.render(); });
			back.addEventListener('input', function () { C.s.back[k.k] = back.value === '' ? '' : Math.max(0, parseInt(back.value, 10) || 0); C.save(); C.renderState(); });
			row.appendChild(name); row.appendChild(out); row.appendChild(back); row.appendChild(st);
			table.appendChild(row);
			C.kitRows[k.k] = { out: out, back: back, st: st };
		});
		r.appendChild(table);

		r.appendChild(el('h3', null, '2. Pack up'));
		this.steps = el('div', 'stk__steps');
		r.appendChild(this.steps);
		this.progress = el('p', 'st-small stk__progress');
		this.progress.setAttribute('aria-live', 'polite');
		r.appendChild(this.progress);

		r.appendChild(el('h3', null, '3. Missing, broken, to reorder'));
		this.notes = el('textarea');
		this.notes.rows = 4;
		this.notes.placeholder = 'e.g. 2 Starter Kits short of small figures; 1 tray lid cracked; reorder 1 box of Window Exploration Bags';
		this.notes.setAttribute('aria-label', 'Missing, broken or to reorder');
		this.notes.addEventListener('input', function () { C.s.notes = C.notes.value; C.save(); });
		r.appendChild(this.notes);

		var act = el('div', 'st-row');
		this.copyB = btn('st-btn st-btn--primary', 'Copy summary');
		var printB = btn('st-btn', 'Print checklist');
		var resetB = btn('st-btn', 'Start a new check');
		act.appendChild(this.copyB); act.appendChild(printB); act.appendChild(resetB);
		r.appendChild(act);
		r.appendChild(el('p', 'st-small', 'Ticks and notes are saved in this browser until you start a new check.'));

		this.copyB.addEventListener('click', function () { C.copy(); });
		printB.addEventListener('click', function () { document.body.classList.add('stk-printing'); window.print(); setTimeout(function () { document.body.classList.remove('stk-printing'); }, 500); });
		resetB.addEventListener('click', function () {
			if (!window.confirm('Clear all counts, ticks and notes?')) return;
			C.s = C.blank(); C.save(); C.render();
		});
	};

	Check.prototype.used = function (k) { return (this.s.out[k] || 0) > 0; };

	Check.prototype.visibleSteps = function () {
		var C = this, any = KITS.some(function (k) { return C.used(k.k); });
		return STEPS.map(function (g) {
			return { h: g.h, items: g.items.filter(function (it) { return !it.only || !any || it.only.some(function (k) { return C.used(k); }); }) };
		});
	};

	Check.prototype.render = function () {
		var C = this;
		KITS.forEach(function (k) {
			var row = C.kitRows[k.k];
			if (document.activeElement !== row.out) row.out.value = C.s.out[k.k] || '';
			if (document.activeElement !== row.back) row.back.value = C.s.back[k.k] === '' || C.s.back[k.k] == null ? '' : C.s.back[k.k];
		});
		this.notes.value = this.s.notes || '';
		this.steps.innerHTML = '';
		this.visibleSteps().forEach(function (g, gi) {
			C.steps.appendChild(el('p', 'st-label', g.h));
			var ul = el('ul', 'stk__list');
			g.items.forEach(function (it) {
				var id = it.t.slice(0, 40);
				var li = el('li');
				var lab = el('label', 'st-check stk__item');
				var cb = el('input');
				cb.type = 'checkbox';
				cb.checked = !!C.s.done[id];
				cb.addEventListener('change', function () { C.s.done[id] = cb.checked; C.save(); C.renderState(); });
				var txt = el('span');
				txt.appendChild(document.createTextNode(it.t));
				if (it.a) txt.appendChild(el('span', 'stk__aside', ' ' + it.a));
				lab.appendChild(cb); lab.appendChild(txt);
				li.appendChild(lab);
				ul.appendChild(li);
			});
			C.steps.appendChild(ul);
		});
		this.renderState();
	};

	Check.prototype.renderState = function () {
		var C = this;
		KITS.forEach(function (k) {
			var o = C.s.out[k.k] || 0, b = C.s.back[k.k], st = C.kitRows[k.k].st;
			st.className = 'stk__state';
			if (!o || b === '' || b == null) { st.textContent = ''; return; }
			if (b >= o) { st.textContent = 'All back'; st.classList.add('is-ok'); }
			else { st.textContent = (o - b) + ' missing'; st.classList.add('is-miss'); }
		});
		var all = this.root.querySelectorAll('.stk__list input'), done = this.root.querySelectorAll('.stk__list input:checked');
		this.progress.textContent = done.length + ' of ' + all.length + ' steps done';
	};

	Check.prototype.copy = function () {
		var C = this, lines = ['Kit check-in — ' + new Date().toLocaleDateString()];
		KITS.forEach(function (k) {
			var o = C.s.out[k.k] || 0, b = C.s.back[k.k];
			if (!o) return;
			var name = k.k === 'other' ? (C.s.other || k.l) : k.l;
			lines.push('- ' + name + ': ' + o + ' taken, ' + (b === '' || b == null ? '? returned' : b + ' returned' + (b < o ? ' (' + (o - b) + ' missing)' : '')));
		});
		var all = this.root.querySelectorAll('.stk__list input'), done = this.root.querySelectorAll('.stk__list input:checked');
		lines.push('- Pack-up steps: ' + done.length + ' of ' + all.length + ' done');
		if (this.s.notes) lines.push('', 'Missing, broken, to reorder:', this.s.notes);
		var text = lines.join('\n');
		function fin(ok) { var o = C.copyB.textContent; C.copyB.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { C.copyB.textContent = o; }, 1400); }
		if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { fin(true); }, function () { fin(false); });
		else { var ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); fin(true); } catch (e) { fin(false); } ta.remove(); }
	};

	function init() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-kitcheck]'), function (r) {
			if (!r.__spp) r.__spp = new Check(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
