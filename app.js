"use strict";
const PROGRAMMES = [
  "Préparation du thé", "Tarte aux fraises", "Parité d'un nombre", "Conversion de température",
  "Thermostat", "Prix d'un ticket", "Intérêts composés", "Liste de courses",
  "Racine cubique", "Inventaire d'une librairie", "Catalogue de produits", "Prix total avec remise"
].map((titre, i) => ({ nom: `TP${i + 1}.py`, titre }));

const $ = (id) => document.getElementById(id);
let courant = null;      // programme affiché
let code = "";
let execution = null;    // { id, nom, code, reponses }
let compteur = 0;
let pythonPret = false;
let travailleur;

/* ---------- coloration syntaxique ---------- */
const MOTIF = /(#[^\n]*)|([rRbBfF]{0,2}(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|\b(def|class|True|False|None|and|or|not|in|is|lambda)\b|\b(if|elif|else|for|while|try|except|finally|raise|return|import|from|as|with|break|continue|pass)\b|\b(int|float|str|bool|list|dict|ValueError)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\s*\()/g;
const CLASSES = ["com", "str", "def", "kw", "typ", "num", "fn"];
const echapper = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function colorer(source) {
  let html = "", fin = 0;
  for (const m of source.matchAll(MOTIF)) {
    const classe = CLASSES[m.slice(1).findIndex((g) => g !== undefined)];
    html += echapper(source.slice(fin, m.index)) + `<span class="${classe}">${echapper(m[0])}</span>`;
    fin = m.index + m[0].length;
  }
  return html + echapper(source.slice(fin));
}

/* ---------- terminal ---------- */
function ajouter(texte, classe) {
  const e = document.createElement("span");
  if (classe) e.className = classe;
  e.textContent = texte;
  $("sortie").appendChild(e);
}
const enBas = () => { $("terminal").scrollTop = $("terminal").scrollHeight; };
let historique = [];     // exécutions précédentes encore visibles

function dessiner(morceaux, suffixe = []) {
  $("sortie").replaceChildren();
  historique.forEach(([t, c]) => ajouter(t, c));
  ajouter(`PS C:\\tp_python> python ${execution.nom}\n`, "invite");
  for (const [genre, texte] of morceaux) ajouter(texte, genre === "sortie" ? "" : genre);
  suffixe.forEach(([t, c]) => ajouter(t, c));
}
function memoriser() {
  historique = [...$("sortie").children].map((e) => [e.textContent, e.className]);
}
function terminer() {
  memoriser();
  execution = null;
  $("saisie").hidden = true;
  $("btn-arreter").hidden = true;
  $("btn-executer").disabled = !pythonPret;
}

/* ---------- moteur Python ---------- */
function demarrerMoteur() {
  pythonPret = false;
  travailleur = new Worker("worker.js", { type: "module" });
  travailleur.onmessage = ({ data }) => {
    if (data.type === "pret") {
      pythonPret = true;
      $("etat-python").textContent = `Python ${data.version} prêt (Pyodide)`;
      $("btn-executer").disabled = false;
    } else if (data.type === "panne") {
      panne(data.message);
    } else if (execution && data.id === execution.id) {
      recevoir(data);
    }
  };
  travailleur.onerror = (e) => panne(e.message || "chargement impossible");
}
function panne(message) {
  $("etat-python").textContent = "Python n'a pas pu démarrer";
  ajouter(`Impossible de charger Python : ${message}\nVérifiez que la page est ouverte via un serveur web (voir LISEZMOI), puis rechargez.\n`, "erreur");
}
function recevoir({ etat, morceaux }) {
  execution.morceaux = morceaux;
  dessiner(morceaux);
  if (etat === "saisie") {
    $("saisie").hidden = false;
    $("btn-arreter").hidden = false;
    $("valeur").value = "";
    $("valeur").focus({ preventScroll: true });
  } else {
    dessiner(morceaux, [[`\n[Programme terminé${etat === "erreur" ? " avec une erreur" : ""}]\n\n`, "info"]]);
    terminer();
  }
  enBas();
}
const envoyer = () => travailleur.postMessage({ id: execution.id, nom: execution.nom, code: execution.code, reponses: execution.reponses });

function executer() {
  if (!pythonPret) return;
  if (execution) arreter();
  execution = { id: ++compteur, nom: courant.nom, code, reponses: [], morceaux: [] };
  $("btn-executer").disabled = true;
  envoyer();
}
function arreter() {
  if (!execution) return;
  dessiner(execution.morceaux, [["^C\nKeyboardInterrupt\n\n", "erreur"]]);
  terminer();
  enBas();
}

$("saisie").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!execution) return;
  execution.reponses.push($("valeur").value);
  $("saisie").hidden = true;
  envoyer();
});
$("valeur").addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.key === "c" && $("valeur").selectionStart === $("valeur").selectionEnd) { e.preventDefault(); arreter(); }
});
$("btn-executer").addEventListener("click", executer);
$("btn-arreter").addEventListener("click", arreter);
$("btn-effacer").addEventListener("click", () => {
  historique = [];
  if (execution) { execution.morceaux = []; arreter(); historique = []; }
  $("sortie").replaceChildren();
});

/* ---------- fichiers ---------- */
async function ouvrir(programme) {
  if (execution) arreter();
  const reponse = await fetch(`programmes/${programme.nom}`);
  if (!reponse.ok) { ajouter(`Fichier introuvable : ${programme.nom}\n`, "erreur"); return; }
  courant = programme;
  code = (await reponse.text()).replace(/\r\n/g, "\n");
  const lignes = code.replace(/\n$/, "").split("\n");
  $("numeros").textContent = lignes.map((_, i) => i + 1).join("\n");
  $("code").innerHTML = colorer(lignes.join("\n"));
  $("nom-onglet").textContent = programme.nom;
  $("fil").textContent = `TP_PYTHON › ${programme.nom} › ${programme.titre}`;
  $("lignes").textContent = `${lignes.length} lignes`;
  document.querySelector(".editeur").scrollTo(0, 0);
  for (const b of document.querySelectorAll("#fichiers button")) b.setAttribute("aria-current", b.dataset.nom === programme.nom);
  history.replaceState(null, "", `#${programme.nom.replace(".py", "")}`);
}
for (const p of PROGRAMMES) {
  const li = document.createElement("li");
  li.innerHTML = `<button data-nom="${p.nom}" title="${p.titre}"><span class="py">Py</span><span>${p.nom}</span><small>${p.titre}</small></button>`;
  li.firstChild.addEventListener("click", () => ouvrir(p));
  $("fichiers").appendChild(li);
}

$("btn-copier").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(code);
  } catch {
    const zone = document.createElement("textarea");
    zone.value = code;
    document.body.appendChild(zone);
    zone.select();
    document.execCommand("copy");
    zone.remove();
  }
  $("btn-copier").textContent = "Copié ✓";
  setTimeout(() => { $("btn-copier").textContent = "Copier"; }, 1500);
});
$("btn-telecharger").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([code], { type: "text/x-python;charset=utf-8" }));
  a.download = courant.nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

if (location.protocol === "file:") {
  panne("la page est ouverte directement depuis le disque. Lancez « python lancer.py »");
} else {
  demarrerMoteur();
  ouvrir(PROGRAMMES.find((p) => `#${p.nom.replace(".py", "")}` === location.hash) || PROGRAMMES[0]);
}
