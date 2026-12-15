/*!
 * Model capture for LEGO® SERIOUS PLAY® facilitators — SeriousPlayPro Tools
 * MIT licence. Photos and notes stay on this device (IndexedDB) until you download them.
 * Usage: <div data-spp-capture></div> + ../common/store.js + this script + common.css + capture.css
 */
(function () {
	'use strict';

	var KEY = 'capture-v1';
	var TYPES = { individual: 'Individual model', shared: 'Shared model', landscape: 'Landscape', other: 'Other' };
	var S = window.SPPStore;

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
	function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }

	function Capture(root) {
		var C = this;
		this.root = root;
		this.data = { kind: 'spp-capture', v: 1, title: '', date: today(), models: [] };
		this.build();
		S.get(KEY).then(function (d) {
			if (d && d.models) { C.data = d; C.syncHead(); }
			C.render();
		});
	}

	Capture.prototype.save = function () {
		var C = this;
		clearTimeout(this.t);
		this.t = setTimeout(function () {
			S.set(KEY, C.data).then(function (ok) { C.status.textContent = ok ? 'Saved on this device' : 'Not saved — download before closing the page'; });
		}, 400);
	};

	Capture.prototype.build = function () {
		var C = this, r = this.root;
		r.innerHTML = '';
		r.classList.add('sptool', 'stc');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Model capture');

		var head = el('div', 'stc__head');
		function field(label, key, type) {
			var w = el('label', 'st-field');
			w.appendChild(el('span', null, label));
			var i = el('input');
			i.type = type;
			i.addEventListener('input', function () { C.data[key] = i.value; C.save(); });
			w.appendChild(i);
			C['in_' + key] = i;
			return w;
		}
		head.appendChild(field('Session', 'title', 'text'));
		head.appendChild(field('Date', 'date', 'date'));

		var add = el('div', 'st-row');
		var cam = el('label', 'st-btn st-btn--primary st-btn--big stc__file');
		cam.appendChild(document.createTextNode('Take or add photos'));
		var file = el('input');
		file.type = 'file';
		file.accept = 'image/*';
		file.multiple = true;
		file.setAttribute('capture', 'environment');
		file.className = 'st-sr';
		cam.appendChild(file);
		this.status = el('span', 'st-small stc__status', '');
		this.status.setAttribute('aria-live', 'polite');
		add.appendChild(cam); add.appendChild(this.status);
		this.addFile = file;

		this.grid = el('ol', 'stc__grid');

		var actions = el('div', 'st-row');
		var printB = btn('st-btn', 'Print or save as PDF');
		var htmlB = btn('st-btn', 'Download as web page');
		var jsonB = btn('st-btn', 'Download capture file');
		var clearB = btn('st-btn', 'Clear all');
		[printB, htmlB, jsonB, clearB].forEach(function (b) { actions.appendChild(b); });

		r.appendChild(head); r.appendChild(add); r.appendChild(this.grid); r.appendChild(actions);
		r.appendChild(el('p', 'st-small', 'Photograph the models, not the people — and ask the group before you take pictures. Photos and notes stay on this device until you download them. Use the capture file in the Session report tool.'));

		file.addEventListener('change', function () { C.addPhotos(file.files); file.value = ''; });
		printB.addEventListener('click', function () { if (!S.openDoc(C.html(true))) window.alert('Allow pop-ups for this site, or use “Download as web page”.'); });
		htmlB.addEventListener('click', function () { S.download(S.slug(C.data.title, 'models') + '-' + (C.data.date || today()) + '.html', C.html(), 'text/html'); });
		jsonB.addEventListener('click', function () { S.download(S.slug(C.data.title, 'models') + '-' + (C.data.date || today()) + '.spp-capture.json', JSON.stringify(C.data), 'application/json'); });
		clearB.addEventListener('click', function () {
			if (!C.data.models.length || !window.confirm('Remove all photos and notes from this device? Download them first if you need them.')) return;
			C.data = { kind: 'spp-capture', v: 1, title: '', date: today(), models: [] };
			C.syncHead(); C.save(); C.render();
		});
	};

	Capture.prototype.syncHead = function () {
		this.in_title.value = this.data.title || '';
		this.in_date.value = this.data.date || '';
	};

	Capture.prototype.addPhotos = function (files) {
		var C = this, list = Array.prototype.slice.call(files || []);
		if (!list.length) return;
		this.status.textContent = 'Adding ' + list.length + (list.length === 1 ? ' photo…' : ' photos…');
		list.reduce(function (p, f) {
			return p.then(function () {
				return S.photo(f, 1600).then(function (img) {
					C.data.models.push({ id: uid(), img: img, who: '', title: '', story: '', type: 'individual' });
				}, function () { /* skip files that are not images */ });
			});
		}, Promise.resolve()).then(function () {
			C.save(); C.render();
			var items = C.grid.querySelectorAll('.stc__titlein');
			if (items.length) items[items.length - 1].focus();
		});
	};

	Capture.prototype.render = function () {
		var C = this, ms = this.data.models;
		this.grid.innerHTML = '';
		if (!ms.length) {
			this.grid.appendChild(el('li', 'stc__empty', 'No models yet. Take a photo of each model as it is shared, then add a few words of its story.'));
			return;
		}
		ms.forEach(function (m, i) {
			var li = el('li', 'stc__card');
			var img = el('img', 'stc__img');
			img.src = m.img;
			img.alt = m.title || ('Model ' + (i + 1));
			var body = el('div', 'stc__body');
			function input(key, label, ph, cls, area) {
				var w = el('label', 'st-field ' + (cls || ''));
				w.appendChild(el('span', 'st-small', label));
				var x = el(area ? 'textarea' : 'input', cls ? cls + 'in' : '');
				if (!area) x.type = 'text';
				else x.rows = 3;
				x.value = m[key] || '';
				x.placeholder = ph;
				x.addEventListener('input', function () { m[key] = x.value; if (key === 'title') img.alt = x.value; C.save(); });
				w.appendChild(x);
				return w;
			}
			body.appendChild(input('title', (i + 1) + '. What the model shows', 'e.g. “The bridge we keep rebuilding”', 'stc__title'));
			body.appendChild(input('story', 'Key points of the story', 'In the builder’s own words…', 'stc__story', true));
			var row = el('div', 'stc__row');
			row.appendChild(input('who', 'Built by (optional)', 'Name, team or table', 'stc__who'));
			var tw = el('label', 'st-field');
			tw.appendChild(el('span', 'st-small', 'Type'));
			var sel = el('select');
			Object.keys(TYPES).forEach(function (k) { sel.appendChild(new Option(TYPES[k], k)); });
			sel.value = m.type || 'individual';
			sel.addEventListener('change', function () { m.type = sel.value; C.save(); });
			tw.appendChild(sel);
			row.appendChild(tw);
			body.appendChild(row);
			var ctl = el('div', 'st-row');
			var up = btn('st-btn st-btn--small', '↑', 'Move model up');
			var down = btn('st-btn st-btn--small', '↓', 'Move model down');
			var del = btn('st-btn st-btn--small', 'Remove', 'Remove this model');
			up.disabled = i === 0;
			down.disabled = i === ms.length - 1;
			up.addEventListener('click', function () { ms.splice(i - 1, 0, ms.splice(i, 1)[0]); C.save(); C.render(); });
			down.addEventListener('click', function () { ms.splice(i + 1, 0, ms.splice(i, 1)[0]); C.save(); C.render(); });
			del.addEventListener('click', function () { if (window.confirm('Remove this model?')) { ms.splice(i, 1); C.save(); C.render(); } });
			ctl.appendChild(up); ctl.appendChild(down); ctl.appendChild(del);
			body.appendChild(ctl);
			li.appendChild(img); li.appendChild(body);
			C.grid.appendChild(li);
		});
	};

	Capture.prototype.html = function (forPrint) {
		var d = this.data, e = S.esc;
		var cards = d.models.map(function (m, i) {
			return '<figure><img src="' + m.img + '" alt="' + e(m.title || 'Model ' + (i + 1)) + '"><figcaption><strong>' + (i + 1) + '. ' + e(m.title || 'Model') + '</strong>' +
				'<span class="meta">' + e([TYPES[m.type] || '', m.who].filter(Boolean).join(' · ')) + '</span>' +
				(m.story ? '<span>' + e(m.story).replace(/\n/g, '<br>') + '</span>' : '') + '</figcaption></figure>';
		}).join('');
		return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + e(d.title || 'Models') + '</title>' +
			'<style>body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#14171a;max-width:1000px;margin:0 auto;padding:24px}h1{margin:0 0 4px}p.sub{color:#5f6368;margin:0 0 20px}' +
			'.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:18px}figure{margin:0;break-inside:avoid;border:1px solid #d9dce1;border-radius:6px;overflow:hidden}' +
			'img{display:block;width:100%;height:auto}figcaption{display:grid;gap:4px;padding:10px 12px;font-size:14px;line-height:1.4}.meta{color:#5f6368;font-size:12px}' +
			'footer{margin-top:24px;color:#5f6368;font-size:12px}@media print{body{padding:0}.grid{grid-template-columns:1fr 1fr}}</style></head><body>' +
			'<h1>' + e(d.title || 'Models from the session') + '</h1><p class="sub">' + e(d.date || '') + ' · ' + d.models.length + ' models</p><div class="grid">' + cards + '</div>' +
			'<footer>Made with the model capture tool on seriousplaypro.com. LEGO and SERIOUS PLAY are trademarks of the LEGO Group.</footer>' +
			(forPrint ? '<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>' : '') + '</body></html>';
	};

	function init() {
		if (!S) return;
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-capture]'), function (r) {
			if (!r.__spp) r.__spp = new Capture(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
