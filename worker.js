// Exécute Python (Pyodide) hors de la page pour que l'interface reste fluide.
import { loadPyodide } from "./vendor/pyodide/pyodide.mjs";

// input() : quand il manque une valeur, l'exécution s'interrompt, la page la demande,
// puis le programme est relancé depuis le début avec toutes les réponses déjà saisies.
// C'est possible car les programmes du rapport sont déterministes (pas de hasard ni d'horloge).
const LANCEUR = `
import ast, contextlib, io, json, traceback

class _Attente(BaseException):
    pass

def _executer(code, nom, reponses_json):
    reponses = iter(json.loads(reponses_json))
    morceaux = []

    class Flux(io.TextIOBase):
        def __init__(self, genre):
            self.genre = genre
        def write(self, texte):
            morceaux.append([self.genre, texte])
            return len(texte)

    def saisir(invite=""):
        print(invite, end="")
        try:
            valeur = next(reponses)
        except StopIteration:
            raise _Attente
        morceaux.append(["saisie", valeur + "\\n"])
        return valeur

    etat = "fini"
    espace = {"__name__": "__main__", "input": saisir}
    with contextlib.redirect_stdout(Flux("sortie")), contextlib.redirect_stderr(Flux("erreur")):
        try:
            arbre = ast.parse(code, nom)
            derniere = None
            # Comme Jupyter : la valeur d'une dernière expression est affichée (TP8).
            if arbre.body and isinstance(arbre.body[-1], ast.Expr):
                derniere = ast.Expression(arbre.body.pop().value)
            exec(compile(arbre, nom, "exec"), espace)
            if derniere is not None:
                valeur = eval(compile(derniere, nom, "eval"), espace)
                if valeur is not None:
                    print("Out[1]: " + repr(valeur))
        except _Attente:
            etat = "saisie"
        except Exception as e:
            etat = "erreur"
            traceback.print_exception(type(e), e, e.__traceback__.tb_next)
    return json.dumps({"etat": etat, "morceaux": morceaux})
`;

const pret = (async () => {
  const py = await loadPyodide({ indexURL: new URL("./vendor/pyodide/", import.meta.url).href });
  py.runPython(LANCEUR);
  return py;
})();

pret.then(
  (py) => postMessage({ type: "pret", version: py.runPython("import platform; platform.python_version()") }),
  (e) => postMessage({ type: "panne", message: String(e) })
);

onmessage = async ({ data }) => {
  try {
    const py = await pret;
    const executer = py.globals.get("_executer");
    const resultat = executer(data.code, data.nom, JSON.stringify(data.reponses));
    executer.destroy();
    postMessage({ type: "resultat", id: data.id, ...JSON.parse(resultat) });
  } catch (e) {
    postMessage({ type: "resultat", id: data.id, etat: "erreur", morceaux: [["erreur", String(e)]] });
  }
};
