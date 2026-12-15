/*!
 * "Is LEGO® SERIOUS PLAY® right for this?" — fit check — SeriousPlayPro Tools
 * MIT licence. Nothing is stored or sent; answers live only on this page.
 * Usage: <div data-spp-fit data-base="https://seriousplaypro.com"></div> + this script + common.css + fit.css
 */
(function () {
	'use strict';

	var Q = [
		{ q: 'Is the question open — something without a single right answer that someone already knows?', no: 'If the answer is already known or decided, share it directly. Building works best when people need to explore and discover together.', part: 'Sharpen the question until it is genuinely open — “How do we…?” or “What does … look like?” rather than “Should we do X?”.' },
		{ q: 'Do you need everyone’s view — not only the people who usually speak first?', no: 'If a few experts can settle it, a normal meeting may be faster.', part: 'Be clear why each person is in the room; that makes the case for everyone building.' },
		{ q: 'Is there real room to act on what comes out?', no: 'Without room to act, participants will notice quickly — and trust drops. Settle with the sponsor first what is open for discussion.', part: 'Agree with the sponsor beforehand what can change and what cannot, and say it at the start.' },
		{ q: 'Will the people who decide take part, or commit to the outcome?', no: 'Invite the decision-makers to build too, or agree how they will receive and respond to the results.', part: 'Plan a short hand-over to decision-makers at the end, with the models still on the table.' },
		{ q: 'Are participants open to the method — or at least willing to try it?', no: 'Explain the purpose and the method in the invitation; a short taster can win sceptics over. Never force anyone to build.', part: 'Start with quick skills building so people experience it before the real questions.' },
		{ q: 'Is it safe enough in this group to speak openly?', no: 'Deep conflicts or a hidden agenda need other work first — mediation, one-to-one talks. The method can surface things the group is not ready to handle.', part: 'Agree simple ground rules, keep the first questions light, and think about who should (not) be in the room.' },
		{ q: 'Can you give it enough time?', no: 'Real work needs time: at least two to three hours for individual models, a day or more for shared models and landscapes. A 30-minute slot is only a taste.', part: 'Reduce the ambition to what fits — e.g. individual models and sharing only — rather than rushing the shared model.' },
		{ q: 'Is the group a workable size for the facilitators you have?', no: 'Plan one facilitator per group of about 10–12 people, or split the work into parallel tables.', part: 'Use tables of 4–6 for sharing, and a co-facilitator if you can.' },
		{ q: 'Do you have a trained facilitator — and the bricks?', no: 'Find a trained facilitator in the marketplace, or plan your own training first. For bricks, see the brick calculator.', part: 'Practise the questions with colleagues first, and check the bricks a week before.' }
	];
	var OPTS = [{ v: 2, l: 'Yes' }, { v: 1, l: 'Partly' }, { v: 0, l: 'No' }];

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text != null) e.textContent = text;
		return e;
	}

	function Fit(root) {
		this.root = root;
		this.base = (root.getAttribute('data-base') || '').replace(/\/$/, '');
		this.ans = Q.map(function () { return null; });
		this.build();
		this.update();
	}

	Fit.prototype.build = function () {
		var F = this, r = this.root, name = 'stf' + Math.random().toString(36).slice(2, 7);
		r.innerHTML = '';
		r.classList.add('sptool', 'stf');
		r.setAttribute('role', 'region');
		r.setAttribute('aria-label', 'Fit check');
		var list = el('ul', 'stf__list');
		Q.forEach(function (q, i) {
			var li = el('li', 'stf__item');
			var fs = el('fieldset');
			fs.appendChild(el('legend', 'stf__q', (i + 1) + '. ' + q.q));
			var row = el('div', 'stf__opts');
			OPTS.forEach(function (o) {
				var lab = el('label', 'stf__opt');
				var inp = el('input');
				inp.type = 'radio';
				inp.name = name + i;
				inp.value = o.v;
				inp.addEventListener('change', function () { F.ans[i] = o.v; F.update(); });
				lab.appendChild(inp);
				lab.appendChild(el('span', null, o.l));
				row.appendChild(lab);
			});
			fs.appendChild(row);
			li.appendChild(fs);
			list.appendChild(li);
		});
		this.result = el('div', 'stf__result');
		this.result.setAttribute('aria-live', 'polite');
		var reset = el('button', 'st-btn stf__reset', 'Start again');
		reset.type = 'button';
		reset.addEventListener('click', function () {
			F.ans = Q.map(function () { return null; });
			Array.prototype.forEach.call(r.querySelectorAll('input'), function (i) { i.checked = false; });
			F.update();
			r.scrollIntoView({ behavior: 'smooth' });
		});
		r.appendChild(list); r.appendChild(this.result); r.appendChild(reset);
	};

	Fit.prototype.update = function () {
		var F = this, done = this.ans.filter(function (a) { return a !== null; }).length;
		this.result.innerHTML = '';
		if (done < Q.length) {
			this.result.appendChild(el('p', 'st-small', done + ' of ' + Q.length + ' answered. The result appears when all questions are answered.'));
			return;
		}
		var score = this.ans.reduce(function (s, a) { return s + a; }, 0), max = Q.length * 2;
		var blockers = [];
		[2, 5].forEach(function (i) { if (F.ans[i] === 0) blockers.push(i); }); // no room to act / not safe
		var level, head, text;
		if (blockers.length) {
			level = 'no'; head = 'Not yet — fix this first';
			text = 'One of the basics is missing. Without it, the session can do more harm than good, however well it is run.';
		} else if (score >= 15) {
			level = 'yes'; head = 'A good fit';
			text = 'The conditions are right for LEGO® SERIOUS PLAY®. Check the points below, plan the session and choose your build questions.';
		} else if (score >= 10) {
			level = 'maybe'; head = 'Possible — with some preparation';
			text = 'The method can work here if you deal with the points below before the session.';
		} else {
			level = 'no'; head = 'Probably not the right tool right now';
			text = 'Several conditions are missing. Another format may serve this question better — or use a short taster to prepare the ground.';
		}
		var card = el('div', 'stf__card stf__card--' + level);
		card.appendChild(el('p', 'st-label', 'Result · ' + score + ' / ' + max));
		card.appendChild(el('h3', null, head));
		card.appendChild(el('p', null, text));
		this.result.appendChild(card);

		var tips = [];
		this.ans.forEach(function (a, i) {
			if (a === 0) tips.push({ q: Q[i].q, t: Q[i].no, no: true });
			else if (a === 1) tips.push({ q: Q[i].q, t: Q[i].part, no: false });
		});
		tips.sort(function (a, b) { return (b.no ? 1 : 0) - (a.no ? 1 : 0); });
		if (tips.length) {
			this.result.appendChild(el('h3', 'stf__tipshead', 'Points to work on'));
			var ul = el('ul', 'stf__tips');
			tips.forEach(function (t) {
				var li = el('li', t.no ? 'is-no' : 'is-part');
				li.appendChild(el('strong', null, t.q));
				li.appendChild(el('span', null, t.t));
				ul.appendChild(li);
			});
			this.result.appendChild(ul);
		}
		var next = el('p', 'st-small');
		next.appendChild(document.createTextNode('Next: '));
		[['plan the session', '/facilitators/tools/workshop-planner/'], ['pick build questions', '/facilitators/tools/question-bank/'], ['find a facilitator', '/for-companies/find-lego-serious-play-facilitators/']].forEach(function (x, i) {
			if (i) next.appendChild(document.createTextNode(' · '));
			var a = el('a', null, x[0]);
			a.href = F.base + x[1];
			next.appendChild(a);
		});
		this.result.appendChild(next);
	};

	function init() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-spp-fit]'), function (r) {
			if (!r.__spp) r.__spp = new Fit(r);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
