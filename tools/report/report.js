/*!
 * Session report for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. Everything stays on this device (IndexedDB) until you print or download it.
 * Usage: <div data-spp-report></div> + ../common/store.js + this script + common.css + report.css
 */
(function () {
	'use strict';

	var KEY = 'report-v1';
	var S = window.SPPStore;
	var TYPES = { individual: 'Individual model', shared: 'Shared model', landscape: 'Landscape', other: 'Other' };
	var TEXT = [
		{ k: 'purpose', l: 'Purpose of the session', ph: 'Why we met and what we wanted to achieve.', rows: 3 },
		{ k: 'questions', l: 'Build questions', ph: 'One per line.', rows: 3, list: true },
		{ k: 'insights', l: 'Key insights', ph: 'One per line — in the participants’ words where possible.', rows: 5, list: true },
		{ k: 'principles', l: 'Guiding principles or agreements', ph: 'One per line (optional).', rows: 3, list: true },
		{ k: 'notes', l: 'Next steps and other notes', ph: 'Follow-up session, open questions, thanks…', rows: 3 }
	];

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
	function uid() { return Math.random().toString(36).slice(2, 9); }
	function lines(s) { return String(s || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
	function blank() {
		return { kind: 'spp-report', v: 1, title: '', date: '', org: '', facilitators: '', participants: '', purpose: '', questions: '', insights: '', principles: '', notes: '', actions: [{ id: uid(), what: '', who: '', when: '' }], models: [], photos: true };
	}
	function fileInput(text, accept, multiple, cls) {
		var lab = el('label', 'st-btn ' + (cls || ''));
		lab.style.position = 'relative';
		lab.style.overflow = 'hidden';
		lab.appendChild(document.createTextNode(text));
		var f = el('input');
		f.type = 'file';
		f.accept = accept;
		f.multiple = !!multiple;
		f.className = 'st-sr';
		lab.appendChild(f);
		return { label: lab, input: f };
	}

	function Report(root) {
		var R = this;
		this.root = root;
		this.d = blank();
		this.build();
		S.get(KEY).then(function (d) {
			if (d && d.kind === 'spp-report') R.d = d;
			R.fill();
		});
	}

	Report.prototype.save = function () {
		var R = this;
		clearTimeout(this.t);
		this.t = setTimeout(function () {
			S.set(KEY, R.d).then(function (ok) { R.status.textContent = ok ? 'Saved on this device' : 'Not saved — download before closing the page'; });
		}, 400);
	};

	Report.prototype.build = function () {
		var R = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'str');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Session report');
		this.inputs = {};

		var head = el('div', 'str__head');
		[['title', 'Session title', 'text', 'str__wide'], ['date', 'Date', 'date'], ['org', 'Organisation or team', 'text'], ['facilitators', 'Facilitator(s)', 'text'], ['participants', 'Participants', 'text']].forEach(function (f) {
			var w = el('label', 'st-field ' + (f[3] || ''));
			w.appendChild(el('span', null, f[1]));
			var i = el('input');
			i.type = f[2];
			if (f[0] === 'participants') i.placeholder = 'e.g. 12, leadership team';
			i.addEventListener('input', function () { R.d[f[0]] = i.value; R.save(); });
			w.appendChild(i);
			R.inputs[f[0]] = i;
			head.appendChild(w);
		});
		r.appendChild(head);

		TEXT.forEach(function (f) {
			var w = el('label', 'st-field');
			w.appendChild(el('span', null, f.l));
			var t = el('textarea');
			t.rows = f.rows;
			t.placeholder = f.ph;
			t.addEventListener('input', function () { R.d[f.k] = t.value; R.save(); });
			w.appendChild(t);
			R.inputs[f.k] = t;
			r.appendChild(w);
			if (f.k === 'principles') {
				r.appendChild(R.buildActions());
			}
		});

		// Models
		var mWrap = el('div', 'str__models');
		mWrap.appendChild(el('span', 'str__lab', 'Models'));
		var mRow = el('div', 'st-row');
		var cap = fileInput('Add models from a capture file', '.json,application/json', false, 'st-btn--primary');
		var ph = fileInput('Add photos', 'image/*', true);
		var inc = el('label', 'st-check');
		this.incPhotos = el('input');
		this.incPhotos.type = 'checkbox';
		this.incPhotos.addEventListener('change', function () { R.d.photos = R.incPhotos.checked; R.save(); });
		inc.appendChild(this.incPhotos);
		inc.appendChild(document.createTextNode('Include photos in the report'));
		mRow.appendChild(cap.label); mRow.appendChild(ph.label); mRow.appendChild(inc);
		this.mList = el('ol', 'str__mlist');
		mWrap.appendChild(mRow); mWrap.appendChild(this.mList);
		r.appendChild(mWrap);

		cap.input.addEventListener('change', function () {
			var f = cap.input.files[0];
			if (!f) return;
			var rd = new FileReader();
			rd.onload = function () {
				try {
					var d = JSON.parse(rd.result);
					if (!d || d.kind !== 'spp-capture' || !Array.isArray(d.models)) throw new Error();
					d.models.forEach(function (m) {
						if (typeof m.img === 'string' && m.img.indexOf('data:image/') === 0) R.d.models.push({ id: uid(), img: m.img, title: String(m.title || ''), story: String(m.story || ''), who: String(m.who || ''), type: TYPES[m.type] ? m.type : 'other' });
					});
					if (!R.d.title && d.title) { R.d.title = String(d.title); R.inputs.title.value = R.d.title; }
					if (!R.d.date && d.date) { R.d.date = String(d.date); R.inputs.date.value = R.d.date; }
					R.save(); R.renderModels();
				} catch (e) { window.alert('This is not a capture file from the Model capture tool.'); }
				cap.input.value = '';
			};
			rd.readAsText(f);
		});
		ph.input.addEventListener('change', function () {
			Array.prototype.slice.call(ph.input.files).reduce(function (p, f) {
				return p.then(function () { return S.photo(f, 1600).then(function (img) { R.d.models.push({ id: uid(), img: img, title: '', story: '', who: '', type: 'individual' }); }, function () {}); });
			}, Promise.resolve()).then(function () { R.save(); R.renderModels(); });
			ph.input.value = '';
		});

		// Output
		var out = el('div', 'st-row');
		var printB = btn('st-btn st-btn--primary st-btn--big', 'Print or save as PDF');
		var htmlB = btn('st-btn', 'Download as web page');
		this.copyB = btn('st-btn', 'Copy as text');
		var saveB = btn('st-btn', 'Download report data');
		var open = fileInput('Open report data', '.json,application/json');
		var newB = btn('st-btn', 'New report');
		[printB, htmlB, this.copyB, saveB, open.label, newB].forEach(function (b) { out.appendChild(b); });
		this.status = el('p', 'st-small');
		this.status.setAttribute('aria-live', 'polite');
		r.appendChild(el('hr', 'st-divider'));
		r.appendChild(out);
		r.appendChild(this.status);
		r.appendChild(el('p', 'st-small', 'Everything stays on this device until you print or download it. Check with the group what may go into a report before you send it on.'));

		printB.addEventListener('click', function () { if (!S.openDoc(R.html(true))) window.alert('Allow pop-ups for this site, or use “Download as web page”.'); });
		htmlB.addEventListener('click', function () { S.download(S.slug(R.d.title, 'session-report') + (R.d.date ? '-' + R.d.date : '') + '.html', R.html(false), 'text/html'); });
		this.copyB.addEventListener('click', function () { R.copy(); });
		saveB.addEventListener('click', function () { S.download(S.slug(R.d.title, 'session-report') + '.spp-report.json', JSON.stringify(R.d), 'application/json'); });
		open.input.addEventListener('change', function () {
			var f = open.input.files[0];
			if (!f) return;
			var rd = new FileReader();
			rd.onload = function () {
				try {
					var d = JSON.parse(rd.result);
					if (!d || d.kind !== 'spp-report') throw new Error();
					R.d = Object.assign(blank(), d);
					R.save(); R.fill();
				} catch (e) { window.alert('This is not a report data file.'); }
				open.input.value = '';
			};
			rd.readAsText(f);
		});
		newB.addEventListener('click', function () {
			if (!window.confirm('Start a new, empty report? Download the current one first if you need it.')) return;
			R.d = blank(); R.save(); R.fill();
		});
	};

	Report.prototype.buildActions = function () {
		var R = this, w = el('div', 'str__actions');
		w.appendChild(el('span', 'str__lab', 'Agreed actions'));
		this.aList = el('div', 'str__alist');
		var add = btn('st-btn st-btn--small', '+ Add action');
		add.addEventListener('click', function () { R.d.actions.push({ id: uid(), what: '', who: '', when: '' }); R.save(); R.renderActions(); var x = R.aList.querySelectorAll('.str__what'); x[x.length - 1].focus(); });
		w.appendChild(this.aList); w.appendChild(add);
		return w;
	};

	Report.prototype.renderActions = function () {
		var R = this;
		this.aList.innerHTML = '';
		this.d.actions.forEach(function (a, i) {
			var row = el('div', 'str__arow');
			[['what', 'What', 'str__what'], ['who', 'Who', ''], ['when', 'By when', '']].forEach(function (f) {
				var x = el('input', f[2]);
				x.type = 'text';
				x.placeholder = f[1];
				x.setAttribute('aria-label', 'Action ' + (i + 1) + ': ' + f[1]);
				x.value = a[f[0]] || '';
				x.addEventListener('input', function () { a[f[0]] = x.value; R.save(); });
				row.appendChild(x);
			});
			var del = btn('st-btn st-btn--small', '×', 'Remove action ' + (i + 1));
			del.addEventListener('click', function () { R.d.actions.splice(i, 1); R.save(); R.renderActions(); });
			row.appendChild(del);
			R.aList.appendChild(row);
		});
	};

	Report.prototype.renderModels = function () {
		var R = this, ms = this.d.models;
		this.mList.innerHTML = '';
		ms.forEach(function (m, i) {
			var li = el('li', 'str__model');
			var img = el('img');
			img.src = m.img;
			img.alt = m.title || 'Model ' + (i + 1);
			var t = el('input');
			t.type = 'text';
			t.value = m.title;
			t.placeholder = 'What the model shows';
			t.setAttribute('aria-label', 'Model ' + (i + 1) + ' title');
			t.addEventListener('input', function () { m.title = t.value; R.save(); });
			var s = el('textarea');
			s.rows = 2;
			s.value = m.story;
			s.placeholder = 'Key points of the story';
			s.setAttribute('aria-label', 'Model ' + (i + 1) + ' story');
			s.addEventListener('input', function () { m.story = s.value; R.save(); });
			var del = btn('st-btn st-btn--small', 'Remove', 'Remove model ' + (i + 1));
			del.addEventListener('click', function () { ms.splice(i, 1); R.save(); R.renderModels(); });
			var body = el('div', 'str__mbody');
			body.appendChild(t); body.appendChild(s); body.appendChild(del);
			li.appendChild(img); li.appendChild(body);
			R.mList.appendChild(li);
		});
	};

	Report.prototype.fill = function () {
		var R = this;
		Object.keys(this.inputs).forEach(function (k) { R.inputs[k].value = R.d[k] || ''; });
		this.incPhotos.checked = this.d.photos !== false;
		if (!this.d.actions || !this.d.actions.length) this.d.actions = [{ id: uid(), what: '', who: '', when: '' }];
		this.renderActions();
		this.renderModels();
	};

	Report.prototype.html = function (forPrint) {
		var d = this.d, e = S.esc;
		var meta = [d.date, d.org, d.participants ? 'Participants: ' + d.participants : '', d.facilitators ? 'Facilitation: ' + d.facilitators : ''].filter(Boolean).map(e).join(' · ');
		function list(s, tag) { var l = lines(s); return l.length ? '<' + tag + '>' + l.map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</' + tag + '>' : ''; }
		function sec(title, body) { return body ? '<section><h2>' + title + '</h2>' + body + '</section>' : ''; }
		var acts = d.actions.filter(function (a) { return a.what || a.who || a.when; });
		var actsHtml = acts.length ? '<table><thead><tr><th>Action</th><th>Who</th><th>By when</th></tr></thead><tbody>' + acts.map(function (a) { return '<tr><td>' + e(a.what) + '</td><td>' + e(a.who) + '</td><td>' + e(a.when) + '</td></tr>'; }).join('') + '</tbody></table>' : '';
		var models = d.models.length ? '<div class="models">' + d.models.map(function (m, i) {
			return '<figure>' + (d.photos !== false ? '<img src="' + m.img + '" alt="' + e(m.title || 'Model ' + (i + 1)) + '">' : '') + '<figcaption><strong>' + e(m.title || 'Model ' + (i + 1)) + '</strong>' + (m.story ? '<span>' + e(m.story).replace(/\n/g, '<br>') + '</span>' : '') + '</figcaption></figure>';
		}).join('') + '</div>' : '';
		return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + e(d.title || 'Session report') + '</title><style>' +
			'body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#14171a;max-width:860px;margin:0 auto;padding:32px 24px;line-height:1.5}' +
			'h1{font-size:28px;margin:0 0 6px}.meta{color:#5f6368;margin:0 0 24px}h2{font-size:17px;margin:28px 0 8px;padding-bottom:4px;border-bottom:2px solid #14171a}' +
			'ul,ol{padding-left:22px}li{margin:4px 0}table{border-collapse:collapse;width:100%}th,td{text-align:left;border-bottom:1px solid #d9dce1;padding:6px 8px;vertical-align:top}th{font-size:13px;color:#5f6368}' +
			'.models{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}figure{margin:0;break-inside:avoid;border:1px solid #d9dce1;border-radius:6px;overflow:hidden}' +
			'figure img{display:block;width:100%;height:auto}figcaption{display:grid;gap:4px;padding:8px 10px;font-size:14px}footer{margin-top:32px;color:#5f6368;font-size:12px}' +
			'@media print{body{padding:0}section{break-inside:auto}h2{break-after:avoid}.models{grid-template-columns:1fr 1fr}}</style></head><body>' +
			'<h1>' + e(d.title || 'Session report') + '</h1>' + (meta ? '<p class="meta">' + meta + '</p>' : '') +
			sec('Purpose', d.purpose ? '<p>' + e(d.purpose).replace(/\n/g, '<br>') + '</p>' : '') +
			sec('Build questions', list(d.questions, 'ol')) +
			sec('Models', models) +
			sec('Key insights', list(d.insights, 'ul')) +
			sec('Guiding principles and agreements', list(d.principles, 'ul')) +
			sec('Agreed actions', actsHtml) +
			sec('Next steps and notes', d.notes ? '<p>' + e(d.notes).replace(/\n/g, '<br>') + '</p>' : '') +
			'<footer>LEGO® SERIOUS PLAY® session report. Made with the session report tool on seriousplaypro.com. LEGO and SERIOUS PLAY are trademarks of the LEGO Group.</footer>' +
			(forPrint ? '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>' : '') +
			'</body></html>';
	};

	Report.prototype.text = function () {
		var d = this.d, out = [d.title || 'Session report'];
		var meta = [d.date, d.org, d.participants ? 'Participants: ' + d.participants : '', d.facilitators ? 'Facilitation: ' + d.facilitators : ''].filter(Boolean).join(' · ');
		if (meta) out.push(meta);
		function sec(t, body) { if (body) out.push('', t.toUpperCase(), body); }
		sec('Purpose', d.purpose);
		sec('Build questions', lines(d.questions).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'));
		sec('Models', d.models.map(function (m, i) { return (i + 1) + '. ' + (m.title || 'Model') + (m.story ? ' — ' + m.story.replace(/\n/g, ' ') : ''); }).join('\n'));
		sec('Key insights', lines(d.insights).map(function (x) { return '- ' + x; }).join('\n'));
		sec('Guiding principles and agreements', lines(d.principles).map(function (x) { return '- ' + x; }).join('\n'));
		sec('Agreed actions', d.actions.filter(function (a) { return a.what; }).map(function (a) { return '- ' + a.what + (a.who ? ' (' + a.who + ')' : '') + (a.when ? ' — by ' + a.when : ''); }).join('\n'));
		sec('Next steps and notes', d.notes);
		return out.join('\n');
	};

	Report.prototype.copy = function () {
		var R = this, text = this.text();
		function done(ok) { var o = R.copyB.textContent; R.copyB.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(function () { R.copyB.textContent = o; }, 1400); }
		if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
		else { var ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(true); } catch (e) { done(false); } ta.remove(); }
	};

	function init() {
		if (!S) return;
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-report]'), function (r) {
			if (!r.__spp) r.__spp = new Report(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
