import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix } from "./outils.ts";
import {
  ajouterAuPanier,
  modifierQuantite,
  nombreArticles,
  retirerDuPanier,
  totalPanier,
} from "./panier.ts";
import type { LignePanier, Produit } from "./types.ts";

// 1. Récupérer les éléments de la page. querySelector peut renvoyer null : on vérifie une fois pour toutes.
function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const messagePanierVide = trouver<HTMLParagraphElement>("#message-panier-vide");
const boutonViderPanier = trouver<HTMLButtonElement>("#vider-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const triCatalogue = trouver<HTMLSelectElement>("#tri-catalogue");
const champCodePromo = trouver<HTMLInputElement>("#code-promo");
const boutonPromo = trouver<HTMLButtonElement>("#appliquer-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const selectLivraison = trouver<HTMLSelectElement>("#livraison");

// 2. L'état de l'application : le contenu du panier
const CLé_PANIER = "mini-boutique-panier";
const CLÉ_LIVRAISON = "mini-boutique-livraison";
const CLÉ_PROMO = "mini-boutique-promo";

function chargerPanier(): LignePanier[] {
  try {
    const sauvegarde = localStorage.getItem(CLé_PANIER);
    if (!sauvegarde) return [];
    const lignes = JSON.parse(sauvegarde) as Array<{ id: number; quantite: number }>;
    return lignes.flatMap((ligne) => {
      const produit = catalogue.find((item) => item.id === ligne.id);
      if (!produit) return [];
      return [{ produit, quantite: Math.min(Math.max(ligne.quantite, 1), produit.stock) }];
    });
  } catch {
    return [];
  }
}

let panier: LignePanier[] = chargerPanier();
let codePromoApplique = localStorage.getItem(CLÉ_PROMO) === "PROMO10";
let fraisLivraison = Number(localStorage.getItem(CLÉ_LIVRAISON) ?? 0);

function sauvegarderPanier(): void {
  const lignes = panier.map((ligne) => ({
    id: ligne.produit.id,
    quantite: ligne.quantite,
  }));
  localStorage.setItem(CLé_PANIER, JSON.stringify(lignes));
}

// 3. Le catalogue
function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const bouton = document.createElement("button");
  bouton.type = "button";
  const quantiteDansPanier = panier.find((ligne) => ligne.produit.id === produit.id)?.quantite ?? 0;
  if (produit.stock === 0) {
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (quantiteDansPanier >= produit.stock) {
    bouton.textContent = "Stock atteint";
    bouton.disabled = true;
  } else {
    bouton.textContent = "Ajouter au panier";
    bouton.addEventListener("click", () => {
      panier = ajouterAuPanier(panier, produit);
      sauvegarderPanier();
      afficherPanier();
      afficherCatalogue();
    });
  }

  carte.append(titre, prix, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const produits = catalogue.filter((p) => {
    const bonneCategorie = categorie === "toutes" || p.categorie === categorie;
    const bonNom = p.nom.toLowerCase().includes(texte);
    return bonneCategorie && bonNom;
  });

  if (triCatalogue.value === "prix-asc") {
    return [...produits].sort((a, b) => a.prix - b.prix);
  }
  if (triCatalogue.value === "prix-desc") {
    return [...produits].sort((a, b) => b.prix - a.prix);
  }
  if (triCatalogue.value === "nom") {
    return [...produits].sort((a, b) => a.nom.localeCompare(b.nom));
  }
  return produits;
}

function afficherCatalogue(): void {
  const produits = produitsAffiches();
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

// 4. Le panier
function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "ligne-panier";

  const description = document.createElement("span");
  description.textContent = `${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;

  const controles = document.createElement("span");
  controles.className = "controles-quantite";

  const diminuer = document.createElement("button");
  diminuer.type = "button";
  diminuer.textContent = "-";
  diminuer.addEventListener("click", () => {
    panier = modifierQuantite(panier, ligne.produit.id, -1);
    sauvegarderPanier();
    afficherPanier();
    afficherCatalogue();
  });

  const quantite = document.createElement("strong");
  quantite.textContent = String(ligne.quantite);

  const augmenter = document.createElement("button");
  augmenter.type = "button";
  augmenter.textContent = "+";
  augmenter.disabled = ligne.quantite >= ligne.produit.stock;
  augmenter.addEventListener("click", () => {
    panier = modifierQuantite(panier, ligne.produit.id, 1);
    sauvegarderPanier();
    afficherPanier();
    afficherCatalogue();
  });

  const retirer = document.createElement("button");
  retirer.type = "button";
  retirer.textContent = "Retirer";
  retirer.addEventListener("click", () => {
    panier = retirerDuPanier(panier, ligne.produit.id);
    sauvegarderPanier();
    afficherPanier();
    afficherCatalogue();
  });

  controles.append(diminuer, quantite, augmenter);
  li.append(description, controles, retirer);
  return li;
}
  // afficher panier vide si le panier est vide, sinon afficher les lignes du panier avec le total et le compteur d'article 

function afficherPanier(): void {
  const panierEstVide = panier.length === 0;
  messagePanierVide.hidden = !panierEstVide;
  boutonViderPanier.disabled = panierEstVide;
  listePanier.replaceChildren(...panier.map(creerLignePanier));

  const sousTotal = totalPanier(panier);
  const remise = codePromoApplique ? sousTotal * 0.1 : 0;
  const total = sousTotal - remise + (panier.length > 0 ? fraisLivraison : 0);
  zoneTotal.textContent = formatPrix(total);
  compteur.textContent = String(nombreArticles(panier));
}

// 5. Les filtres : on réaffiche le catalogue à chaque saisie ou changement de catégorie
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);
triCatalogue.addEventListener("change", afficherCatalogue);

boutonPromo.addEventListener("click", () => {
  if (champCodePromo.value.trim().toUpperCase() === "PROMO10") {
    codePromoApplique = true;
    localStorage.setItem(CLÉ_PROMO, "PROMO10");
    messagePromo.textContent = "Code appliqué : 10 % de remise.";
  } else {
    codePromoApplique = false;
    localStorage.removeItem(CLÉ_PROMO);
    messagePromo.textContent = "Code promo invalide.";
  }
  afficherPanier();
});

selectLivraison.value = String(fraisLivraison);
selectLivraison.addEventListener("change", () => {
  fraisLivraison = Number(selectLivraison.value);
  localStorage.setItem(CLÉ_LIVRAISON, String(fraisLivraison));
  afficherPanier();
});
  
boutonViderPanier.addEventListener("click", () => {
  if (confirm("Voulez-vous vider le panier ?")) {
    panier = [];
    sauvegarderPanier();
    afficherPanier();
    afficherCatalogue();
  }
});

if (codePromoApplique) {
  champCodePromo.value = "PROMO10";
  messagePromo.textContent = "Code appliqué : 10 % de remise.";
}

afficherCatalogue();
afficherPanier();
