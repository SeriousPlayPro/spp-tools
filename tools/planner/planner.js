/*!
 * Workshop planner for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. The plan is kept in this browser only; download it as a file to move or share it.
 * Usage: <div data-spp-planner></div> + this script + common.css + planner.css
 */
(function () {
	'use strict';

	var KEY = 'spp-planner-v1';
	var BLOCKS = [
		{ t: 'Welcome, purpose and agenda', m: 10, k: 'frame' },
		{ t: 'Skills building: build a tower', m: 15, k: 'skills', n: 'Technical skill — every brick can be used; there is no wrong model.' },
		{ t: 'Skills building: make a metaphor', m: 15, k: 'skills', n: 'Change the model so that it means something.' },
		{ t: 'Skills building: tell a story', m: 20, k: 'skills', n: 'Build, then tell the story of the model.' },
		{ t: 'Individual model', m: 30, k: 'build', n: 'Build question: …' },
		{ t: 'Sharing round', m: 20, k: 'share', n: 'One to two minutes per person; questions about the model.' },
		{ t: 'Shared model', m: 60, k: 'build', n: 'Combine the most important parts of the individual models.' },
		{ t: 'Landscape', m: 60, k: 'build', n: 'Place the models in relation to each other.' },
		{ t: 'Connections', m: 45, k: 'build', n: 'Show how the parts of the landscape influence each other.' },
		{ t: 'Scenarios and emergence', m: 45, k: 'build', n: 'What happens to the system when something changes?' },
		{ t: 'Guiding principles', m: 30, k: 'build', n: 'Simple rules for how we act.' },
		{ t: 'Reflection and next steps', m: 15, k: 'frame' },
		{ t: 'Close', m: 10, k: 'frame' },
		{ t: 'Break', m: 15, k: 'break' },
		{ t: 'Lunch', m: 45, k: 'break' },
		{ t: 'Own block', m: 20, k: 'other' }
	];
	var TEMPLATES = {
		taster: { title: 'Taster session (2 hours)', start: '09:00', items: [0, 1, 2, 3, 4, 5, 11, 12] },
		half: { title: 'Team session (half day)', start: '09:00', items: [0, 1, 2, 3, 13, 4, 5, 4, 5, 11, 12] },
		day: { title: 'Strategy workshop (one day)', start: '09:00', items: [0, 1, 2, 3, 4, 5, 13, 6, 14, 7, 8, 13, 10, 11, 12] }
	};
	var KIND = { frame: 'Framing', skills: 'Skills building', build: 'Build', share: 'Sharing', break: 'Break', other: 'Other' };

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
	function hm(min) {
		min = ((min % 1440) + 1440) % 1440;
		var h = Math.floor(min / 60), m = min % 60;
		return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
	}
	function toMin(s) {
		var p = String(s || '').split(':');
		return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
	}
	function dur(min) {
		var h = Math.floor(min / 60), m = min % 60;
		return (h ? h + ' h ' : '') + (m || !h ? m + ' min' : '');
	}
	function uid() { return Math.random().toString(36).slice(2, 9); }
	function item(b) { return { id: uid(), t: b.t, m: b.m, k: b.k, n: b.n || '' }; }
	function download(name, text, type) {
		var a = document.createElement('a');
		a.href = URL.createObjectURL(new Blob([text], { type: type }));
		a.download = name;
		document.body.appendChild(a);
		a.click();
		setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
	}

	function Planner(root) {
		this.root = root;
		var s = null;
		try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
		this.plan = s && s.items ? s : this.fromTemplate('half');
		this.build();
		this.render();
	}

	Planner.prototype.fromTemplate = function (k) {
		var t = TEMPLATES[k];
		return { title: t.title, date: '', start: t.start, people: '', items: t.items.map(function (i) { return item(BLOCKS[i]); }) };
	};

	Planner.prototype.save = function () {
		try { localStorage.setItem(KEY, JSON.stringify(this.plan)); } catch (e) { /* full or blocked */ }
	};

	Planner.prototype.build = function () {
		var P = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'stp');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Workshop planner');

		var head = el('div', 'stp__head');
		function field(label, key, type, cls) {
			var w = el('label', 'st-field ' + (cls || ''));
			w.appendChild(el('span', null, label));
			var i = el('input');
			i.type = type;
			i.value = P.plan[key] || '';
			i.addEventListener('input', function () { P.plan[key] = i.value; P.save(); P.renderTimes(); });
			w.appendChild(i);
			P['in_' + key] = i;
			return w;
		}
		head.appendChild(field('Workshop', 'title', 'text', 'stp__title'));
		head.appendChild(field('Date', 'date', 'date'));
		head.appendChild(field('Start', 'start', 'time'));
		head.appendChild(field('Participants', 'people', 'text'));

		var tpl = el('div', 'st-row st-hide-print');
		tpl.appendChild(el('span', 'st-label', 'Start from'));
		[['taster', '2-hour taster'], ['half', 'Half day'], ['day', 'Full day'], ['empty', 'Empty plan']].forEach(function (x) {
			var b = btn('st-chip', x[1]);
			b.addEventListener('click', function () {
				if (P.plan.items.length && !window.confirm('Replace the current plan?')) return;
				P.plan = x[0] === 'empty' ? { title: '', date: '', start: '09:00', people: '', items: [] } : P.fromTemplate(x[0]);
				P.syncHead(); P.save(); P.render();
			});
			tpl.appendChild(b);
		});

		this.summary = el('p', 'stp__summary');
		this.summary.setAttribute('aria-live', 'polite');
		this.list = el('ol', 'stp__list');

		var add = el('div', 'stp__add st-hide-print');
		add.appendChild(el('span', 'st-label', 'Add a block'));
		var addRow = el('div', 'st-row');
		BLOCKS.forEach(function (b) {
			var c = btn('st-chip stp__chip stp__chip--' + b.k, b.t + ' · ' + b.m + "'");
			c.addEventListener('click', function () { P.plan.items.push(item(b)); P.save(); P.render(); P.focusLast(); });
			addRow.appendChild(c);
		});
		add.appendChild(addRow);

		var actions = el('div', 'st-row st-hide-print');
		var printB = btn('st-btn st-btn--primary', 'Print or save as PDF');
		var copyB = btn('st-btn', 'Copy as text');
		var dlB = btn('st-btn', 'Download plan file');
		var openL = el('label', 'st-btn stp__open');
		openL.textContent = 'Open plan file';
		var file = el('input');
		file.type = 'file';
		file.accept = '.json,application/json';
		file.className = 'st-sr';
		openL.appendChild(file);
		[printB, copyB, dlB, openL].forEach(function (b) { actions.appendChild(b); });
		this.copyB = copyB;

		r.appendChild(head); r.appendChild(tpl); r.appendChild(this.summary); r.appendChild(this.list); r.appendChild(add); r.appendChild(actions);
		r.appendChild(el('p', 'st-small st-hide-print', 'Your plan is saved in this browser only. Download the plan file to keep it, send it to a co-facilitator or open it on another device.'));

		printB.addEventListener('click', function () { document.body.classList.add('stp-printing'); window.print(); setTimeout(function () { document.body.classList.remove('stp-printing'); }, 500); });
		copyB.addEventListener('click', function () { P.copy(); });
		dlB.addEventListener('click', function () {
			download((P.plan.title || 'workshop-plan').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json', JSON.stringify(P.plan, null, 1), 'application/json');
		});
		file.addEventListener('change', function () {
			var f = file.files[0];
			if (!f) return;
			var rd = new FileReader();
			rd.onload = function () {
				try {
					var d = JSON.parse(rd.result);
					if (!d || !Array.isArray(d.items)) throw new Error();
					d.items = d.items.map(function (x) { return { id: uid(), t: String(x.t || ''), m: Math.max(0, parseInt(x.m, 10) || 0), k: KIND[x.k] ? x.k : 'other', n: String(x.n || '') }; });
					P.plan = { title: String(d.title || ''), date: String(d.date || ''), start: String(d.start || '09:00'), people: String(d.people || ''), items: d.items };
					P.syncHead(); P.save(); P.render();
				} catch (e) { window.alert('This file is not a workshop plan.'); }
				file.value = '';
			};
			rd.readAsText(f);
		});
	};

	Planner.prototype.syncHead = function () {
		var P = this;
		['title', 'date', 'start', 'people'].forEach(function (k) { P['in_' + k].value = P.plan[k] || ''; });
	};

	Planner.prototype.focusLast = function () {
		var inputs = this.list.querySelectorAll('.stp__name');
		if (inputs.length) inputs[inputs.length - 1].focus();
	};

	Planner.prototype.move = function (i, d) {
		var a = this.plan.items, j = i + d;
		if (j < 0 || j >= a.length) return;
		var t = a[i]; a[i] = a[j]; a[j] = t;
		this.save(); this.render();
		var row = this.list.children[j];
		if (row) row.querySelector(d < 0 ? '.stp__up' : '.stp__down').focus();
	};

	Planner.prototype.render = function () {
		var P = this;
		this.list.innerHTML = '';
		this.plan.items.forEach(function (it, i) {
			var li = el('li', 'stp__item stp__item--' + it.k);
			li.dataset.id = it.id;
			var time = el('div', 'stp__time');
			var main = el('div', 'stp__main');
			var name = el('input', 'stp__name');
			name.type = 'text';
			name.value = it.t;
			name.setAttribute('aria-label', 'Block ' + (i + 1) + ' title');
			name.addEventListener('input', function () { it.t = name.value; P.save(); });
			var note = el('textarea', 'stp__note');
			note.rows = 1;
			note.value = it.n;
			note.placeholder = 'Build question, materials, notes…';
			note.setAttribute('aria-label', 'Block ' + (i + 1) + ' notes');
			note.addEventListener('input', function () { it.n = note.value; P.save(); });
			main.appendChild(name); main.appendChild(note);
			var mins = el('label', 'stp__mins');
			var mi = el('input');
			mi.type = 'number'; mi.min = '0'; mi.max = '600'; mi.step = '5';
			mi.value = it.m;
			mi.setAttribute('aria-label', 'Block ' + (i + 1) + ' minutes');
			mi.addEventListener('input', function () { it.m = Math.max(0, parseInt(mi.value, 10) || 0); P.save(); P.renderTimes(); });
			mins.appendChild(mi); mins.appendChild(el('span', null, 'min'));
			var ctl = el('div', 'stp__ctl st-hide-print');
			var up = btn('st-btn st-btn--small stp__up', '↑', 'Move block up');
			var down = btn('st-btn st-btn--small stp__down', '↓', 'Move block down');
			var del = btn('st-btn st-btn--small', '×', 'Remove block');
			up.disabled = i === 0;
			down.disabled = i === P.plan.items.length - 1;
			up.addEventListener('click', function () { P.move(i, -1); });
			down.addEventListener('click', function () { P.move(i, 1); });
			del.addEventListener('click', function () { P.plan.items.splice(i, 1); P.save(); P.render(); });
			ctl.appendChild(up); ctl.appendChild(down); ctl.appendChild(del);
			li.appendChild(time); li.appendChild(main); li.appendChild(mins); li.appendChild(ctl);
			P.list.appendChild(li);
		});
		if (!this.plan.items.length) this.list.appendChild(el('li', 'stp__empty', 'Add blocks below to build your agenda.'));
		this.renderTimes();
	};

	Planner.prototype.renderTimes = function () {
		var t = toMin(this.plan.start || '09:00'), total = 0, build = 0, P = this;
		Array.prototype.forEach.call(this.list.querySelectorAll('.stp__item'), function (li, i) {
			var it = P.plan.items[i];
			li.querySelector('.stp__time').textContent = hm(t + total) + '–' + hm(t + total + it.m);
			total += it.m;
			if (it.k === 'build' || it.k === 'skills' || it.k === 'share') build += it.m;
		});
		this.summary.textContent = this.plan.items.length
			? 'Total ' + dur(total) + ' · ends at ' + hm(t + total) + ' · hands-on building and sharing ' + (total ? Math.round(build / total * 100) : 0) + '%'
			: '';
	};

	Planner.prototype.text = function () {
		var p = this.plan, t = toMin(p.start || '09:00'), lines = [];
		lines.push(p.title || 'Workshop plan');
		var meta = [p.date, p.people ? p.people + ' participants' : ''].filter(Boolean).join(' · ');
		if (meta) lines.push(meta);
		lines.push('');
		p.items.forEach(function (it) {
			lines.push(hm(t) + '–' + hm(t + it.m) + '  ' + it.t + ' (' + it.m + ' min)' + (it.n ? '\n             ' + it.n.replace(/\n/g, ' ') : ''));
			t += it.m;
		});
		lines.push('', this.summary.textContent);
		return lines.join('\n');
	};

	Planner.prototype.copy = function () {
		var P = this, text = this.text();
		function done(ok) { var o = P.copyB.textContent; P.copyB.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { P.copyB.textContent = o; }, 1400); }
		if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
		else { var ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(true); } catch (e) { done(false); } ta.remove(); }
	};

	function init() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-planner]'), function (r) {
			if (!r.__spp) r.__spp = new Planner(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
