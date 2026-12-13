# Programmes Python du rapport — interface type Visual Studio Code

## Essayer sur votre ordinateur
1. Décompresser le fichier ZIP.
2. Dans le dossier `site`, lancer `python lancer.py` (le navigateur s'ouvre sur http://localhost:8000).

Ouvrir `index.html` par un double-clic ne fonctionne pas : le navigateur bloque alors le chargement de Python.

## Publier gratuitement avec GitHub Pages
1. Créer un compte sur https://github.com, puis un nouveau dépôt **public**, par exemple `tp-python`.
2. Dans le dépôt : **Add file → Upload files**. Glisser **le contenu** du dossier `site`
   (et non le dossier lui-même) : `index.html` doit se trouver à la racine. Puis **Commit changes**.
   Vérifier que les dossiers `programmes` et `vendor` sont bien présents.
3. **Settings → Pages** : Source = *Deploy from a branch*, Branch = `main`, dossier `/ (root)`, **Save**.
4. Après une à deux minutes, l'adresse apparaît sur cette même page :
   `https://VOTRE-IDENTIFIANT.github.io/tp-python/`
5. Ouvrir cette adresse et tester au moins TP4 (saisie) et TP5 (boucle, bouton Arrêter).

Autre possibilité : glisser le dossier `site` sur https://app.netlify.com/drop (un compte gratuit peut être demandé).

## Ajouter le lien au rapport
Dans `rapport_TP_Python.tex`, près du début, remplacer

    \newcommand{\urlprogrammes}{}

par

    \newcommand{\urlprogrammes}{https://VOTRE-IDENTIFIANT.github.io/tp-python/}

puis compiler avec **XeLaTeX** (sur Overleaf : *Menu → Compiler → XeLaTeX*), en important aussi `page_de_garde.png`.
Le bouton rose « Accéder aux programmes Python et les exécuter » devient alors cliquable.

## Fonctionnement
- Python s'exécute réellement dans le navigateur grâce à Pyodide (fourni dans `vendor/`, aucun serveur Python).
- Pour `input()`, le programme est relancé avec les valeurs déjà saisies à chaque nouvelle réponse.
  Cela convient à ces douze programmes, qui donnent toujours le même résultat pour les mêmes saisies.
- TP5 est une boucle infinie : l'arrêter avec **Arrêter** ou **Ctrl+C**.
- TP8 affiche `Out[1]`, comme dans Jupyter. Avec `python TP8.py` dans un terminal, cette dernière ligne n'apparaît pas.
- Le code est en lecture seule, pour que la page montre exactement les programmes du rapport.
- Version de Python du site : celle de Pyodide (3.14). La première ouverture télécharge environ 13 Mo.
