/*!
 * Brick calculator for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. Rules of thumb from the kit descriptions on seriousplaypro.com/bricks/.
 * Usage: <div data-spp-bricks data-base="https://seriousplaypro.com"></div> + this script + common.css + bricks.css
 */
(function () {
	'use strict';

	var KITS = {
		web: { name: 'Window Exploration Bag', art: '2000409', path: '/bricks/web/', pieces: '48 bricks per bag, sold in boxes of 100 bags' },
		starter: { name: 'Starter Kit', art: '2000414', path: '/bricks/starter-kit/', pieces: '219 bricks + Imaginopedia booklet' },
		identity: { name: 'Identity and Landscape Kit', art: '2000430', path: '/bricks/identity-kit/', pieces: '2,631 bricks, 3 sorting trays' },
		connections: { name: 'Connections Kit', art: '2000431', path: '/bricks/connections-kit/', pieces: '2,455 bricks, 3 sorting trays' }
	};
	var TYPES = [
		{ k: 'taster', l: 'Taster or skills building', d: 'Up to about two hours. Everyone builds small individual models.', personal: 'web' },
		{ k: 'core', l: 'Core process with individual models', d: 'Half a day to a day of individual builds and sharing — e.g. team kick-off, reflection, learning.', personal: 'starter' },
		{ k: 'shared', l: 'Shared models and landscapes', d: '1–3 days: shared vision, strategy, identity, complex problems.', personal: 'web' },
		{ k: 'system', l: 'Systems and connections', d: 'Follow-up workshop on relationships, scenarios and how the whole system responds to change.', personal: 'web' }
	];
	var GROUP = 12;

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
	function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

	function Calc(root) {
		this.root = root;
		this.base = (root.getAttribute('data-base') || '').replace(/\/$/, '');
		this.n = 12;
		this.type = 'core';
		this.personal = 'starter';
		this.spare = true;
		this.build();
		this.update();
	}

	Calc.prototype.build = function () {
		var c = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'stb');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Brick calculator');

		var form = el('div', 'stb__form');
		var nWrap = el('label', 'st-field');
		nWrap.appendChild(el('span', null, 'Number of participants'));
		this.nInput = el('input');
		this.nInput.type = 'number';
		this.nInput.min = '1';
		this.nInput.max = '1000';
		this.nInput.value = this.n;
		this.nInput.inputMode = 'numeric';
		nWrap.appendChild(this.nInput);

		var group = 'stb-type-' + Math.random().toString(36).slice(2, 7);
		var fs = el('fieldset', 'stb__types');
		fs.appendChild(el('legend', null, 'Type of session'));
		this.typeInputs = TYPES.map(function (t) {
			var lab = el('label', 'stb__type');
			var inp = el('input');
			inp.type = 'radio';
			inp.name = group;
			inp.value = t.k;
			inp.checked = t.k === c.type;
			var txt = el('span');
			txt.appendChild(el('strong', null, t.l));
			txt.appendChild(el('span', 'st-small', t.d));
			lab.appendChild(inp); lab.appendChild(txt);
			fs.appendChild(lab);
			inp.addEventListener('change', function () { c.type = t.k; c.personal = t.personal; c.update(); });
			return inp;
		});

		var pWrap = el('label', 'st-field');
		pWrap.appendChild(el('span', null, 'Personal kit for skills building'));
		this.pSel = el('select');
		this.pSel.appendChild(new Option('Window Exploration Bag (small, cheaper)', 'web'));
		this.pSel.appendChild(new Option('Starter Kit (more bricks, booklet)', 'starter'));
		pWrap.appendChild(this.pSel);

		var spare = el('label', 'st-check');
		this.spareInput = el('input');
		this.spareInput.type = 'checkbox';
		this.spareInput.checked = this.spare;
		spare.appendChild(this.spareInput);
		spare.appendChild(document.createTextNode('Add about 10% spare personal kits (late sign-ups, lost pieces)'));

		form.appendChild(nWrap); form.appendChild(fs); form.appendChild(pWrap); form.appendChild(spare);

		this.out = el('div', 'stb__out');
		this.out.setAttribute('aria-live', 'polite');
		var actions = el('div', 'st-row');
		this.copyBtn = btn('st-btn', 'Copy list');
		var printBtn = btn('st-btn', 'Print');
		actions.appendChild(this.copyBtn); actions.appendChild(printBtn);

		r.appendChild(form); r.appendChild(el('hr', 'st-divider')); r.appendChild(this.out); r.appendChild(actions);
		r.appendChild(el('p', 'st-small', 'Rules of thumb, not a guarantee. Kits sometimes change; check the kit pages for current contents and shops.'));

		this.nInput.addEventListener('input', function () { c.n = Math.max(0, Math.min(1000, parseInt(c.nInput.value, 10) || 0)); c.update(); });
		this.pSel.addEventListener('change', function () { c.personal = c.pSel.value; c.update(); });
		this.spareInput.addEventListener('change', function () { c.spare = c.spareInput.checked; c.update(); });
		this.copyBtn.addEventListener('click', function () { c.copy(); });
		printBtn.addEventListener('click', function () { window.print(); });
	};

	Calc.prototype.rows = function () {
		var n = this.n, rows = [], notes = [];
		if (n < 1) return { rows: rows, notes: notes };
		var personal = this.spare ? n + Math.max(1, Math.ceil(n * 0.1)) : n;
		var groups = Math.ceil(n / GROUP);

		if (this.personal === 'web') {
			var boxes = Math.ceil(personal / 100);
			rows.push({ kit: 'web', qty: plural(personal, 'bag', 'bags'), extra: plural(boxes, 'box', 'boxes') + ' of 100', why: 'One bag per participant for skills building' + (this.spare ? ', including spares' : '') + '.' });
			if (boxes * 100 - personal >= 30) notes.push('You will have ' + (boxes * 100 - personal) + ' bags left over — enough for future sessions, or as take-home gifts.');
		} else {
			rows.push({ kit: 'starter', qty: plural(personal, 'kit', 'kits'), extra: '', why: 'One per participant' + (this.spare ? ', including spares' : '') + '.' });
		}
		if (this.type === 'shared' || this.type === 'system') {
			rows.push({ kit: 'identity', qty: plural(groups, 'kit', 'kits'), extra: '', why: 'One per group of 10–12 people for shared models and landscapes.' });
		}
		if (this.type === 'system') {
			rows.push({ kit: 'connections', qty: plural(groups, 'kit', 'kits'), extra: '', why: 'One per group, together with the Identity and Landscape Kit.' });
		}
		if (this.type === 'core' && n > 8) {
			notes.push('With more than 8 people, plan more time for sharing — or split into tables that share in parallel.');
		}
		if ((this.type === 'shared' || this.type === 'system') && groups > 1) {
			notes.push(n + ' participants make ' + plural(groups, 'group', 'groups') + ' of up to ' + GROUP + '. Each group needs its own table, its own group kit and ideally its own facilitator.');
		}
		if (this.type === 'taster' && n > 30) {
			notes.push('For large tasters, work in tables of 6–8 and share at the tables rather than in plenary.');
		}
		if (this.type === 'shared' || this.type === 'system') {
			notes.push('Each group also needs a large free table for its shared model or landscape, next to the tables where people build.');
		}
		return { rows: rows, notes: notes };
	};

	Calc.prototype.update = function () {
		var c = this;
		this.typeInputs.forEach(function (i) { i.checked = i.value === c.type; });
		this.pSel.value = this.personal;
		var res = this.rows();
		this.out.innerHTML = '';
		if (!res.rows.length) {
			this.out.appendChild(el('p', 'st-small', 'Enter the number of participants.'));
			return;
		}
		this.out.appendChild(el('h3', null, 'You need'));
		var ul = el('ul', 'stb__list');
		res.rows.forEach(function (row) {
			var k = KITS[row.kit];
			var li = el('li', 'stb__item');
			var q = el('div', 'stb__qty');
			q.appendChild(el('strong', null, row.qty));
			if (row.extra) q.appendChild(el('span', 'st-small', row.extra));
			var d = el('div', 'stb__desc');
			var a = el('a', 'stb__kit', k.name);
			a.href = c.base + k.path;
			d.appendChild(a);
			d.appendChild(el('span', 'st-small', k.pieces + ' · art. ' + k.art));
			d.appendChild(el('span', 'stb__why', row.why));
			li.appendChild(q); li.appendChild(d);
			ul.appendChild(li);
		});
		this.out.appendChild(ul);
		var notes = el('ul', 'stb__notes');
		res.notes.forEach(function (t) { notes.appendChild(el('li', null, t)); });
		this.out.appendChild(notes);
		var alt = el('p', 'st-small');
		alt.appendChild(document.createTextNode('Kits out of stock? See '));
		var a1 = el('a', null, 'the Brown Bear River alternative');
		a1.href = c.base + '/bricks/lego-brown-bears-river/';
		var a2 = el('a', null, 'how to build your own set');
		a2.href = c.base + '/bricks/diy/';
		alt.appendChild(a1); alt.appendChild(document.createTextNode(' or ')); alt.appendChild(a2); alt.appendChild(document.createTextNode('.'));
		this.out.appendChild(alt);
		this.last = res;
	};

	Calc.prototype.copy = function () {
		var c = this, res = this.last;
		if (!res || !res.rows.length) return;
		var t = TYPES.filter(function (x) { return x.k === c.type; })[0];
		var lines = ['LEGO® SERIOUS PLAY® bricks for ' + this.n + ' participants — ' + t.l, ''];
		res.rows.forEach(function (r) {
			var k = KITS[r.kit];
			lines.push('- ' + r.qty + (r.extra ? ' (' + r.extra + ')' : '') + ' — ' + k.name + ' (art. ' + k.art + ')');
		});
		lines.push('');
		res.notes.forEach(function (n) { lines.push('* ' + n); });
		lines.push('', 'Calculated with the brick calculator on seriousplaypro.com');
		var text = lines.join('\n');
		var done = function (ok) { var o = c.copyBtn.textContent; c.copyBtn.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { c.copyBtn.textContent = o; }, 1400); };
		if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
		else {
			var ta = document.createElement('textarea');
			ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
			document.body.appendChild(ta); ta.select();
			try { document.execCommand('copy'); done(true); } catch (e) { done(false); }
			document.body.removeChild(ta);
		}
	};

	function init() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-bricks]'), function (r) {
			if (!r.__spp) r.__spp = new Calc(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
