(function () {
    'use strict';
    var API = 'https://api.nexus.skynium.fr/public/tickets';

    function $(id) { return document.getElementById(id); }
    function val(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
    function moyen() { var c = document.querySelector('input[name="moyenCom"]:checked'); return c ? c.value : 'email'; }

    function majCoordonnees() {
        var label = $('coordonneesLabel'), input = $('coordonneesValue');
        if (moyen() === 'email') {
            label.textContent = 'Votre e-mail *';
            input.placeholder = 'exemple@domaine.com';
            input.type = 'email';
            input.autocomplete = 'email';
        } else {
            label.textContent = 'Votre numéro de téléphone *';
            input.placeholder = '06 12 34 56 78';
            input.type = 'tel';
            input.autocomplete = 'tel';
        }
    }

    function etat(type, texte) {
        var z = $('formStatus');
        z.textContent = texte;
        z.className = 'status-message ' + type;
        z.setAttribute('role', type === 'error' ? 'alert' : 'status');
    }

    function envoyer(ev) {
        ev.preventDefault();
        var f = ev.target, btn = $('submitBtn');
        var jon = $('contactJon').checked, luc = $('contactLuc').checked;
        if (!jon && !luc) { etat('error', 'Choisissez au moins une personne à contacter (Jonathan ou Lucille).'); return; }
        var prenom = val('prenom'), coord = val('coordonneesValue'), m = moyen();
        if (m === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(coord)) { $('coordonneesValue').focus(); etat('error', 'Cette adresse e-mail semble incomplète.'); return; }
        if (m !== 'email' && coord.replace(/\D/g, '').length < 9) { $('coordonneesValue').focus(); etat('error', 'Ce numéro de téléphone semble incomplet.'); return; }
        var pour = [jon ? 'Jonathan' : null, luc ? 'Lucille' : null].filter(Boolean).join(' et ');
        var moyens = { email: 'E-mail', sms: 'SMS', telephone: 'Téléphone' };
        var lignes = [
            'Prise de contact (formulaire groupe-skynium.com)',
            'Prénom : ' + prenom,
            'Entreprise : ' + (val('entreprise') || 'non indiquée'),
            'Raison : ' + val('raison'),
            'Pour : ' + pour,
            'Répondre par : ' + (moyens[m] || m) + ' (' + coord + ')',
            '',
            val('message')
        ];
        btn.disabled = true; btn.textContent = 'Envoi en cours...';
        fetch(API, {
            method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                title: ('Prise de contact : ' + prenom + ' (' + pour + ')').slice(0, 200),
                description: lignes.join('\n').slice(0, 5000),
                type: 'contact_groupe',
                email: m === 'email' ? coord : undefined,
                website: val('website')
            })
        }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
                if (!r.ok) throw new Error(j.error || 'Envoi impossible pour le moment. Réessayez, ou écrivez à contact@skynium.fr.');
                f.reset(); majCoordonnees();
                etat('success', 'Merci, votre message est bien arrivé ! Nous vous répondons rapidement' + (j.ticket_id ? ' (numéro de suivi : ' + j.ticket_id + ').' : '.'));
            });
        }).catch(function (e) {
            etat('error', e.message === 'Failed to fetch' ? 'Envoi impossible (connexion ?). Réessayez, ou écrivez à contact@skynium.fr.' : e.message);
        }).then(function () { btn.disabled = false; btn.textContent = 'Envoyer la demande'; });
    }

    function demarrer() {
        Array.prototype.forEach.call(document.querySelectorAll('input[name="moyenCom"]'), function (r) { r.addEventListener('change', majCoordonnees); });
        $('contactForm').addEventListener('submit', envoyer);
        majCoordonnees();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
