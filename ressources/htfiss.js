(function () {
    'use strict';
    function poserStyles(r) {
        r.querySelectorAll('[data-st]').forEach(function (el) {
            el.getAttribute('data-st').split(';').forEach(function (d) {
                var i = d.indexOf(':');
                if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim());
            });
            el.removeAttribute('data-st');
        });
    }
    new MutationObserver(function () { poserStyles(document.documentElement); })
        .observe(document.documentElement, { childList: true, subtree: true });
    var API = 'https://api.nexus.skynium.fr';

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function coul(v) { return /^#[0-9A-Fa-f]{6}$/.test(String(v || '')) ? String(v) : '#1D0469'; }
    function icone(v, defaut) {
        var m = /^(?:(fa-solid|fa-regular|fa-brands) )?(fa-[a-z0-9-]{1,40})$/.exec(String(v || '').trim());
        return m ? (m[1] || 'fa-solid') + ' ' + m[2] : 'fa-solid ' + defaut;
    }
    function lienSur(u) { return /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? u : ''; }
    function $(id) { return document.getElementById(id); }

    function contraste(hex) {
        var h = hex.replace('#', '');
        var r = parseInt(h.slice(0, 2), 16), v = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
        return (r * 299 + v * 587 + b * 114) / 1000 > 150 ? '#1a1a1a' : '#ffffff';
    }
    function pale(hex) { return hex + '1f'; }
    function sombre(hex) { return contraste(hex) === '#ffffff' ? hex : '#1D0469'; }

    function etat(icon, texte) {
        $('ht-zone').innerHTML = '<div class="ht-etat"><i class="' + icon + '" aria-hidden="true"></i>' + esc(texte) + '</div>';
    }

    function liens(e, index, titre) {
        var tous = [];
        (e.liens.sortants || []).forEach(function (l) { tous.push(l); });
        (e.liens.entrants || []).forEach(function (l) { tous.push(l); });
        tous = tous.filter(function (l) { return index[l.vers]; });
        if (!tous.length) return '';
        return '<div class="liens"><div class="liens-t">' + esc(titre) + '</div>' + tous.map(function (l) {
            var c = sombre(coul(l.couleur));
            return '<div class="lien-l"><span class="lb" data-st="color:' + c + ';"><i class="' + icone(l.icone, 'fa-link') + '" aria-hidden="true"></i> ' +
                esc(l.label) + '</span><span>' + esc(index[l.vers].nom) +
                (l.note ? ' <span class="note">(' + esc(l.note) + ')</span>' : '') + '</span></div>';
        }).join('') + '</div>';
    }

    function noeud(e, enfantsDe, index) {
        var c = coul(e.couleur);
        var url = lienSur(e.url);
        var nom = url ? '<a href="' + esc(url) + '" rel="noopener">' + esc(e.nom) + '</a>' : esc(e.nom);
        var sous = enfantsDe[e.id] || [];
        var nbLiens = (e.liens.sortants || []).length + (e.liens.entrants || []).length;
        return '<li class="noeud"><div class="noeud-l">' +
            '<span class="pt" data-st="background:' + pale(c) + ';color:' + sombre(c) + ';"><i class="' + icone(e.icone, 'fa-circle') + '" aria-hidden="true"></i></span>' +
            '<div class="t"><span class="n">' + nom + '</span>' +
            '<span class="s">' + esc(e.nature_label) + (e.statut !== 'actif' ? ' · ' + esc(e.statut_label) : '') + '</span>' +
            (e.accroche ? '<div class="ac">' + esc(e.accroche) + '</div>' : '') +
            (nbLiens ? liens(e, index, 'Liens de ' + e.nom) : '') +
            '</div></div>' +
            (sous.length ? '<ul class="arbre">' + sous.map(function (s) { return noeud(s, enfantsDe, index); }).join('') + '</ul>' : '') +
            '</li>';
    }

    function compter(e, enfantsDe) {
        return (enfantsDe[e.id] || []).reduce(function (n, s) { return n + 1 + compter(s, enfantsDe); }, 0);
    }

    function carte(e, enfantsDe, index) {
        var c = coul(e.couleur);
        var url = lienSur(e.url);
        var sous = enfantsDe[e.id] || [];
        return '<article class="carte" data-st="border-top-color:' + c + ';">' +
            '<div class="carte-tete"><span class="ic" data-st="background:' + pale(c) + ';color:' + sombre(c) + ';"><i class="' + icone(e.icone, 'fa-cube') + '" aria-hidden="true"></i></span>' +
            '<div class="t"><h3>' + esc(e.nom) + '</h3><div class="meta">' +
            '<span class="badge" data-st="background:' + pale(c) + ';color:' + sombre(c) + ';">' + esc(e.nature_label) + '</span>' +
            '<span class="badge" data-st="background:' + pale(coul(e.statut_couleur)) + ';color:' + sombre(coul(e.statut_couleur)) + ';">' + esc(e.statut_label) + '</span>' +
            (sous.length ? '<span class="badge" data-st="background:#f3f1f8;color:#444;">' + compter(e, enfantsDe) + ' dessous</span>' : '') +
            '</div></div></div>' +
            (e.accroche ? '<p class="a">' + esc(e.accroche) + '</p>' : '') +
            (sous.length ? '<ul class="arbre">' + sous.map(function (s) { return noeud(s, enfantsDe, index); }).join('') + '</ul>' : '') +
            liens(e, index, 'Liens') +
            (url ? '<a class="lien-url" data-st="color:' + sombre(c) + ';" href="' + esc(url) + '" rel="noopener">' + esc(e.url_libelle || 'Voir le site') + ' <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>' : '') +
            '</article>';
    }

    function legende(d) {
        var employes = {};
        d.entites.forEach(function (e) { (e.liens.sortants || []).forEach(function (l) { employes[l.type] = true; }); });
        var types = (d.types_lien || []).filter(function (t) { return employes[t.code]; });
        if (!types.length) return '';
        return '<section class="legende"><h2>Ce que veulent dire les liens</h2>' +
            '<p>Les marques ne se rangent pas toutes sous la même branche, mais elles se servent les unes des autres.</p>' +
            '<div class="legende-grille">' + types.map(function (t) {
                var c = coul(t.couleur);
                return '<div class="legende-item"><span class="ic" data-st="background:' + pale(c) + ';color:' + sombre(c) + ';"><i class="' + icone(t.icone, 'fa-link') + '" aria-hidden="true"></i></span>' +
                    '<div><div class="n">' + esc(t.actif) + (t.actif !== t.passif ? ' · ' + esc(t.passif) : '') + '</div>' +
                    (t.description ? '<div class="d">' + esc(t.description) + '</div>' : '') + '</div></div>';
            }).join('') + '</div></section>';
    }

    function rendre(d) {
        if (d.titre) $('ht-titre').textContent = d.titre;
        $('ht-accroche').textContent = d.accroche || '';

        var index = {}, enfantsDe = {};
        d.entites.forEach(function (e) { index[e.id] = e; });
        d.entites.forEach(function (e) {
            if (e.parent_id && index[e.parent_id]) (enfantsDe[e.parent_id] = enfantsDe[e.parent_id] || []).push(e);
        });
        var racines = d.entites.filter(function (e) { return !e.parent_id || !index[e.parent_id]; });
        if (!racines.length) { etat('fa-regular fa-folder-open', 'La structure sera publiée bientôt.'); return; }

        var actifs = d.entites.filter(function (e) { return e.statut === 'actif'; }).length;
        $('ht-chiffres').innerHTML =
            '<span><strong>' + racines.length + '</strong> branches</span>' +
            '<span><strong>' + (d.entites.length - racines.length) + '</strong> marques, services et outils</span>' +
            '<span><strong>' + actifs + '</strong> en service</span>';

        var html = racines.map(function (b) {
            var c = coul(b.couleur), texte = contraste(c), url = lienSur(b.url);
            var directs = enfantsDe[b.id] || [];
            return '<section class="branche" aria-labelledby="br-' + esc(b.id) + '">' +
                '<div class="branche-tete" data-st="background:' + c + ';color:' + texte + ';">' +
                '<span class="ic"><i class="' + icone(b.icone, 'fa-code-branch') + '" aria-hidden="true"></i></span>' +
                '<div class="b"><h2 id="br-' + esc(b.id) + '" data-st="color:' + texte + ';">' + esc(b.nom) + '</h2>' +
                (b.accroche ? '<div class="a">' + esc(b.accroche) + '</div>' : '') +
                '<div class="compte">' + esc(b.statut_label) + ' · ' + compter(b, enfantsDe) + ' sous cette branche</div></div>' +
                (url ? '<a class="lien-site" data-st="color:' + texte + ';" href="' + esc(url) + '" rel="noopener">' + esc(b.url_libelle || 'Visiter') + '</a>' : '') +
                '</div>' +
                (directs.length
                    ? '<div class="colonnes">' + directs.map(function (e) { return carte(e, enfantsDe, index); }).join('') + '</div>'
                    : '<p class="vide">Rien de publié sous cette branche pour le moment.</p>') +
                liens(b, index, 'Liens de la branche') +
                '</section>';
        }).join('');

        html += legende(d);
        html += '<p class="ht-note">Cette page est construite depuis Skynium NEXUS.<br>Elle montre la structure telle qu’elle est enregistrée.</p>';
        $('ht-zone').innerHTML = html;
    }

    function charger() {
        fetch(API + '/htfiss/structure', { credentials: 'omit' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (d) {
                if (!d || !d.actif || !Array.isArray(d.entites)) {
                    $('ht-accroche').textContent = '';
                    etat('fa-regular fa-clock', 'Cette page sera bientôt disponible.');
                    return;
                }
                rendre(d);
            })
            .catch(function () {
                $('ht-accroche').textContent = '';
                etat('fa-solid fa-triangle-exclamation', 'Structure momentanément indisponible. Réessayez dans un instant.');
            });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', charger); else charger();
})();
