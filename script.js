document.addEventListener('DOMContentLoaded', function(){

  // Sélection des éléments HTML
  var selectDuree = document.getElementById('duration');
  var boutonDemarrer = document.getElementById('btn-start');
  var affichageTemps = document.getElementById('time-left');
  var zoneTexte = document.getElementById('words-display');
  var champSaisie = document.getElementById('text-input');
  var blocResultats = document.getElementById('results');
  var spanMotsCorrects = document.getElementById('correct-words');
  var spanWpm = document.getElementById('wpm');
  var champPseudo = document.getElementById('pseudo');
  var boutonEnregistrer = document.getElementById('btn-save');

  // Scores
  var boutonScores = document.getElementById('btn-scores');
  var fenetreScores = document.getElementById('modal-scores');
  var fermerScores = document.getElementById('modal-close');
  var selectPeriode = document.getElementById('scores-period');
  var tableauScores = document.getElementById('scores-body');
  var boutonPagePrecedente = document.getElementById('btn-prev');
  var boutonPageSuivante = document.getElementById('btn-next');
  var infoPage = document.getElementById('page-info');

  // Ajout paragraphe
  var boutonAjouterParagraphe = document.getElementById('btn-add-paragraph');
  var fenetreParagraphe = document.getElementById('modal-paragraph');
  var fermerParagraphe = document.getElementById('modal-paragraph-close');
  var formulaireParagraphe = document.getElementById('form-paragraph');
  var champNouveauParagraphe = document.getElementById('paragraph-content');

  // Variables de jeu
  var idTimer;
  var tempsRestant;
  var dureeChoisie;
  var texteActuel;
  var motsDuTexte;
  var totalMotsCorrects = 0;
  var numeroPage = 1;
  var infosPagination = {};

  // Événements
  boutonDemarrer.addEventListener('click', demarrerPartie);
  champSaisie.addEventListener('input', verifierSaisie);
  boutonEnregistrer.addEventListener('click', enregistrerScore);

  boutonScores.addEventListener('click', ouvrirScores);
  fermerScores.addEventListener('click', function(){ fenetreScores.close(); });
  fermerParagraphe.addEventListener('click', function(){ fenetreParagraphe.close(); });
  boutonAjouterParagraphe.addEventListener('click', function(){ fenetreParagraphe.showModal(); });

  fenetreScores.addEventListener('click', function(e){
    if (e.target === fenetreScores) fenetreScores.close();
  });

  fenetreParagraphe.addEventListener('click', function(e){
    if (e.target === fenetreParagraphe) fenetreParagraphe.close();
  });

  selectPeriode.addEventListener('change', function(){
    numeroPage = 1;
    chargerScores();
  });

  boutonPagePrecedente.addEventListener('click', function(){
    if(infosPagination.previous){
      numeroPage--;
      chargerScores();
    }
  });

  boutonPageSuivante.addEventListener('click', function(){
    if(infosPagination.next){
      numeroPage++;
      chargerScores();
    }
  });

  formulaireParagraphe.addEventListener('submit', function(e){
    e.preventDefault();
    ajouterParagraphe();
  });

  // -----------------------------
  // Fonctions du jeu
  // -----------------------------

  function demarrerPartie(){
    dureeChoisie = parseInt(selectDuree.value, 10);
    tempsRestant = dureeChoisie;
    totalMotsCorrects = 0;

    blocResultats.classList.add('hidden');
    champSaisie.value = '';
    champSaisie.disabled = true;

    mettreAJourTemps();

    chargerParagraphe(function(){
      champSaisie.disabled = false;
      champSaisie.focus();

      idTimer = setInterval(function(){
        tempsRestant--;
        mettreAJourTemps();
        if(tempsRestant <= 0) terminerPartie();
      }, 1000);
    });
  }

  function mettreAJourTemps(){
    affichageTemps.textContent = tempsRestant;
  }

  function chargerParagraphe(callback){
    fetch('https://speedtype.api.pierre-jehan.com/random-paragraph')
    .then(function(r){ return r.json(); })
    .then(function(data){
      texteActuel = data.content;
      motsDuTexte = texteActuel.trim().split(/\s+/);
      zoneTexte.textContent = texteActuel;

      if(callback) callback();
    })
    .catch(function(){
      zoneTexte.textContent = 'Erreur';
    });
  }

  function verifierSaisie(e){
    var texteTape = e.target.value;

    if(texteTape.trim().length >= texteActuel.length){
      totalMotsCorrects += compterMotsCorrects(texteTape, texteActuel);
      e.target.value = '';
      chargerParagraphe();
      return;
    }

    var mots = texteTape.trim().split(/\s+/);
    var dernierMot = mots.pop();
    var indexMot = mots.length;

    if(dernierMot && indexMot < motsDuTexte.length && dernierMot !== motsDuTexte[indexMot]){
      champSaisie.classList.add('error');
    } else {
      champSaisie.classList.remove('error');
    }
  }

  function compterMotsCorrects(a, b){
    var motsA = a.trim().split(/\s+/);
    var motsB = b.trim().split(/\s+/);
    var compteur = 0;

    for(var i = 0; i < Math.min(motsA.length, motsB.length); i++){
      if(motsA[i] === motsB[i]) compteur++;
    }

    return compteur;
  }

  function terminerPartie(){
    clearInterval(idTimer);
    champSaisie.disabled = true;

    var reste = champSaisie.value;
    if(reste.trim().length > 0){
      totalMotsCorrects += compterMotsCorrects(reste, texteActuel);
    }

    spanMotsCorrects.textContent = totalMotsCorrects;
    spanWpm.textContent = Math.round((totalMotsCorrects / dureeChoisie) * 60);

    blocResultats.classList.remove('hidden');
  }

  function enregistrerScore(){
    var nomJoueur = champPseudo.value.trim();
    if(!nomJoueur) return;

    var wpm = Math.round((totalMotsCorrects / dureeChoisie) * 60);

    fetch('https://speedtype.api.pierre-jehan.com/scores', {
      method: 'POST',
      headers: {'Content-Type': 'application/ld+json'},
      body: JSON.stringify({
        pseudo: nomJoueur,
        timeLimit: dureeChoisie,
        wpm: wpm
      })
    })
    .then(function(r){
      if(r.ok){
        alert('Score enregistré');
        champPseudo.value = '';
      } else {
        alert('Erreur');
      }
    })
    .catch(function(){
      alert('Erreur');
    });
  }

  function ouvrirScores(){
    numeroPage = 1;
    chargerScores();
    fenetreScores.showModal();
  }

  function ajouterParagraphe(){
    var texte = champNouveauParagraphe.value.trim();
    if(!texte) return;

    fetch('https://speedtype.api.pierre-jehan.com/paragraphs', {
      method: 'POST',
      headers: {'Content-Type': 'application/ld+json'},
      body: JSON.stringify({content: texte})
    })
    .then(function(r){
      if(r.ok){
        alert('Paragraphe ajouté');
        champNouveauParagraphe.value = '';
        fenetreParagraphe.close();
      } else {
        alert('Erreur');
      }
    })
    .catch(function(){
      alert('Erreur');
    });
  }

  function chargerScores(){
    var url = 'https://speedtype.api.pierre-jehan.com/scores?page=' + numeroPage;
    var periode = selectPeriode.value;

    if(periode !== 'all'){
      var dateFiltre = calculerDateFiltre(periode);
      url += '&createdAt[after]=' + encodeURIComponent(dateFiltre);
    }

    fetch(url)
    .then(function(r){ return r.json(); })
    .then(function(data){
      tableauScores.innerHTML = '';

      data.member.forEach(function(score, i){
        var tr = document.createElement('tr');
        tr.innerHTML =
          '<td>' + ((numeroPage - 1) * 30 + i + 1) + '</td>' +
          '<td>' + score.pseudo + '</td>' +
          '<td>' + score.wpm + '</td>' +
          '<td>' + score.timeLimit + '</td>' +
          '<td>' + new Date(score.createdAt).toLocaleString() + '</td>';

        tableauScores.appendChild(tr);
      });

      infoPage.textContent = 'Page ' + numeroPage;
      infosPagination = data.view || {};

      boutonPagePrecedente.disabled = !infosPagination.previous;
      boutonPageSuivante.disabled = !infosPagination.next;
    })
    .catch(function(){});
  }

  function calculerDateFiltre(periode){
    var maintenant = new Date();
    var d = new Date(maintenant);

    if(periode === 'day') d.setDate(maintenant.getDate() - 1);
    if(periode === 'week') d.setDate(maintenant.getDate() - 7);
    if(periode === 'year') d.setFullYear(maintenant.getFullYear() - 1);

    return d.toISOString().split('T')[0];
  }

});